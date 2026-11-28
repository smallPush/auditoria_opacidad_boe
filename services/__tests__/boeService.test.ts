import { describe, it, expect, afterEach } from 'bun:test';
import { getLatestBOEUrls, fetchAndParseBOE, fetchLatestBOEEdition, cacheBoeEdition, readCachedBoeEdition } from '../boeService';
import { STORAGE_KEYS } from '../../constants';

const SAMPLE_BOE_XML = `<?xml version="1.0" encoding="utf-8"?>
<response>
  <status><code>200</code><text>ok</text></status>
  <data>
    <sumario>
      <metadatos>
        <publicacion>BOE</publicacion>
        <fecha_publicacion>20261114</fecha_publicacion>
      </metadatos>
      <diario numero="284">
        <seccion codigo="1" nombre="I. Disposiciones generales">
          <departamento codigo="5140" nombre="MINISTERIO DE HACIENDA">
            <epigrafe nombre="Tabaco. Precios">
              <item>
                <identificador>BOE-A-2026-23823</identificador>
                <titulo>Resolución de precios de tabaco</titulo>
              </item>
            </epigrafe>
          </departamento>
        </seccion>
      </diario>
    </sumario>
  </data>
</response>`;

describe('boeService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    window.localStorage.removeItem(STORAGE_KEYS.LAST_BOE_EDITION);
  });

  describe('getLatestBOEUrls', () => {
    it('generates 5 URLs by default in descending date order', () => {
      const fixedDate = new Date('2026-11-15T12:00:00Z');
      const urls = getLatestBOEUrls(fixedDate);

      expect(urls).toHaveLength(5);
      expect(urls[0]).toBe('https://www.boe.es/datosabiertos/api/boe/sumario/20261115');
      expect(urls[1]).toBe('https://www.boe.es/datosabiertos/api/boe/sumario/20261114');
      expect(urls[2]).toBe('https://www.boe.es/datosabiertos/api/boe/sumario/20261113');
      expect(urls[3]).toBe('https://www.boe.es/datosabiertos/api/boe/sumario/20261112');
      expect(urls[4]).toBe('https://www.boe.es/datosabiertos/api/boe/sumario/20261111');
    });

    it('allows specifying custom number of days', () => {
      const fixedDate = new Date('2026-11-15T12:00:00Z');
      const urls = getLatestBOEUrls(fixedDate, 3);
      expect(urls).toHaveLength(3);
    });

    it('starts with the publication day in Madrid', () => {
      expect(getLatestBOEUrls(new Date('2026-11-27T23:30:00Z'), 1)[0]).toEndWith('/20261128');
    });
  });

  describe('fetchAndParseBOE', () => {
    it('parses valid BOE XML items correctly', async () => {
      global.fetch = (() =>
        Promise.resolve(new Response(SAMPLE_BOE_XML, {
          status: 200,
          headers: { 'Content-Type': 'application/xml' },
        }))) as any;

      const articles = await fetchAndParseBOE('https://www.boe.es/datosabiertos/api/boe/sumario/20261114');
      expect(articles).toHaveLength(1);
      expect(articles[0].id).toBe('BOE-A-2026-23823');
      expect(articles[0].titulo).toBe('Resolución de precios de tabaco');
      expect(articles[0].departamento).toBe('MINISTERIO DE HACIENDA');
      expect(articles[0].seccion).toBe('I. Disposiciones generales');
    });

    it('returns empty array when response is not ok', async () => {
      global.fetch = (() =>
        Promise.resolve(new Response('Not Found', { status: 404 }))) as any;

      const articles = await fetchAndParseBOE('https://www.boe.es/datosabiertos/api/boe/sumario/20261115');
      expect(articles).toEqual([]);
    });

    it('returns empty array when fetch throws an error (e.g. CORS block)', async () => {
      global.fetch = (() =>
        Promise.reject(new TypeError('Failed to fetch'))) as any;

      const articles = await fetchAndParseBOE('https://www.boe.es/datosabiertos/api/boe/sumario/20261115');
      expect(articles).toEqual([]);
    });
  });

  describe('fetchLatestBOEEdition', () => {
    it('returns articles from the first successful sumario', async () => {
      let callCount = 0;
      global.fetch = ((url: string) => {
        callCount++;
        // First URL (today, e.g. Sunday) fails with 404
        if (callCount === 1) {
          return Promise.resolve(new Response('Not found', { status: 404 }));
        }
        // Second URL (yesterday, Saturday) succeeds
        return Promise.resolve(new Response(SAMPLE_BOE_XML, {
          status: 200,
          headers: { 'Content-Type': 'application/xml' },
        }));
      }) as any;

      const edition = await fetchLatestBOEEdition(new Date('2026-11-15T12:00:00Z'));
      expect(edition?.publicationDate).toBe('2026-11-14');
      expect(edition?.fetchedAt).toBeGreaterThan(0);
      expect(edition?.articles[0].id).toBe('BOE-A-2026-23823');
      expect(callCount).toBe(2); // Stops as soon as articles are found
    });

    it('returns no edition if all URLs fail', async () => {
      global.fetch = (() =>
        Promise.resolve(new Response('Not found', { status: 404 }))) as any;

      expect(await fetchLatestBOEEdition()).toBeNull();
    });
  });

  it('retains the last valid edition and rejects corrupt cached data', () => {
    expect(readCachedBoeEdition()).toBeNull();
    const edition = { publicationDate: '2026-11-28', fetchedAt: Date.now(), articles: [
      { id: 'BOE-A-2026-25038', titulo: 'Resolución', departamento: 'Ministerio', seccion: 'II' },
    ] };
    cacheBoeEdition(edition);
    cacheBoeEdition({ ...edition, publicationDate: '2026-11-27' });
    expect(readCachedBoeEdition()).toEqual(edition);
    window.localStorage.setItem(STORAGE_KEYS.LAST_BOE_EDITION, JSON.stringify({ ...edition, articles: [{}] }));
    expect(readCachedBoeEdition()).toBeNull();
  });
});
