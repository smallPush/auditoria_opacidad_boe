import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, ExternalLink, KeyRound } from "lucide-react";
import type { AnalysisState, AuditHistoryItem, AuditListing, PublishedAudit } from "../types";
import type { Language, Translations } from "../translations";
import { auditPath, shortenText } from "../services/sharing";
import { getAuditDetail } from "../services/auditReportService";
import { boeIdPattern } from "../services/auditCatalog.js";
import AuditDashboard from "./AuditDashboard";
import AuditCorrections from "./AuditCorrections";
import SEO from "./SEO";

interface AuditTriggerProps {
  performAudit: (boeId: string) => void;
  auditStates: Partial<Record<string, AnalysisState>>;
  t: Translations;
  isLoggedIn: boolean;
  hasApiKey: boolean;
  openCredentials: () => void;
  onSave?: (item: AuditHistoryItem) => Promise<void>;
  lang: Language;
  history: AuditListing[];
  auditDataVersion: number;
  isCatalogLoading: boolean;
}

type AuditLookup = { boeId: string } & (
  { status: "ready"; item: PublishedAudit | null } | { status: "error" }
);

const AuditTrigger: React.FC<AuditTriggerProps> = ({
  performAudit, auditStates, t, isLoggedIn, hasApiKey, openCredentials,
  onSave, lang, history, auditDataVersion, isCatalogLoading,
}) => {
  const { boeId } = useParams<{ boeId: string }>();
  const navigate = useNavigate();
  const [lookupResult, setLookupResult] = useState<AuditLookup>();
  const [attempt, setAttempt] = useState(0);
  const lookup = lookupResult?.boeId === boeId ? lookupResult : undefined;
  const published = lookup?.status === "ready" ? lookup.item : null;
  const expectsPublished = history.some(item => item.boeId === boeId);
  const waitsForCatalog = lookup?.status === "ready" && !published && isCatalogLoading;
  const reportLoadFailed = lookup?.status === "error" || (lookup?.status === "ready" && !published && expectsPublished);
  const state = boeId ? auditStates[boeId] : undefined;
  const item = published ?? (state?.status === "ready" ? state.item : undefined);
  const autoGenerate = lookup?.status === "ready" && !waitsForCatalog && !reportLoadFailed &&
    hasApiKey && !published && !state && Boolean(boeId && boeIdPattern.test(boeId));

  useEffect(() => {
    if (!boeId) return;
    const controller = new AbortController();
    getAuditDetail(boeId, controller.signal).then(item => {
      if (!controller.signal.aborted) setLookupResult({ boeId, status: "ready", item });
    }).catch(() => {
      if (!controller.signal.aborted) setLookupResult({ boeId, status: "error" });
    });
    return () => controller.abort();
  }, [boeId, auditDataVersion, attempt]);

  useEffect(() => {
    if (boeId && autoGenerate) performAudit(boeId);
  }, [boeId, autoGenerate, performAudit]);

  if (!boeId) return null;

  if (item) {
    const { audit, title, timestamp } = item;
    const keywords = [
      "BOE", boeId, "Auditoría", "Transparencia", ...audit.banderas_rojas,
      audit.tipologia, audit.comunidad_autonoma,
    ].filter((keyword): keyword is string => Boolean(keyword));

    return (
      <div className="space-y-6">
        <SEO
          title={`${t.auditPageTitle} ${boeId} - ${title}`}
          description={shortenText(audit.resumen_ciudadano, 180)}
          keywords={keywords}
          canonicalPath={auditPath(boeId)}
          type="article"
        />
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-paper border border-line px-6 py-3 rounded-md text-ink hover:bg-surface transition-all"
        >
          <ArrowLeft size={18} /> {t.backToHome}
        </Link>
        <h1 className="text-2xl font-semibold leading-tight text-ink sm:text-3xl">{title}</h1>
        {published && <AuditCorrections key={boeId} report={published} lang={lang} />}
        {!published && (
          <p role="status" className="rounded-md border border-warning/60 bg-warning/10 p-4 text-warning">
            {state?.status === "ready" && state.saveFailed ? t.auditFileSaveFailed : t.auditPendingPublication}
          </p>
        )}
        <AuditDashboard
          key={boeId}
          data={audit}
          boeId={boeId}
          title={title}
          timestamp={timestamp}
          lang={lang}
          isLoggedIn={isLoggedIn}
          isPublished={Boolean(published)}
          onSave={onSave ? next => onSave({ ...item, ...next }) : undefined}
          history={history}
          onSelectAudit={id => navigate(`/audit/${id}`)}
        />
      </div>
    );
  }

  if (!lookup || waitsForCatalog || autoGenerate || state?.status === "loading") {
    return (
      <div role="status" className="flex flex-col items-center justify-center py-24 space-y-6">
        <div aria-hidden="true" className="w-16 h-16 border-4 border-accent/20 border-t-accent rounded-full animate-spin" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-semibold">{!lookup || waitsForCatalog ? t.loadingPage : t.decodingOpacity}</h2>
          {lookup && !waitsForCatalog && <p className="text-muted max-w-md mx-auto">{t.processingGemini}</p>}
        </div>
      </div>
    );
  }

  if (reportLoadFailed) {
    return (
      <section className="space-y-4 rounded-md border border-line bg-paper p-6">
        <p role="alert">{t.auditReportLoadFailed}</p>
        <button type="button" className="rounded-lg bg-surface px-4 py-2 font-semibold" onClick={() => { setLookupResult(undefined); setAttempt(value => value + 1); }}>
          {t.retryBtn}
        </button>
      </section>
    );
  }

  if (state?.status === "error" && hasApiKey) {
    return (
      <div className="bg-danger/10 border border-danger/50 p-8 rounded-md flex flex-col items-center gap-4 text-danger mt-8">
        <AlertCircle className="text-danger" size={64} />
        <h2 className="font-semibold text-2xl">{t.errorTitle}</h2>
        <p role="alert" className="text-muted">{state.message}</p>
        <button
          onClick={() => performAudit(boeId)}
          className="bg-surface hover:bg-line px-10 py-3 rounded-md font-semibold"
        >
          {t.retryBtn}
        </button>
        <button onClick={openCredentials} className="text-sm text-ink underline">
          {t.configureAuditKey}
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="audit-unavailable" className="rounded-md border border-line bg-paper p-6 sm:p-8">
      <p className="mb-2 text-sm font-mono text-muted">{boeId}</p>
      <h2 id="audit-unavailable" className="text-2xl font-semibold text-ink">{t.auditUnavailable}</h2>
      <p className="mt-2 text-muted">{t.auditUnavailableHelp}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={openCredentials} className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-3 font-semibold text-on-accent hover:bg-accent-strong">
          <KeyRound size={16} /> {t.configureAuditKey}
        </button>
        <a
          href={`https://www.boe.es/buscar/doc.php?id=${encodeURIComponent(boeId)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-3 font-semibold text-ink hover:bg-surface"
        >
          <ExternalLink size={16} /> {t.viewOriginal}
        </a>
      </div>
    </section>
  );
};

export default AuditTrigger;
