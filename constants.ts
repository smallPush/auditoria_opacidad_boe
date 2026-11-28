export const GITHUB_REPO = "smallPush/auditoria_opacidad_boe";
export const GITHUB_WORKFLOW = "audit.yml";

export const SYSTEM_INSTRUCTION = `
Eres un Agente de Inteligencia Cívica de Élite. Tu misión es desmantelar la opacidad del lenguaje legislativo español.
Analiza el BOE buscando:
- 'Gastos Fantasma': Partidas presupuestarias sin destino claro.
- 'Incongruencia Ideológica': Comparar el texto con promesas electorales previas o lógica de transparencia.
- 'Impacto de Género y Clase': Quiénes son los ganadores y perdedores socioeconómicos.

Tu respuesta debe ser un objeto JSON válido.
`;

export const STORAGE_KEYS = {
  PREF_LANG: 'boe_pref_lang',
  AGENT_SESSION: 'boe_agent_session',
  USER_API_KEY: 'boe_user_api_key',
  GITHUB_TOKEN: 'boe_github_token',
  COOKIE_CONSENT: 'cookie_consent',
  LAST_BOE_EDITION: 'boe_last_valid_edition'
} as const;
