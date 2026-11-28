import topics from '../data/audit-topics.json';
import type { AuditListing } from '../types';
import { normalizeSearch } from './auditSearch';

export const AUDIT_TOPICS = topics;
export type AuditTopic = typeof topics[number];

export const topicPagePath = (slug: string) => `/temas/${slug}`;
export const topicFeedPath = (slug: string) => `/feeds/${slug}.xml`;

export function latestTopicAudits<T extends AuditListing>(reports: T[], topic: AuditTopic): T[] {
  const matches = new RegExp(`\\b(?:${topic.terms.join('|')})\\b`);
  return reports.filter(item => [item.title, item.audit.tipologia, item.audit.resumen_ciudadano]
    .some(value => value && matches.test(normalizeSearch(value))))
    .sort((a, b) => b.timestamp - a.timestamp || a.boeId.localeCompare(b.boeId))
    .slice(0, 30);
}
