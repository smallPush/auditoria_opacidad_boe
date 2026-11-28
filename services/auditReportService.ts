/// <reference types="vite/client" />
import type { AuditHistoryItem, ImportDataPayload } from "../types";
import { selectAuditFiles } from "./auditCatalog.js";

export const canSaveAuditFiles = import.meta.env.DEV === true;

export function getAuditHistory(): AuditHistoryItem[] {
  if (typeof import.meta.env.DEV !== "boolean") return [];
  const reports = import.meta.glob("../audited_reports/Audit_*.json", {
    eager: true,
    import: "default",
  });
  return selectAuditFiles(reports).map(({ filename, ...item }) => item);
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

export function getFeaturedAudits(history: AuditHistoryItem[]): AuditHistoryItem[] {
  const byDate = (a: AuditHistoryItem, b: AuditHistoryItem) =>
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
