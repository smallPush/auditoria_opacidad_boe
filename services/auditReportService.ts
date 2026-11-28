/// <reference types="vite/client" />
import type { AuditHistoryItem, AuditListing, ImportDataPayload, PublishedAudit } from "../types";
import { boeIdPattern } from "./auditCatalog.js";
import { auditDataPath, AUDIT_ARCHIVE_PATH, AUDIT_CATALOG_PATH } from "./auditDataPaths";

export const canSaveAuditFiles = import.meta.env.DEV === true;

async function requestAuditData(url: string, signal?: AbortSignal) {
  return fetch(url, { signal, headers: { Accept: 'application/json' }, cache: 'no-cache' });
}

export async function getAuditHistory(signal?: AbortSignal): Promise<AuditListing[]> {
  const response = await requestAuditData(AUDIT_CATALOG_PATH, signal);
  if (!response.ok) throw new Error(`Could not load the audit catalog (${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid audit catalog');
  return data;
}

export async function getAuditDetail(boeId: string, signal?: AbortSignal): Promise<PublishedAudit | null> {
  if (!boeIdPattern.test(boeId)) return null;
  const response = await requestAuditData(auditDataPath(boeId), signal);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load the audit report (${response.status})`);
  const data = await response.json();
  if (data?.boeId !== boeId || !data.audit) throw new Error('Invalid audit report');
  return data;
}

export async function getAuditArchive(): Promise<AuditHistoryItem[]> {
  const response = await requestAuditData(AUDIT_ARCHIVE_PATH);
  if (!response.ok) throw new Error(`Could not load the audit archive (${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid audit archive');
  return data;
}

export async function saveAuditFiles(data: ImportDataPayload): Promise<AuditHistoryItem[]> {
  if (!canSaveAuditFiles) throw new Error("Saving audit files requires the local development server");

  const response = await fetch("/api/save-audit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Bridge-Secret": import.meta.env.VITE_BRIDGE_SECRET,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error || `Could not save the audit file (${response.status})`);
  }
  return (await response.json()).reports;
}

export function getFeaturedAudits<T extends AuditListing>(history: T[]): T[] {
  const byDate = (a: T, b: T) =>
    b.timestamp - a.timestamp || a.boeId.localeCompare(b.boeId);
  const seen = new Set<string>();
  const [latest, ...rest] = [...history].sort(byDate).filter(item => {
    if (seen.has(item.boeId)) return false;
    seen.add(item.boeId);
    return true;
  });
  if (!latest) return [];

  const cutoff = latest.timestamp - 30 * 24 * 60 * 60 * 1000;
  const alerts = rest
    .filter(item => item.timestamp >= cutoff && item.audit.nivel_transparencia <= 33)
    .sort((a, b) => a.audit.nivel_transparencia - b.audit.nivel_transparencia || byDate(a, b))
    .slice(0, 2);
  const featured = [latest, ...alerts];
  const featuredIds = new Set(featured.map(item => item.boeId));
  return [...featured, ...rest.filter(item => !featuredIds.has(item.boeId))].slice(0, 3);
}
