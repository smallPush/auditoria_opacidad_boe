
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readAuditFiles } from './audit-files.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.SITE_URL || 'https://radarboe.es';
const AUDITED_REPORTS_DIR = path.join(__dirname, '../audited_reports');
const OUTPUT_FILE = path.join(__dirname, '../public/sitemap.xml'); // Assuming public folder exists for Vite, or root if not.
const topics = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/audit-topics.json'), 'utf8'));

// Check if public folder exists, if not, put in root
const publicDir = path.join(__dirname, '../public');
const targetFile = fs.existsSync(publicDir) ? OUTPUT_FILE : path.join(__dirname, '../sitemap.xml');

const staticRoutes = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/history', changefreq: 'daily', priority: '0.9' },
  { path: '/tags', changefreq: 'weekly', priority: '0.7' },
  { path: '/related-tags', changefreq: 'weekly', priority: '0.7' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.3' },
  ...topics.map(({ slug }) => ({ path: `/temas/${slug}`, changefreq: 'daily', priority: '0.7' })),
];

async function generateSitemap() {
  const reports = fs.existsSync(AUDITED_REPORTS_DIR) ? await readAuditFiles(AUDITED_REPORTS_DIR) : [];
  const today = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

  // Static routes
  staticRoutes.forEach(route => {
    xml += `  <url>
    <loc>${BASE_URL}${route.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`;
  });

  // Dynamic audit routes
  reports.sort((a, b) => a.filename < b.filename ? -1 : a.filename > b.filename ? 1 : 0).forEach(item => {
    xml += `  <url>
    <loc>${BASE_URL}/audit/${item.boeId}</loc>
    <lastmod>${new Date(item.timestamp).toISOString().slice(0, 10)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
`;
  });

  xml += `</urlset>`;

  fs.writeFileSync(targetFile, xml);
  console.log(`✅ Sitemap generated at ${targetFile} with ${reports.length} audit pages and ${staticRoutes.length} static routes.`);
}

await generateSitemap();
