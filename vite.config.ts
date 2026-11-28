import path from 'path';
import { createHash } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readAuditFiles, saveAuditFiles } from './scripts/audit-files.js';
import { auditPath, FEED_PATH, shortenText, SITE_URL } from './services/sharing';
import { escapeXml } from './services/xmlUtils';
import type { AuditHistoryItem } from './types';

const reportsDir = path.resolve(__dirname, 'audited_reports');
const escapeFeedText = (text: string) => escapeXml(text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, ''));

function buildAuditFeed(reports: AuditHistoryItem[]): string {
  const items = reports.slice(0, 30).map(({ boeId, title, timestamp, audit }) => {
    const url = `${SITE_URL}${auditPath(boeId)}`;
    const summary = `${audit.nivel_transparencia} % de transparencia. ${shortenText(audit.resumen_ciudadano, 280)}`;
    // RSS readers may interpret the description as HTML after parsing the XML.
    const description = escapeFeedText(escapeXml(summary));
    return `    <item>
      <title>${escapeFeedText(shortenText(title, 180))}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(timestamp).toUTCString()}</pubDate>
      <description>${description}</description>
    </item>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Radar BOE · Auditorías recientes</title>
    <link>${SITE_URL}/history</link>
    <atom:link href="${SITE_URL}${FEED_PATH}" rel="self" type="application/rss+xml" />
    <description>Últimas auditorías de transparencia del Boletín Oficial del Estado.</description>
    <language>es</language>
${items.join('\n')}
  </channel>
</rss>
`;
}

function applyPreview(html: string, title: string, description: string): string {
  const escapedTitle = escapeXml(title);
  const escapedDescription = escapeXml(description);
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${escapedTitle}</title>`)
    .replace(/<meta name="description" content=".*?">/, () => `<meta name="description" content="${escapedDescription}">`)
    .replace(/<meta property="og:title" content=".*?">/, () => `<meta property="og:title" content="${escapedTitle}">`)
    .replace(/<meta property="og:description" content=".*?">/, () => `<meta property="og:description" content="${escapedDescription}">`)
    .replace(/<meta name="twitter:title" content=".*?">/, () => `<meta name="twitter:title" content="${escapedTitle}">`)
    .replace(/<meta name="twitter:description" content=".*?">/, () => `<meta name="twitter:description" content="${escapedDescription}">`);
}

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
        name: 'audit-feed-dev',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (!['GET', 'HEAD'].includes(req.method ?? '') || req.url?.split('?')[0] !== FEED_PATH) return next();
            try {
              const feed = buildAuditFeed(await readAuditFiles(reportsDir));
              res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
              res.end(req.method === 'HEAD' ? undefined : feed);
            } catch (error) {
              next(error);
            }
          });
        },
      },
      {
        name: 'generate-clean-route-pages',
        apply: 'build',
        async closeBundle() {
          const fs = await import('node:fs/promises');
          const outputDir = path.resolve(__dirname, 'dist');
          const indexHtml = await fs.readFile(path.join(outputDir, 'index.html'), 'utf8');
          const reports = await readAuditFiles(reportsDir);
          await fs.writeFile(path.join(outputDir, FEED_PATH.slice(1)), buildAuditFeed(reports));
          const auditMap = new Map(reports.map(item => [item.boeId, item]));
          const auditIds = [...auditMap.keys()];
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
            const canonicalPath = auditIdMatch ? auditPath(auditIdMatch[1]) : `/${route}`;
            const canonicalUrl = `${SITE_URL}${canonicalPath}`;
            let routeHtml = indexHtml
              .replace('<link rel="canonical" href="https://radarboe.es/">', `<link rel="canonical" href="${canonicalUrl}">`)
              .replace('<meta property="og:url" content="https://radarboe.es/">', `<meta property="og:url" content="${canonicalUrl}">`)
              .replace(/\s*<script id="homepage-faq-schema" type="application\/ld\+json">[\s\S]*?<\/script>/, '');

            if (route === 'history') {
              routeHtml = applyPreview(routeHtml, 'Historial de auditorías | Radar BOE',
                'Consulta y filtra las auditorías de transparencia del Boletín Oficial del Estado.');
            }

            const item = auditIdMatch ? auditMap.get(auditIdMatch[1]) : undefined;
            if (item) {
              const { title, boeId, timestamp, audit } = item;
              const summary = `${boeId} · ${audit.nivel_transparencia} % de transparencia. ${shortenText(audit.resumen_ciudadano, 145)}`;
              const articleSchema = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: title,
                description: summary,
                mainEntityOfPage: canonicalUrl,
                datePublished: new Date(timestamp).toISOString(),
                image: `${SITE_URL}/og-image.png`,
                publisher: {
                  '@type': 'Organization',
                  name: 'Radar BOE - Civic Intelligence Lab',
                  url: `${SITE_URL}/`,
                },
              }).replace(/</g, '\\u003c');

              routeHtml = applyPreview(routeHtml, `${shortenText(title, 105)} | Radar BOE`, summary)
                .replace(/<meta property="og:type" content=".*?">/, '<meta property="og:type" content="article">')
                .replace('</head>', () => `    <script id="dynamic-article-schema" type="application/ld+json">${articleSchema}</script>\n</head>`);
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
