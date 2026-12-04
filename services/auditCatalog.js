import { normalizePublicationDate } from './boePublication.js';
import { readAuditProvenance, readFindingEvidence, readScoreBreakdown } from './auditRubric.js';

export const boeIdPattern = /^BOE-[A-Z]-\d+-\d+$/;
const nonEmpty = value => typeof value === 'string' && value.trim().length > 0;
const isStringList = value => Array.isArray(value) && value.every(item => typeof item === 'string');

/** @returns {import('../types').AuditHistoryItem | null} */
export function normalizeAuditDocument(document) {
  const boeId = document?.boe_id ?? document?.boeId;
  const report = document?.report ?? document?.audit;
  const date = document?.timestamp;
  const timestamp = typeof date === 'string' ? Date.parse(date) : date;
  if (typeof boeId !== 'string' || !boeIdPattern.test(boeId) || !Number.isFinite(timestamp) ||
      Math.abs(timestamp) > 8.64e15 || !Number.isFinite(report?.nivel_transparencia) ||
      report.nivel_transparencia < 0 || report.nivel_transparencia > 100 ||
      !nonEmpty(report.analisis_critico) || !nonEmpty(report.resumen_ciudadano) ||
      !isStringList(report.vencedores_vencidos?.ganadores) ||
      !isStringList(report.vencedores_vencidos?.perdedores)) {
    return null;
  }

  const { scoreBreakdown, findingEvidence, provenance, ...storedReport } = report;
  const flags = report.banderas_rojas ?? report.banderas_red_flags;
  const findings = isStringList(flags) ? flags : [];
  const breakdown = readScoreBreakdown(scoreBreakdown);
  const evidence = readFindingEvidence(findingEvidence, findings);
  const metadata = readAuditProvenance(provenance);
  const publicationDate = normalizePublicationDate(document.publicationDate);
  const department = nonEmpty(document.department) ? document.department.trim() : undefined;
  return {
    boeId,
    title: nonEmpty(document.title) ? document.title : boeId,
    timestamp,
    ...(publicationDate && { publicationDate }),
    ...(department && { department }),
    audit: {
      ...storedReport,
      banderas_rojas: findings,
      ...(breakdown?.reduce((total, entry) => total + entry.points, 0) === report.nivel_transparencia && { scoreBreakdown: breakdown }),
      ...(evidence && { findingEvidence: evidence }),
      ...(metadata && { provenance: metadata }),
      resumen_tweet: typeof report.resumen_tweet === 'string' ? report.resumen_tweet : '',
      tweet_sent: document.tweeted === true || report.tweet_sent === true,
    },
  };
}

export function selectAuditFiles(files, { includeRevisions = false } = {}) {
  const selected = new Map();
  for (const [filename, document] of Object.entries(files)) {
    const item = normalizeAuditDocument(document);
    if (!item) continue;

    const key = includeRevisions ? `${item.boeId}:${item.timestamp}` : item.boeId;
    const previous = selected.get(key);
    if (!previous || item.timestamp > previous.timestamp ||
        (item.timestamp === previous.timestamp && filename < previous.filename)) {
      selected.set(key, { ...item, filename });
    }
  }
  return [...selected.values()].sort((a, b) => b.timestamp - a.timestamp || a.boeId.localeCompare(b.boeId));
}

/** @param {import('../types').AuditHistoryItem} item @returns {import('../types').AuditListing} */
export function toAuditListing({ boeId, title, timestamp, publicationDate, department, audit }) {
  const { nivel_transparencia, resumen_ciudadano, banderas_rojas, comunidad_autonoma, tipologia } = audit;
  return {
    boeId, title, timestamp, publicationDate, department,
    audit: { nivel_transparencia, resumen_ciudadano, banderas_rojas, comunidad_autonoma, tipologia },
  };
}

/** @param {import('../types').AuditHistoryItem} item */
export function toAuditDocument(item) {
  return {
    boe_id: item.boeId,
    title: item.title,
    timestamp: new Date(item.timestamp).toISOString(),
    ...(item.publicationDate && { publicationDate: item.publicationDate }),
    ...(item.department && { department: item.department }),
    report: item.audit,
    tweeted: item.audit.tweet_sent === true,
  };
}
