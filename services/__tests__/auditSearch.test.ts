import { expect, test } from 'bun:test';
import { resolveAuditSearch } from '../auditSearch';

test('opens an audit by ID, BOE query URL or official PDF URL', () => {
  for (const value of [
    ' boe-a-2026-25038 ',
    'www.boe.es/buscar/doc.php?id=BOE-A-2026-25038',
    'https://www.boe.es/boe/dias/2026/11/28/pdfs/BOE-A-2026-25038.pdf',
  ]) expect(resolveAuditSearch(value)).toEqual({ path: '/audit/BOE-A-2026-25038' });
});

test('preserves keyword searches and only trusts BOE URLs to identify a document', () => {
  expect(resolveAuditSearch('Convocación & empleo')).toEqual({ path: '/history?q=Convocaci%C3%B3n+%26+empleo' });
  expect(resolveAuditSearch('https://boe.es.example.org/?id=BOE-A-2026-25038')).toHaveProperty('path', expect.stringMatching(/^\/history\?/));
  expect(resolveAuditSearch('https://www.boe.es/eli/es/rd/2026/11/26/1063')).toEqual({ officialUrl: 'https://www.boe.es/eli/es/rd/2026/11/26/1063' });
  expect(resolveAuditSearch('  ')).toBeNull();
});
