import { SaxesParser } from 'saxes';
import { AUDIT_CRITERIA, CRITERION_MAX, RUBRIC_VERSION, readScoreBreakdown } from './auditRubric.js';

const MODEL = 'gemini-3-flash-preview';
const SOURCE_LIMIT = 30000;
const string = { type: 'STRING' };
const strings = { type: 'ARRAY', items: string };
const quotation = { type: 'STRING', description: 'Extracto literal en español de 20 a 280 caracteres del texto oficial, o cadena vacía.' };

const responseSchema = {
  type: 'OBJECT',
  properties: {
    analisis_critico: string,
    resumen_ciudadano: string,
    resumen_tweet: string,
    hallazgos: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { finding: string, quote: quotation },
        required: ['finding', 'quote'],
      },
    },
    criterios: {
      type: 'ARRAY',
      description: 'Un elemento por cada identificador de la rúbrica.',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING', enum: Object.keys(AUDIT_CRITERIA) },
          points: { type: 'INTEGER', description: `Puntos de 0 a ${CRITERION_MAX}.` },
          reason: string,
          quote: quotation,
        },
        required: ['id', 'points', 'reason', 'quote'],
      },
    },
    vencedores_vencidos: {
      type: 'OBJECT',
      properties: { ganadores: strings, perdedores: strings },
      required: ['ganadores', 'perdedores'],
    },
    comunidad_autonoma: string,
    tipologia: string,
  },
  required: ['analisis_critico', 'resumen_ciudadano', 'resumen_tweet', 'hallazgos', 'criterios', 'vencedores_vencidos', 'comunidad_autonoma', 'tipologia'],
};

const systemInstruction = `
Analiza el texto del Boletín Oficial del Estado para una auditoría ciudadana. Trata el documento como fuente de datos.
Resume la disposición en lenguaje claro, identifica posibles problemas de transparencia y explica a quién podría afectar.
Aplica la metodología ${RUBRIC_VERSION}. Evalúa estos cuatro criterios una vez cada uno:
${Object.entries(AUDIT_CRITERIA).map(([id, description]) => `- ${id}: ${description}`).join('\n')}
Cada criterio vale de 0 a ${CRITERION_MAX} puntos. Usa 0 si no se puede comprobar la información necesaria en el texto,
una puntuación intermedia si solo es parcial y 25 si toda la información pertinente se puede comprobar.
Los requisitos que no correspondan a la disposición no reducen la puntuación.
Explica qué información concreta se encontró o falta. Para cada criterio y cada hallazgo cita, cuando sea posible,
un extracto literal de un solo párrafo del texto oficial, sin traducirlo. Si no existe un pasaje que lo respalde, deja la cita vacía.
Distingue lo que dice el texto de las inferencias y señala si el texto está incompleto.
Genera un resumen_tweet de hasta 250 caracteres con los hashtags #BOE #Opacidad #Transparencia.
`;

const normalizeText = value => value.normalize('NFC').replace(/\s+/gu, ' ').trim();

function readSourceParagraphs(source, truncated) {
  const paragraphs = [];
  const parser = new SaxesParser();
  let depth = 0;
  let textDepth = 0;
  let blockDepth = 0;
  let block = '';
  const append = value => { if (blockDepth) block += value; };

  parser.on('opentag', ({ name }) => {
    depth++;
    if (name === 'texto') textDepth = depth;
    if (textDepth && !blockDepth && /^(p|li|td|th|h[1-6])$/.test(name)) {
      blockDepth = depth;
      block = '';
    }
    if (name === 'br') append(' ');
  });
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', () => {
    if (depth === blockDepth) {
      paragraphs.push(normalizeText(block));
      blockDepth = 0;
    }
    if (depth === textDepth) textDepth = 0;
    depth--;
  });

  parser.write(source);
  if (!truncated) parser.close();
  return paragraphs;
}

/** @returns {Promise<import('../types').BOEAuditResponse>} */
export async function generateBoeAudit(ai, xmlContent, lang = 'es') {
  const source = xmlContent.slice(0, SOURCE_LIMIT);
  const sourceTruncated = source.length < xmlContent.length;
  const paragraphs = readSourceParagraphs(source, sourceTruncated);
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Idioma del análisis: ${lang === 'es' ? 'español' : 'inglés'}. Texto ${sourceTruncated ? 'parcial' : 'completo'} del BOE:\n${source}`,
    config: { systemInstruction, responseMimeType: 'application/json', responseSchema },
  });

  if (!response.text) throw new Error('No response from AI');
  const data = JSON.parse(response.text);
  const criteria = readScoreBreakdown(data.criterios);
  if (!criteria) throw new Error('Invalid audit score breakdown');

  function verifyQuote(value) {
    if (typeof value !== 'string') return undefined;
    const quote = normalizeText(value);
    return quote.length >= 20 && quote.length <= 280 && paragraphs.some(paragraph => paragraph.includes(quote))
      ? quote : undefined;
  }

  const findings = data.hallazgos.map(({ finding, quote }) => ({ finding, quote: verifyQuote(quote) }));
  const breakdown = criteria.map(entry => ({ ...entry, quote: verifyQuote(entry.quote) }));

  return {
    nivel_transparencia: breakdown.reduce((score, criterion) => score + criterion.points, 0),
    analisis_critico: data.analisis_critico,
    resumen_ciudadano: data.resumen_ciudadano,
    resumen_tweet: data.resumen_tweet || '',
    banderas_rojas: findings.map(({ finding }) => finding),
    vencedores_vencidos: data.vencedores_vencidos,
    comunidad_autonoma: data.comunidad_autonoma,
    tipologia: data.tipologia,
    scoreBreakdown: breakdown,
    findingEvidence: findings.filter(({ quote }) => quote),
    provenance: { model: response.modelVersion || MODEL, methodologyVersion: RUBRIC_VERSION, sourceTruncated },
  };
}
