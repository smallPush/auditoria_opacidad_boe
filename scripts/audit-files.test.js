import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readAuditFiles, saveAuditFiles, writeAuditFile } from './audit-files.js';
import { readBoePublication } from '../services/boePublication.js';
import { readWebAuditFiles } from './audit-web-data';

const report = {
  nivel_transparencia: 28,
  analisis_critico: 'Análisis de prueba',
  resumen_ciudadano: 'Resumen',
  resumen_tweet: 'Texto breve',
  banderas_rojas: [],
  vencedores_vencidos: { ganadores: [], perdedores: [] },
};
const id = 'BOE-A-2026-3000';
const timestamp = Date.parse('2026-07-19T12:00:00Z');
let directory;

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'boe-audit-files-'));
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

test('imports both report formats and indexes the latest revision', async () => {
  await writeAuditFile(directory, {
    boe_id: id, title: 'Anterior', timestamp: new Date(timestamp - 1000).toISOString(), report,
  });
  const [latest] = await saveAuditFiles(directory, [
    { boeId: id, title: 'Actual', timestamp, audit: report },
    { boe_id: 'BOE-B-2026-1234', timestamp: new Date(timestamp).toISOString(), report },
  ]);
  expect((await readAuditFiles(directory)).filter(item => item.boeId === id)).toEqual([latest]);
  expect(latest.title).toBe('Actual');

  const indexName = (await readdir(directory)).find(name => name.startsWith('BOE_Audit_Index_'));
  const index = JSON.parse(await readFile(path.join(directory, indexName), 'utf8'));
  expect(index).toHaveLength(2);
  expect(index.find(item => item.id === id)).toMatchObject({ titulo: 'Actual', transparencia: 28 });

  await saveAuditFiles(directory, { ...latest, audit: { ...report, tweet_sent: true } });
  const files = await readdir(directory);
  expect(files.filter(name => name.startsWith(`Audit_${id}_`))).toHaveLength(2);
  expect((await readAuditFiles(directory)).find(item => item.boeId === id).audit.tweet_sent).toBe(true);
});

test('rejects a malformed import batch before storing any of it', async () => {
  await expect(saveAuditFiles(directory, [
    { boeId: id, title: 'Válido', timestamp, audit: report },
    { boeId: '../invalid', timestamp, audit: report },
  ])).rejects.toThrow('Invalid audit report');
  expect(await readdir(directory)).toEqual([]);
});

test('can still import a single report without a date', async () => {
  const [item] = await saveAuditFiles(directory, { boe_id: id, report });
  expect(item.boeId).toBe(id);
  expect(item.timestamp).toBeGreaterThan(0);
  expect(item.publicationDate).toBeUndefined();
});

test('keeps the official publication metadata separate from the audit timestamp', async () => {
  const publication = readBoePublication('<metadatos><fecha_publicacion>20260718</fecha_publicacion><departamento codigo="4">Ciencia &amp; Educación</departamento></metadatos>');
  await writeAuditFile(directory, { boeId: id, timestamp, audit: report, ...publication });
  const [item] = await readAuditFiles(directory);
  expect(item).toMatchObject({ timestamp, publicationDate: '2026-07-18', department: 'Ciencia & Educación' });
  expect(readBoePublication('<metadatos><fecha_publicacion>20260230</fecha_publicacion></metadatos>').publicationDate).toBeUndefined();
});

test('exposes meaningful report revisions and omits changes only to social posting', async () => {
  const revised = { ...report, nivel_transparencia: 40, resumen_ciudadano: 'Resumen corregido' };
  await writeAuditFile(directory, { boeId: id, timestamp, audit: report });
  await writeAuditFile(directory, { boeId: id, timestamp: timestamp + 1000, audit: revised });
  await writeAuditFile(directory, { boeId: id, timestamp: timestamp + 2000, audit: { ...revised, tweet_sent: true, resumen_tweet: 'Nuevo mensaje' } });

  const [document] = await readWebAuditFiles(directory);
  expect(document.audit.tweet_sent).toBe(true);
  expect(document.revisions).toEqual([{
    timestamp: timestamp + 1000,
    sections: ['score', 'summary'],
    score: { from: 28, to: 40 },
  }]);
});
