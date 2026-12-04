import { GoogleGenAI } from "@google/genai";
import { BOEAuditResponse } from "../types";
import { generateBoeAudit } from "./auditGeneration.js";
import { translations, Language } from "../translations";

let isApiBlocked = false;

const validateApiKey = (lang: Language, userApiKey?: string) => {
  // Use user-provided API key ONLY.
  // We no longer fallback to VITE_GEMINI_API_KEY to prevent accidental exposure of server-side keys in the client bundle.
  const apiKey = userApiKey;
  if (!apiKey || apiKey === 'undefined' || apiKey === 'null' || apiKey.length < 15) {
    throw new Error(translations[lang].apiKeyError);
  }
  return apiKey;
};

// Audits a BOE law XML content using Gemini 3 Flash.
export const analyzeBOE = async (xmlContent: string, lang: Language = 'es', userApiKey?: string): Promise<BOEAuditResponse> => {
  const apiKey = validateApiKey(lang, userApiKey);
  if (isApiBlocked && !userApiKey) throw new Error("API calls are blocked due to a previous error.");
  
  try {
    return await generateBoeAudit(new GoogleGenAI({ apiKey }), xmlContent, lang);
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.toLowerCase().includes("api key") || error.message.includes("401") || error.message.includes("403")) {
        isApiBlocked = true;
        throw new Error(`${translations[lang].apiKeyError} Details: ${error.message}`);
      }
    }
    console.error("Gemini API Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Fallo desconocido";
    throw new Error(`Error al analizar el BOE: ${errorMessage}`);
  }
};