
export interface BOEAuditIndexItem {
  id: string;
  titulo: string;
  url_boe: string;
  transparencia: number;
  fecha_auditoria: string;
}

export type AuditCriterion = keyof typeof import('./services/auditRubric.js').AUDIT_CRITERIA;

export interface AuditScoreCriterion {
  id: AuditCriterion;
  points: number;
  reason: string;
  quote?: string;
}

export interface AuditProvenance {
  model?: string;
  methodologyVersion?: string;
  sourceTruncated?: boolean;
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
  scoreBreakdown?: AuditScoreCriterion[];
  findingEvidence?: { finding: string; quote: string }[];
  provenance?: AuditProvenance;
}

export interface ScrapedLaw {
  id: string;
  titulo: string;
  departamento: string;
  seccion: string;
}

export interface AuditPublication {
  publicationDate?: string;
  department?: string;
}

export interface AuditListing extends AuditPublication {
  boeId: string;
  timestamp: number;
  title: string;
  audit: Pick<BOEAuditResponse,
    'nivel_transparencia' | 'resumen_ciudadano' | 'banderas_rojas' | 'comunidad_autonoma' | 'tipologia'>;
}

export interface AuditHistoryItem extends AuditListing {
  audit: BOEAuditResponse;
}

export type AuditRevisionSection = 'title' | 'score' | 'scoreBreakdown' | 'summary' | 'analysis' | 'findings' | 'impact' | 'classification' | 'provenance';

export interface AuditRevision {
  timestamp: number;
  sections: AuditRevisionSection[];
  score?: { from: number; to: number };
}

export interface PublishedAudit extends AuditHistoryItem {
  revisions: AuditRevision[];
}

export type AnalysisState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; item: AuditHistoryItem; saveFailed: boolean };

export type ImportDataPayload =
  | AuditHistoryItem[]
  | (AuditPublication & { boeId: string; title?: string; timestamp?: number; audit: BOEAuditResponse })
  | (AuditPublication & { boe_id: string; title?: string; timestamp?: string; report: BOEAuditResponse; tweeted?: boolean });
