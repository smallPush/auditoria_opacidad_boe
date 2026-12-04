import { readAuditFiles } from './audit-files.js';
import publicationMetadata from '../data/audit-publications.json';
import type { AuditHistoryItem, AuditPublication, AuditRevision, AuditRevisionSection, PublishedAudit } from '../types';

const publications: Partial<Record<string, AuditPublication>> = publicationMetadata;

function getRevisionFields(item: AuditHistoryItem): Record<AuditRevisionSection, unknown> {
  const { audit } = item;
  return {
    title: item.title,
    score: audit.nivel_transparencia,
    scoreBreakdown: audit.scoreBreakdown,
    summary: audit.resumen_ciudadano,
    analysis: audit.analisis_critico,
    findings: [audit.banderas_rojas, audit.findingEvidence],
    impact: [audit.vencedores_vencidos.ganadores, audit.vencedores_vencidos.perdedores],
    classification: [audit.comunidad_autonoma, audit.tipologia],
    provenance: audit.provenance,
  };
}

function describeRevisions(history: AuditHistoryItem[]): AuditRevision[] {
  return history.slice(0, -1).flatMap((report, index) => {
    const current = getRevisionFields(report);
    const previous = getRevisionFields(history[index + 1]);
    const sections = (Object.keys(current) as AuditRevisionSection[]).filter(section =>
      JSON.stringify(current[section]) !== JSON.stringify(previous[section]));
    if (!sections.length) return [];

    return [{
      timestamp: report.timestamp,
      sections,
      ...(sections.includes('score') && {
        score: { from: history[index + 1].audit.nivel_transparencia, to: report.audit.nivel_transparencia },
      }),
    }];
  });
}

export async function readWebAuditFiles(directory: string): Promise<PublishedAudit[]> {
  const reports = await readAuditFiles(directory, { includeRevisions: true });
  const byId = new Map<string, AuditHistoryItem[]>();
  for (const { filename, ...report } of reports) {
    const history = byId.get(report.boeId) ?? [];
    history.push(report);
    byId.set(report.boeId, history);
  }
  return Array.from(byId.values(), history => ({
    ...publications[history[0].boeId],
    ...history[0],
    revisions: describeRevisions(history),
  }));
}
