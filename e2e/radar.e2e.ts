import { expect, test } from '@playwright/test';
import type { PublishedAudit } from '../types';

const boeId = 'BOE-A-2026-101';
const otherId = 'BOE-A-2026-102';
const title = 'Resolución de contratación transparente';
const quote = 'El presupuesto se publicará en el portal de contratación.';
const audit: PublishedAudit = {
  boeId,
  title,
  publicationDate: '2026-11-18',
  timestamp: Date.UTC(2026, 10, 19, 12),
  revisions: [],
  audit: {
    nivel_transparencia: 55,
    analisis_critico: 'Análisis de la resolución.',
    resumen_ciudadano: 'Se publicará el presupuesto.',
    resumen_tweet: '',
    banderas_rojas: ['Falta el procedimiento de revisión.'],
    vencedores_vencidos: { ganadores: [], perdedores: [] },
    provenance: { model: 'gemini-fixture', methodologyVersion: '1.0', sourceTruncated: false },
    scoreBreakdown: [
      { id: 'clarity', points: 20, reason: 'Objetivo identificado.' },
      { id: 'implementation', points: 10, reason: 'Faltan plazos.' },
      { id: 'resources', points: 25, reason: 'El acuerdo prevé publicar el presupuesto.', quote },
      { id: 'accountability', points: 0, reason: 'Falta el procedimiento de revisión.' },
    ],
  },
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('boe_pref_lang', 'es');
    localStorage.setItem('cookie_consent', 'false');
  });
  await page.route('**/audit-data/catalog.json', route => route.fulfill({
    json: [audit, { ...audit, boeId: otherId, title: 'Nombramiento de personal', publicationDate: '2026-10-12' }],
  }));
  await page.route(`**/audit-data/${boeId}.json`, route => route.fulfill({ json: audit }));
  await page.route('https://www.boe.es/datosabiertos/api/boe/sumario/*', route => {
    const date = new URL(route.request().url()).pathname.split('/').at(-1);
    return route.fulfill({
      contentType: 'application/xml',
      body: `<sumario><fecha_publicacion>${date}</fecha_publicacion>
        <item id="${boeId}"><titulo>${title}</titulo></item>
        <item id="BOE-B-2026-103"><titulo>Anuncio sin auditoría</titulo></item>
      </sumario>`,
    });
  });
});

test('opens a published audit by ID and shows its score and source', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Palabras clave, ID o enlace del BOE' });
  await search.fill(boeId.toLowerCase());
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();

  await expect(page).toHaveURL(new RegExp(`/audit/${boeId}$`));
  await expect(page.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
  const score = page.getByRole('region', { name: 'Cómo se calculó la puntuación' });
  await expect(score.getByText('25 de 25 puntos')).toBeVisible();
  await expect(score.getByText(quote, { exact: false })).toBeVisible();
  await expect(score.getByRole('link', { name: 'Cita del BOE' })).toHaveAttribute('href', new RegExp(`[?&]id=${boeId}$`));
  await expect(score.getByText('gemini-fixture')).toBeVisible();
  await expect(score.locator('time')).toHaveAttribute('datetime', new Date(audit.timestamp).toISOString());
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('shares the filtered archive and restores it on reopen and back navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explorar el archivo' }).click();
  const query = page.getByRole('textbox', { name: 'Buscar por título, ID o resumen' });
  await query.fill('contratacion');
  await page.getByLabel('Publicación desde').fill('2026-11-01');

  await page.getByText('Compartir esta búsqueda', { exact: true }).click();
  const link = await page.getByRole('link', { name: /LinkedIn/ }).getAttribute('href');
  const shared = new URL(new URL(link!).searchParams.get('url')!);
  expect(Object.fromEntries(shared.searchParams)).toEqual({ q: 'contratacion', from: '2026-11-01' });

  await page.goto(shared.pathname + shared.search);
  await expect(query).toHaveValue('contratacion');
  await expect(page.getByLabel('Publicación desde')).toHaveValue('2026-11-01');
  await expect(page.getByText('Nombramiento de personal')).toHaveCount(0);
  await page.getByRole('link', { name: new RegExp(title) }).click();
  await expect(page.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
  await page.goBack();
  await expect(query).toHaveValue('contratacion');
  await expect(page.getByLabel('Publicación desde')).toHaveValue('2026-11-01');
  await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
});

test('counts the entire edition even when the list is filtered', async ({ page }) => {
  await page.goto('/');
  const summary = page.getByRole('region', { name: 'Último sumario oficial' });
  const published = summary.locator('dt', { hasText: 'Disposiciones y anuncios en la edición' }).locator('+ dd');
  const audited = summary.locator('dt', { hasText: 'Con auditoría publicada' }).locator('+ dd');

  await expect(published).toHaveText('2');
  await expect(audited).toHaveText('1');
  await expect(summary.locator('dt', { hasText: 'Última consulta correcta' }).locator('+ dd time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
  await summary.getByRole('searchbox').fill('Anuncio sin auditoría');
  await expect(summary.getByText(title)).toHaveCount(0);
  await expect(published).toHaveText('2');
  await expect(audited).toHaveText('1');
});
