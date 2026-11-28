import { boeIdPattern } from './auditCatalog.js';
import { auditPath } from './sharing';

export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').toLowerCase();
}

export function resolveAuditSearch(input: string): { path: string } | { officialUrl: string } | null {
  const text = input.trim();
  if (!text) return null;

  if (boeIdPattern.test(text.toUpperCase())) return { path: auditPath(text.toUpperCase()) };

  const source = /^(?:www\.)?boe\.es(?:\/|$)/i.test(text) ? `https://${text}` : text;
  if (/^https?:\/\//i.test(source)) {
    try {
      const url = new URL(source);
      const isOfficial = ['boe.es', 'www.boe.es'].includes(url.hostname) && !url.username && !url.password && !url.port;
      if (isOfficial) {
        const queryId = url.searchParams.get('id')?.toUpperCase();
        const fileId = url.pathname.match(/\/(BOE-[A-Z]-\d+-\d+)(?:\.(?:pdf|xml|html?))?\/?$/i)?.[1].toUpperCase();
        const id = [queryId, fileId].find(value => value && boeIdPattern.test(value));
        if (id) return { path: auditPath(id) };
        url.protocol = 'https:';
        return { officialUrl: url.href };
      }
    } catch {
      // An incomplete URL can still be used as a text query.
    }
  }

  return { path: `/history?${new URLSearchParams({ q: text })}` };
}
