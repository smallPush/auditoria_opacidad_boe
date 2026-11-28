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
          className="inline-flex items-center gap-2 bg-slate-900 border border-slate-800 px-6 py-3 rounded-xl text-slate-300 hover:bg-slate-800 transition-all"
        >
          <ArrowLeft size={18} /> {t.backToHome}
        </Link>
        <h1 className="text-2xl font-black leading-tight text-white sm:text-3xl">{title}</h1>
        {published && <AuditCorrections key={boeId} report={published} lang={lang} />}
        {!published && (
          <p role="status" className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-4 text-amber-200">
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
        <div aria-hidden="true" className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">{!lookup || waitsForCatalog ? t.loadingPage : t.decodingOpacity}</h2>
          {lookup && !waitsForCatalog && <p className="text-slate-400 max-w-md mx-auto">{t.processingGemini}</p>}
        </div>
      </div>
    );
  }

  if (reportLoadFailed) {
    return (
      <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/50 p-6">
        <p role="alert">{t.auditReportLoadFailed}</p>
        <button type="button" className="rounded-lg bg-slate-800 px-4 py-2 font-bold" onClick={() => { setLookupResult(undefined); setAttempt(value => value + 1); }}>
          {t.retryBtn}
        </button>
      </section>
    );
  }

  if (state?.status === "error" && hasApiKey) {
    return (
      <div className="bg-red-950/20 border border-red-900/50 p-8 rounded-3xl flex flex-col items-center gap-4 text-red-200 mt-8">
        <AlertCircle className="text-red-500" size={64} />
        <h2 className="font-bold text-2xl">{t.errorTitle}</h2>
        <p role="alert" className="text-slate-400">{state.message}</p>
        <button
          onClick={() => performAudit(boeId)}
          className="bg-slate-800 hover:bg-slate-700 px-10 py-3 rounded-xl font-bold"
        >
          {t.retryBtn}
        </button>
        <button onClick={openCredentials} className="text-sm text-slate-300 underline">
          {t.configureAuditKey}
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="audit-unavailable" className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 sm:p-8">
      <p className="mb-2 text-sm font-mono text-slate-400">{boeId}</p>
      <h2 id="audit-unavailable" className="text-2xl font-bold text-white">{t.auditUnavailable}</h2>
      <p className="mt-2 text-slate-400">{t.auditUnavailableHelp}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={openCredentials} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-500">
          <KeyRound size={16} /> {t.configureAuditKey}
        </button>
        <a
          href={`https://www.boe.es/buscar/doc.php?id=${encodeURIComponent(boeId)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 font-bold text-slate-200 hover:bg-slate-800"
        >
          <ExternalLink size={16} /> {t.viewOriginal}
        </a>
      </div>
    </section>
  );
};

export default AuditTrigger;
