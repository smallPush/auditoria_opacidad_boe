import path from 'path';
import { createHash } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readAuditFiles, saveAuditFiles } from './scripts/audit-files.js';

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, '.', '') };

  // Detect valid GA ID, ignoring mock values and ensuring safe format
  const getValidGaId = () => {
    const ids = [env.VITE_GOOGLE_ANALYTICS_ID, env.GOOGLE_ANALYTICS_ID];
    const gaRegex = /^[a-zA-Z0-9-]+$/;
    return ids.find(id => id && id !== 'G-XXXXXXXXXX' && id !== 'your_ga_id_here' && gaRegex.test(id));
  };

  const gaId = getValidGaId();
  const bridgeSecret = env.VITE_BRIDGE_SECRET || 'fallback_secret_for_dev_bridge';

  return {
    base: '/',
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      {
        name: 'generate-clean-route-pages',
        apply: 'build',
        async closeBundle() {
          const fs = await import('node:fs/promises');
          const outputDir = path.resolve(__dirname, 'dist');
          const reportsDir = path.resolve(__dirname, 'audited_reports');
          const indexHtml = await fs.readFile(path.join(outputDir, 'index.html'), 'utf8');
          const reports = await readAuditFiles(reportsDir);
          const auditMetaMap = new Map(reports.map(item => [item.boeId, {
            title: item.title,
            score: item.audit.nivel_transparencia,
            summary: item.audit.resumen_ciudadano.slice(0, 200),
            timestamp: new Date(item.timestamp).toISOString(),
          }]));
          const auditIds = [...auditMetaMap.keys()];
          const routes = [
            'history',
            'tags',
            'related-tags',
            'privacy',
            ...auditIds.flatMap(id => [`audit/${id}`, `a/${id}`]),
          ];

          await Promise.all(routes.map(async route => {
            const routeDir = path.join(outputDir, route);
            const auditIdMatch = route.match(/^(?:audit|a)\/(BOE-[A-Z]-\d+-\d+)$/);
            // Canonicalize short /a/:boeId URLs to /audit/:boeId to avoid duplicate content
            const canonicalRoute = auditIdMatch ? `audit/${auditIdMatch[1]}` : route;
            const canonicalUrl = `https://radarboe.es/${canonicalRoute}`;
            let routeHtml = indexHtml
              .replace('<link rel="canonical" href="https://radarboe.es/">', `<link rel="canonical" href="${canonicalUrl}">`)
              .replace('<meta property="og:url" content="https://radarboe.es/">', `<meta property="og:url" content="${canonicalUrl}">`)
              .replace(/\s*<script id="homepage-faq-schema" type="application\/ld\+json">[\s\S]*?<\/script>/, '');

            if (auditIdMatch) {
              const boeId = auditIdMatch[1];
              const meta = auditMetaMap.get(boeId);
              if (meta) {
                const escapeHtml = (str: string) =>
                  str
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
                const pageTitle = `Auditoría ${boeId} (${meta.score}% transparencia) | Radar BOE`;
                const pageDesc = escapeHtml(meta.summary || meta.title);
                const escapedTitle = escapeHtml(pageTitle);

                const articleSchema = JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'Article',
                  headline: pageTitle,
                  description: meta.summary || meta.title,
                  mainEntityOfPage: canonicalUrl,
                  ...(meta.timestamp ? { datePublished: meta.timestamp } : {}),
                  publisher: {
                    '@type': 'Organization',
                    name: 'Radar BOE - Civic Intelligence Lab',
                    url: 'https://radarboe.es/',
                  },
                }).replace(/</g, '\\u003c');

                routeHtml = routeHtml
                  .replace(/<title>.*?<\/title>/, `<title>${escapedTitle}</title>`)
                  .replace(/<meta name="description" content=".*?">/, () => `<meta name="description" content="${pageDesc}">`)
                  .replace(/<meta property="og:type" content=".*?">/, '<meta property="og:type" content="article">')
                  .replace(/<meta property="og:title" content=".*?">/, () => `<meta property="og:title" content="${escapedTitle}">`)
                  .replace(/<meta property="og:description" content=".*?">/, () => `<meta property="og:description" content="${pageDesc}">`)
                  .replace(/<meta name="twitter:title" content=".*?">/, () => `<meta name="twitter:title" content="${escapedTitle}">`)
                  .replace(/<meta name="twitter:description" content=".*?">/, () => `<meta name="twitter:description" content="${pageDesc}">`)
                  .replace('</head>', () => `    <script id="dynamic-article-schema" type="application/ld+json">${articleSchema}</script>\n</head>`);
              }
            }

            await fs.mkdir(routeDir, { recursive: true });
            await fs.writeFile(path.join(routeDir, 'index.html'), routeHtml);
          }));
        },
      },
      {
        name: 'google-analytics',
        transformIndexHtml(html) {
          if (!gaId) return html;
          return html.replace(
            '</head>',
            `
  <!-- Google Analytics -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=${gaId}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${gaId}');
    window.GA_INITIALIZED = true;
  </script>
</head>`
          );
        }
      },
      {
        name: 'twitter-bridge',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url === '/api/post-tweet' && req.method === 'POST') {
              if (req.headers['x-bridge-secret'] !== bridgeSecret) {
                res.statusCode = 403;
                res.end(JSON.stringify({ error: 'Unauthorized' }));
                return;
              }
              let body = '';
              req.on('data', chunk => { body += chunk; });
              req.on('end', async () => {
                try {
                  const { sendTweet } = await import('./scripts/twitter-client.js');
                  const { text } = JSON.parse(body);

                  // Post Tweet using the shared helper
                  await sendTweet(text);

                  res.statusCode = 200;
                  res.end(JSON.stringify({ success: true }));
                } catch (err) {
                  console.error("Twitter Error:", err);
                  res.statusCode = 500;
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } else {
              next();
            }
          });
        }
      },
      {
        name: 'save-audit-bridge',
        configureServer(server) {
          const reportsDir = path.resolve(__dirname, 'audited_reports');
          let pending = Promise.resolve();
          server.middlewares.use((req, res, next) => {
            if (req.url !== '/api/save-audit' || req.method !== 'POST') {
              next();
              return;
            }

            res.setHeader('Content-Type', 'application/json');
            if (req.headers['x-bridge-secret'] !== bridgeSecret) {
              res.statusCode = 403;
              res.end(JSON.stringify({ error: 'Unauthorized' }));
              return;
            }

            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', async () => {
              const save = pending.then(() => saveAuditFiles(reportsDir, JSON.parse(body)));
              pending = save.then(() => undefined, () => undefined);
              try {
                const reports = (await save).map(({ filename, ...item }) => item);
                res.end(JSON.stringify({ reports }));
              } catch (err) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
              }
            });
          });
        }
      }
    ],
    define: {
      'import.meta.env.VITE_AGENT_PASSWORD_HASH': JSON.stringify(
        env.AGENT_PASSWORD
          ? createHash('sha256').update(env.AGENT_PASSWORD).digest('hex')
          : ''
      ),
      'import.meta.env.VITE_GOOGLE_ANALYTICS_ID': JSON.stringify(gaId),
      'import.meta.env.VITE_BRIDGE_SECRET': JSON.stringify(bridgeSecret)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
