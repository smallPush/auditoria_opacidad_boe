import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { normalizeAuditDocument, selectAuditFiles, toAuditDocument } from '../services/auditCatalog.js';

export async function readAuditFiles(directory, options = {}) {
  const files = {};
  for (const filename of await readdir(directory)) {
    if (!filename.startsWith('Audit_') || !filename.endsWith('.json')) continue;
    try {
      files[filename] = JSON.parse(await readFile(path.join(directory, filename), 'utf8'));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  return selectAuditFiles(files, options);
}

async function writeJson(directory, filename, data) {
  const temporary = path.join(directory, `.${filename}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, JSON.stringify(data, null, 2));
    await rename(temporary, path.join(directory, filename));
  } finally {
    await unlink(temporary).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

export async function writeAuditFile(directory, document, existingFilename) {
  const item = normalizeAuditDocument(document);
  if (!item) throw new Error('Invalid audit report');
  const filename = existingFilename ?? `Audit_${item.boeId}_${item.timestamp}.json`;
  await writeJson(directory, filename, toAuditDocument(item));
  return filename;
}

export async function rebuildAuditIndex(directory, reports) {
  const filename = `BOE_Audit_Index_${Date.now()}.json`;
  const files = await readdir(directory);
  await writeJson(directory, filename, reports.map(item => ({
    id: item.boeId,
    titulo: item.title,
    url_boe: `https://www.boe.es/buscar/doc.php?id=${item.boeId}`,
    transparencia: item.audit.nivel_transparencia,
    fecha_auditoria: new Date(item.timestamp).toISOString(),
  })));
  for (const file of files) {
    if (/^BOE_Audit_Index_\d+\.json$/.test(file) && file !== filename) {
      await unlink(path.join(directory, file));
    }
  }
}

export async function saveAuditFiles(directory, data) {
  const documents = Array.isArray(data) ? data : [data];
  const importedAt = Date.now();
  const items = documents.map(document => normalizeAuditDocument({
    ...document,
    timestamp: document?.timestamp ?? importedAt,
  }));
  if (!items.length || items.some(item => !item)) throw new Error('Invalid audit report');

  const existing = new Map((await readAuditFiles(directory)).map(item => [item.boeId, item]));
  for (const item of items) {
    const previous = existing.get(item.boeId);
    const filename = await writeAuditFile(directory, toAuditDocument(item),
      previous?.timestamp === item.timestamp ? previous.filename : undefined);
    if (!previous || item.timestamp >= previous.timestamp) {
      existing.set(item.boeId, { ...item, filename });
    }
  }

  const reports = await readAuditFiles(directory);
  await rebuildAuditIndex(directory, reports);
  const ids = new Set(items.map(item => item.boeId));
  return reports.filter(item => ids.has(item.boeId));
}
