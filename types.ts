
export interface BOEAuditIndexItem {
  id: string;
  titulo: string;
  url_boe: string;
  transparencia: number;
  fecha_auditoria: string;
}

export interface BOEArticle {
  id: string;
  title: string;
  url: string;
  category: string;
}

export interface BOEAuditResponse {
  nivel_transparencia: number;
  analisis_critico: string;
  resumen_ciudadano: string;
  resumen_tweet: string;
  banderas_rojas: string[];
  vencedores_vencidos: {
    ganadores: string[];
    perdedores: string[];
  };
  comunidad_autonoma?: string;
  tipologia?: string;
  tweet_sent?: boolean;
}

export interface ScrapedLaw {
  id: string;
  titulo: string;
  departamento: string;
  seccion: string;
}

export interface AuditHistoryItem {
  boeId: string;
  timestamp: number;
  title: string;
  audit: BOEAuditResponse;
}

export type AnalysisState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; item: AuditHistoryItem; saveFailed: boolean };

export type ImportDataPayload =
  | AuditHistoryItem[]
  | { boeId: string; title?: string; timestamp?: number; audit: BOEAuditResponse }
  | { boe_id: string; title?: string; timestamp?: string; report: BOEAuditResponse; tweeted?: boolean };
