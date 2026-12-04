import { describe, it, expect, mock, beforeEach } from "bun:test";

const quote = "El presupuesto & el plazo se publicarán cada año.";
const invented = "La disposición no incluye información presupuestaria.";
const xml = "<documento><texto><p>El presupuesto &amp; el <em>plazo</em> se publicarán cada año.</p><p>Se publicará por separado.</p></texto></documento>";

function auditResponse() {
  return {
    nivel_transparencia: 99,
    analisis_critico: "Análisis",
    resumen_ciudadano: "Resumen",
    resumen_tweet: "Mensaje para redes",
    hallazgos: [{ finding: "Plazo anual", quote }, { finding: "Alerta sin cita", quote: invented }],
    criterios: [
      { id: "clarity", points: 25, reason: "Objetivo claro", quote },
      { id: "implementation", points: 20, reason: "Plazo anual", quote: "se publicarán cada año. Se publicará por separado." },
      { id: "resources", points: 15, reason: "Importe sin precisar", quote: invented },
      { id: "accountability", points: 0, reason: "Sin supervisión acreditada", quote: "" },
    ],
    vencedores_vencidos: { ganadores: [], perdedores: [] },
    comunidad_autonoma: "Estatal",
    tipologia: "Social",
  };
}

let response = auditResponse();
mock.module("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: async () => ({ text: JSON.stringify(response), modelVersion: "gemini-test-version" }),
    };
  },
}));

const { analyzeBOE } = await import("../geminiService");
const { normalizeAuditDocument, toAuditDocument, toAuditListing } = await import("../auditCatalog.js");
const apiKey = "valid-api-key-that-is-long-enough";

describe("geminiService", () => {
  beforeEach(() => {
    response = auditResponse();
  });

  it("requires a user API key", async () => {
    await expect(analyzeBOE(xml, "es")).rejects.toThrow("La clave de Gemini falta o no es válida");
  });

  it("adds criterion points and retains literal excerpts from the supplied BOE text", async () => {
    const audit = await analyzeBOE(xml, "es", apiKey);
    expect(audit.nivel_transparencia).toBe(60);
    expect(audit.scoreBreakdown?.map(criterion => criterion.quote)).toEqual([quote, undefined, undefined, undefined]);
    expect(audit.banderas_rojas).toEqual(["Plazo anual", "Alerta sin cita"]);
    expect(audit.findingEvidence).toEqual([{ finding: "Plazo anual", quote }]);
    expect(audit.provenance).toEqual({ model: "gemini-test-version", methodologyVersion: "1.0", sourceTruncated: false });

    const item = { boeId: "BOE-A-2026-1", timestamp: 0, title: "Informe", audit };
    const reloaded = normalizeAuditDocument(JSON.parse(JSON.stringify(toAuditDocument(item))));
    expect(reloaded?.audit.scoreBreakdown?.[0].quote).toBe(quote);
    expect(reloaded?.audit.findingEvidence).toEqual(audit.findingEvidence);
    expect(reloaded?.audit.provenance).toEqual(audit.provenance);
    expect(toAuditListing(item).audit).not.toHaveProperty("provenance");
  });

  it("falls back to an empty social summary", async () => {
    response.resumen_tweet = "";
    expect((await analyzeBOE(xml, "es", apiKey)).resumen_tweet).toBe("");
  });

  it("rejects a rubric with an invalid or repeated criterion", async () => {
    response.criterios[1].id = "clarity";
    await expect(analyzeBOE(xml, "es", apiKey)).rejects.toThrow("Invalid audit score breakdown");
    response = auditResponse();
    response.criterios[1].points = 26;
    await expect(analyzeBOE(xml, "es", apiKey)).rejects.toThrow("Invalid audit score breakdown");
  });

  it("marks partial source text and excludes quotations after the input limit", async () => {
    const longXml = xml.replace("<texto>", `<texto><p>${"x".repeat(30000)}</p>`);
    const audit = await analyzeBOE(longXml, "es", apiKey);
    expect(audit.provenance?.sourceTruncated).toBe(true);
    expect(audit.scoreBreakdown?.[0].quote).toBeUndefined();
    expect(audit.findingEvidence).toEqual([]);
  });
});
