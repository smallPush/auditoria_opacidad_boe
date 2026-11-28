export const SITE_URL = "https://radarboe.es";
export const FEED_PATH = "/feed.xml";

export const auditPath = (boeId: string) => `/audit/${encodeURIComponent(boeId)}`;

export function shortenText(text: string, limit: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  const characters = Array.from(normalized);
  if (characters.length <= limit) return normalized;

  const excerpt = characters.slice(0, limit - 1).join("");
  const lastSpace = excerpt.lastIndexOf(" ");
  return `${lastSpace > excerpt.length * 0.8 ? excerpt.slice(0, lastSpace) : excerpt.trimEnd()}…`;
}

export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Older browsers can still copy a selection.
  }

  if (typeof document.execCommand !== "function") return false;
  const previousFocus = document.activeElement;
  const field = document.createElement("textarea");
  field.value = value;
  field.readOnly = true;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  try {
    field.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }
}
