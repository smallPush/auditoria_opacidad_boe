import { expect, test } from "bun:test";
import type { AuditHistoryItem } from "../../types";
import { getFeaturedAudits } from "../auditReportService";

function report(number: number, ageInDays: number, transparency: number): AuditHistoryItem {
  return {
    boeId: `BOE-A-2026-${number}`,
    title: `Report ${number}`,
    timestamp: Date.UTC(2026, 6, 31) - ageInDays * 86400000,
    audit: {
      nivel_transparencia: transparency,
      resumen_ciudadano: "Summary",
      analisis_critico: "Analysis",
      resumen_tweet: "",
      banderas_rojas: [],
      vencedores_vencidos: { ganadores: [], perdedores: [] },
    },
  };
}

test("features the latest audit and prioritizes low scores within the recent window", () => {
  const latest = report(1, 0, 70);
  const recent = report(2, 2, 10);
  const critical = report(3, 30, 5);
  const older = report(4, 31, 1);
  expect(getFeaturedAudits([older, recent, latest, critical])).toEqual([latest, critical, recent]);
});

test("fills missing alerts by date and shows each document once", () => {
  const latest = report(1, 0, 70);
  const recent = report(2, 3, 40);
  const older = report(3, 50, 55);
  expect(getFeaturedAudits([older, report(1, 2, 5), recent, latest])).toEqual([latest, recent, older]);
  expect(getFeaturedAudits([older])).toEqual([older]);
  expect(getFeaturedAudits([])).toEqual([]);
});
