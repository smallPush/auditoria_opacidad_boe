import type { ScrapedLaw } from "../types";
import { STORAGE_KEYS } from "../constants";
import { boeIdPattern } from "./auditCatalog.js";
import { normalizePublicationDate } from "./boePublication.js";

export interface BoeEdition {
  publicationDate: string;
  fetchedAt: number;
  articles: ScrapedLaw[];
}

function isBoeArticle(value: unknown): value is ScrapedLaw {
  if (!value || typeof value !== "object") return false;
  const article = value as Partial<ScrapedLaw>;
  return typeof article.id === "string" && boeIdPattern.test(article.id) &&
    typeof article.titulo === "string" && Boolean(article.titulo.trim()) &&
    typeof article.departamento === "string" && typeof article.seccion === "string";
}

export function readCachedBoeEdition(): BoeEdition | null {
  try {
    const data = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.LAST_BOE_EDITION) ?? "null");
    return data?.publicationDate && normalizePublicationDate(data.publicationDate) === data.publicationDate &&
      Number.isFinite(data.fetchedAt) && data.fetchedAt > 0 && data.fetchedAt <= 8.64e15 &&
      Array.isArray(data.articles) && data.articles.length > 0 && data.articles.every(isBoeArticle)
      ? data : null;
  } catch {
    return null;
  }
}

export function cacheBoeEdition(edition: BoeEdition) {
  try {
    const previous = readCachedBoeEdition();
    if (previous && (previous.publicationDate > edition.publicationDate ||
      (previous.publicationDate === edition.publicationDate && previous.fetchedAt > edition.fetchedAt))) return;
    window.localStorage.setItem(STORAGE_KEYS.LAST_BOE_EDITION, JSON.stringify(edition));
  } catch {
    // The current edition remains available in memory if storage is full or disabled.
  }
}

export async function fetchAndParseBOE(url: string, timeoutMs = 5000): Promise<ScrapedLaw[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/xml" },
      signal: controller.signal,
    });
    if (!response.ok) return [];

    const xml = new DOMParser().parseFromString(await response.text(), "text/xml");
    if (xml.querySelector("parsererror")) return [];
    const requestedDate = normalizePublicationDate(url.split("/").at(-1));
    const officialDate = normalizePublicationDate(xml.getElementsByTagName("fecha_publicacion")[0]?.textContent?.trim());
    if (requestedDate && requestedDate !== officialDate) return [];

    return Array.from(xml.querySelectorAll("item"), item => {
      const department = item.closest("departamento");
      return {
        id: (item.getAttribute("id") || item.querySelector("identificador")?.textContent || "").trim(),
        titulo: item.querySelector("titulo")?.textContent?.trim() || "",
        departamento: department?.getAttribute("nombre") || department?.querySelector("nombre")?.textContent || "",
        seccion: item.closest("seccion")?.getAttribute("nombre") || "",
      };
    }).filter(isBoeArticle);
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getLatestBOEUrls(referenceDate = new Date(), days = 5): string[] {
  const [day, month, year] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid" })
    .format(referenceDate).split("/").map(Number);
  const baseTime = Date.UTC(year, month - 1, day);
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(baseTime - offset * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
    return `https://www.boe.es/datosabiertos/api/boe/sumario/${date}`;
  });
}

export async function fetchLatestBOEEdition(referenceDate = new Date()): Promise<BoeEdition | null> {
  for (const url of getLatestBOEUrls(referenceDate)) {
    const articles = await fetchAndParseBOE(url);
    const publicationDate = normalizePublicationDate(url.split("/").at(-1));
    if (articles.length && publicationDate) return { publicationDate, fetchedAt: Date.now(), articles };
  }
  return null;
}
