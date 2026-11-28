const boeIdPattern = /^BOE-[A-Z]-\d+-\d+$/;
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

  const flags = report.banderas_rojas ?? report.banderas_red_flags;
  return {
    boeId,
    title: nonEmpty(document.title) ? document.title : boeId,
    timestamp,
    audit: {
      ...report,
      banderas_rojas: isStringList(flags) ? flags : [],
      resumen_tweet: typeof report.resumen_tweet === 'string' ? report.resumen_tweet : '',
      tweet_sent: document.tweeted === true || report.tweet_sent === true,
    },
  };
}

export function selectAuditFiles(files) {
  const selected = new Map();
  for (const [filename, document] of Object.entries(files)) {
    const item = normalizeAuditDocument(document);
    if (!item) continue;

    const previous = selected.get(item.boeId);
    if (!previous || item.timestamp > previous.timestamp ||
        (item.timestamp === previous.timestamp && filename < previous.filename)) {
      selected.set(item.boeId, { ...item, filename });
    }
  }
  return [...selected.values()].sort((a, b) => b.timestamp - a.timestamp || a.boeId.localeCompare(b.boeId));
}

/** @param {import('../types').AuditHistoryItem} item */
export function toAuditDocument(item) {
  return {
    boe_id: item.boeId,
    title: item.title,
    timestamp: new Date(item.timestamp).toISOString(),
    report: item.audit,
    tweeted: item.audit.tweet_sent === true,
  };
}
