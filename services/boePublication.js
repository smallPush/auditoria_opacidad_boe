/** @param {unknown} value */
export function normalizePublicationDate(value) {
  if (typeof value !== 'string') return undefined;
  const match = value.match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
  if (!match) return undefined;
  const date = `${match[1]}-${match[2]}-${match[3]}`;
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date ? date : undefined;
}

/** @param {string} xml @returns {import('../types').AuditPublication} */
export function readBoePublication(xml) {
  const metadata = xml.match(/<metadatos\b[^>]*>([\s\S]*?)<\/metadatos>/)?.[1] ?? '';
  const publicationDate = normalizePublicationDate(metadata.match(/<fecha_publicacion>(\d{8})<\/fecha_publicacion>/)?.[1]);
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const department = metadata.match(/<departamento\b[^>]*>([^<]*)<\/departamento>/)?.[1]
    ?.trim().replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => entities[name]);
  return { publicationDate, department: department || undefined };
}
