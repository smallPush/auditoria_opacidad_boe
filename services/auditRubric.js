export const RUBRIC_VERSION = '1.0';
export const CRITERION_MAX = 25;

export const AUDIT_CRITERIA = {
  clarity: 'Claridad: propósito, alcance y obligaciones explícitos y comprensibles.',
  implementation: 'Aplicación: condiciones, responsables, procedimiento y plazos identificables cuando corresponda.',
  resources: 'Trazabilidad: identificación de destinatarios, requisitos y recursos o importes cuando corresponda.',
  accountability: 'Control: criterios de decisión, seguimiento, publicidad o revisión cuando corresponda.',
};

const criterionIds = Object.keys(AUDIT_CRITERIA);
const hasText = value => typeof value === 'string' && value.trim().length > 0;
const isQuote = value => typeof value === 'string' && value.trim().length >= 20 && value.length <= 280;

export function readScoreBreakdown(value) {
  if (!Array.isArray(value) || value.length !== criterionIds.length) return undefined;
  const criteria = criterionIds.map(id => value.find(entry => entry?.id === id));
  if (!criteria.every(entry => entry && Number.isInteger(entry.points) &&
    entry.points >= 0 && entry.points <= CRITERION_MAX && hasText(entry.reason))) return undefined;

  return criteria.map(({ id, points, reason, quote }) => ({
    id, points, reason: reason.trim(), ...(isQuote(quote) && { quote: quote.trim() }),
  }));
}

export function readAuditProvenance(value) {
  const model = hasText(value?.model) ? value.model.trim() : undefined;
  const methodologyVersion = hasText(value?.methodologyVersion) ? value.methodologyVersion.trim() : undefined;
  const sourceTruncated = typeof value?.sourceTruncated === 'boolean' ? value.sourceTruncated : undefined;
  if (!model && !methodologyVersion && sourceTruncated === undefined) return undefined;
  return { model, methodologyVersion, sourceTruncated };
}

export function readFindingEvidence(value, findings) {
  if (!Array.isArray(value)) return undefined;
  const evidence = value.filter(entry => findings.includes(entry?.finding) && isQuote(entry?.quote))
    .map(({ finding, quote }) => ({ finding, quote: quote.trim() }));
  return evidence.length ? evidence : undefined;
}
