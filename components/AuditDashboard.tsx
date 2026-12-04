import React, { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  TooltipProps,
} from "recharts";
import { BOEAuditResponse, AuditHistoryItem, AuditListing } from "../types";
import {
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Download,
  Loader2,
  Copy,
  Check,
  FileJson,
  MapPin,
  Tag,
  Send,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
} from "lucide-react";
import { translations, Language } from "../translations";
import { postTweet } from "../services/twitterService";
import { toAuditDocument } from "../services/auditCatalog.js";
import { auditPath, copyText, shortenText, SITE_URL } from "../services/sharing";
import pilotEvidence from "../data/audit-evidence.json";
import SharePanel from "./SharePanel";

const auditEvidence: Partial<Record<string, {
  timestamp: number;
  flag: string;
  location: string;
  quote: string;
}>> = pilotEvidence;

interface Props {
  data: BOEAuditResponse;
  boeId: string;
  title: string;
  lang: Language;
  timestamp?: number;
  isLoggedIn?: boolean;
  isPublished?: boolean;
  onSave?: (item: AuditHistoryItem) => Promise<void>;
  history?: AuditListing[];
  onSelectAudit?: (boeId: string) => void;
}

const CustomTooltip = ({
  active,
  payload,
  lang,
}: TooltipProps<number, string> & { lang: Language }) => {
  if (active && payload && payload.length) {
    const t = translations[lang];
    const data =
      payload && Array.isArray(payload) && payload.length > 0
        ? payload[0]
        : null;
    if (!data) return null;
    const isTransparency = data.name === t.transparencyLevel;

    return (
      <div className="bg-canvas border border-line p-3 rounded-md max-w-[200px]">
        <p className="text-sm font-semibold mb-1" style={{ color: data.fill }}>
          {data.name}: {data.value}%
        </p>
        <p className="text-xs text-muted leading-tight">
          {isTransparency ? t.transparencyTooltip : t.opacityTooltip}
        </p>
      </div>
    );
  }
  return null;
};

const AuditDashboard: React.FC<Props> = ({
  data,
  boeId,
  title,
  lang,
  timestamp,
  isLoggedIn,
  isPublished = true,
  onSave,
  history,
  onSelectAudit,
}) => {
  const t = translations[lang];
  const [copiedJson, setCopiedJson] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<string | null>(() => {
    try {
      return typeof window !== "undefined" && window.localStorage
        ? window.localStorage.getItem(`boe_vote_${boeId}`)
        : null;
    } catch {
      return null;
    }
  });
  const [isPostingTweet, setIsPostingTweet] = useState(false);
  const [tweetSent, setTweetSent] = useState(data.tweet_sent || false);

  useEffect(() => {
    setTweetSent(data.tweet_sent || false);
  }, [data.tweet_sent]);

  useEffect(() => {
    try {
      const savedVote =
        typeof window !== "undefined" && window.localStorage
          ? window.localStorage.getItem(`boe_vote_${boeId}`)
          : null;
      setFeedbackGiven(savedVote);
    } catch {
      setFeedbackGiven(null);
    }
  }, [boeId]);

  const relatedAudits = React.useMemo(() => {
    if (!history || history.length === 0) return [];
    const valid = history.filter(
      (h) =>
        h &&
        h.boeId !== boeId &&
        h.audit &&
        typeof h.audit.nivel_transparencia === "number"
    );
    return [...valid]
      .sort((a, b) => {
        const aMatch =
          (data.comunidad_autonoma &&
            a.audit.comunidad_autonoma === data.comunidad_autonoma) ||
          (data.tipologia && a.audit.tipologia === data.tipologia);
        const bMatch =
          (data.comunidad_autonoma &&
            b.audit.comunidad_autonoma === data.comunidad_autonoma) ||
          (data.tipologia && b.audit.tipologia === data.tipologia);
        if (aMatch && !bMatch) return -1;
        if (!aMatch && bMatch) return 1;
        return (
          (a.audit.nivel_transparencia ?? 100) -
          (b.audit.nivel_transparencia ?? 100)
        );
      })
      .slice(0, 3);
  }, [history, boeId, data.comunidad_autonoma, data.tipologia]);

  const chartData = [
    { name: t.transparencyLevel, value: data.nivel_transparencia },
    { name: t.opacityLevel, value: 100 - data.nivel_transparencia },
  ];

  const COLORS = ["#23664B", "#AB303C"];
  const boeUrl = `https://www.boe.es/buscar/doc.php?id=${encodeURIComponent(boeId)}`;
  const radarUrl = `${SITE_URL}${auditPath(boeId)}`;
  const pilotEntry = isPublished ? auditEvidence[boeId] : undefined;
  const citation = pilotEntry && pilotEntry.timestamp === timestamp && data.banderas_rojas.includes(pilotEntry.flag)
    ? pilotEntry
    : undefined;

  const handleFeedback = (type: string) => {
    setFeedbackGiven(type);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(`boe_vote_${boeId}`, type);
      }
    } catch {
      // ignore
    }
  };

  const handlePostTweet = async () => {
    if (!isPublished || tweetSent || !onSave) return;
    setIsPostingTweet(true);
    try {
      await postTweet(data, radarUrl);
      setTweetSent(true);
      try {
        await onSave({ boeId, title, timestamp: timestamp ?? Date.now(), audit: { ...data, tweet_sent: true } });
      } catch (error) {
        console.error("Failed to save tweet status:", error);
        alert(t.tweetFileSaveFailed);
      }
    } catch (err: unknown) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      alert("Error posting tweet: " + errorMessage);
    } finally {
      setIsPostingTweet(false);
    }
  };

  const handleCopyJson = async () => {
    if (!await copyText(JSON.stringify(data, null, 2))) return;
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleDownloadJson = () => {
    const reportTimestamp = timestamp ?? Date.now();
    const jsonString = JSON.stringify(
      toAuditDocument({ boeId, title, timestamp: reportTimestamp, audit: { ...data, tweet_sent: tweetSent } }),
      null,
      2,
    );
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Audit_${boeId}_${reportTimestamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {isPublished && (
        <SharePanel
          label={t.shareAudit}
          title={`${boeId} · ${title}`}
          text={`${boeId} · ${t.shareAuditScore(data.nivel_transparencia)}\n${shortenText(title, 160)}\n\n${shortenText(data.resumen_ciudadano, 260)}`}
          url={radarUrl}
          lang={lang}
          xText={data.resumen_tweet}
        />
      )}
      {isPublished && isLoggedIn && onSave && (
        <div className="flex justify-end">
          <button
            onClick={handlePostTweet}
            disabled={tweetSent || isPostingTweet}
            className={`px-4 py-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 transition-all ${tweetSent ? "bg-success/15 text-success cursor-not-allowed border border-success/50" : "bg-accent hover:bg-accent-strong text-on-accent  "}`}
          >
            {isPostingTweet ? (
              <Loader2 size={14} className="animate-spin" />
            ) : tweetSent ? (
              <Check size={14} />
            ) : (
              <Send size={14} />
            )}
            {tweetSent ? t.tweetSent : t.postTweet}
          </button>
        </div>
      )}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 bg-paper border border-line rounded-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <CheckCircle className="text-success" />
              {t.transparencyLevel}
            </h3>
            <span
              className={`text-4xl font-semibold ${data.nivel_transparencia <= 33 ? "text-danger" : data.nivel_transparencia < 70 ? "text-warning" : "text-success"}`}
            >
              {data.nivel_transparencia}%
            </span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={(props) => <CustomTooltip {...props} lang={lang} />}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-muted text-sm mt-4 italic">
            {t.transparencyDesc}
          </p>
        </div>

        <div className="flex-[1.5] bg-paper border border-line rounded-md p-6 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Info className="text-accent" />
              {t.citizenSummary}
            </h3>
            <div className="flex gap-2">
              <a
                href={boeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-surface hover:bg-line px-4 py-2 rounded-lg text-sm font-semibold transition-all border border-line hover:border-accent/50"
              >
                <ExternalLink size={14} />
                {t.viewOfficial}
              </a>
            </div>
          </div>
          <div className="text-ink leading-relaxed text-lg flex-1">
            {data.resumen_ciudadano}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="bg-surface px-3 py-1 rounded-full text-xs text-muted font-mono">
              ID: {boeId}
            </span>
            <span className="bg-success/15 text-success px-3 py-1 rounded-full text-xs border border-success/50">
              Gemini 3 Flash
            </span>
            {data.comunidad_autonoma && (
              <span className="bg-accent/15 text-accent px-3 py-1 rounded-full text-xs border border-accent/50 flex items-center gap-1">
                <MapPin size={10} />
                {data.comunidad_autonoma}
              </span>
            )}
            {data.tipologia && (
              <span className="bg-accent/15 text-accent px-3 py-1 rounded-full text-xs border border-accent/50 flex items-center gap-1">
                <Tag size={10} />
                {data.tipologia}
              </span>
            )}
            {(() => {
              const val = data.nivel_transparencia;
              let label = t.transparencyAcceptable;
              let style =
                "bg-success/15 text-success border-success/50";

              if (val <= 33) {
                label = t.transparencyVeryBad;
                style = "bg-danger/15 text-danger border-danger/50";
              } else if (val < 70) {
                label = t.transparencyBad;
                style = "bg-warning/15 text-warning border-warning/50";
              }

              return (
                <span
                  className={`${style} px-3 py-1 rounded-full text-xs border flex items-center gap-1`}
                >
                  {label}
                </span>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-paper border border-line rounded-md p-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 mb-4 text-danger">
            <AlertTriangle />
            {t.redFlags}
          </h3>
          {citation && <p className="mb-4 text-sm text-ink">{t.auditEvidenceIntro}</p>}
          <ul className="space-y-3">
            {data.banderas_rojas.map((flag, idx) => (
              <li
                key={idx}
                className="flex gap-3 items-start bg-danger/10 border border-danger/30 p-3 rounded-lg"
              >
                <span className="text-danger mt-1" aria-hidden="true">•</span>
                <div className="min-w-0 text-sm">
                  <p className="text-ink">{flag}</p>
                  {citation?.flag === flag && (
                    <figure className="mt-3 border-l-2 border-line pl-3">
                      <blockquote cite={boeUrl} lang="es" className="leading-relaxed text-ink">
                        «{citation.quote}»
                      </blockquote>
                      <figcaption className="mt-2">
                        <a href={boeUrl} target="_blank" rel="noopener noreferrer" className="rounded text-accent underline underline-offset-2 hover:text-accent focus-visible:outline focus-visible:outline-2">
                          {t.auditSourceQuote} · <span lang="es">{citation.location}</span>
                        </a>
                      </figcaption>
                    </figure>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-paper border border-line rounded-md p-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 mb-6">
            <TrendingUp className="text-accent" />
            {t.impactBalance}
          </h3>
          <div className="space-y-6">
            <div>
              <h4 className="text-success font-semibold mb-2 flex items-center gap-2 text-sm">
                <CheckCircle size={14} /> {t.winners}
              </h4>
              <div className="flex flex-wrap gap-2">
                {data.vencedores_vencidos.ganadores.map((g, idx) => (
                  <span
                    key={idx}
                    className="bg-success/15 text-success px-3 py-1 rounded-lg border border-success/50 text-xs"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-danger font-semibold mb-2 flex items-center gap-2 text-sm">
                <XCircle size={14} /> {t.losers}
              </h4>
              <div className="flex flex-wrap gap-2">
                {data.vencedores_vencidos.perdedores.map((p, idx) => (
                  <span
                    key={idx}
                    className="bg-danger/15 text-danger px-3 py-1 rounded-lg border border-danger/50 text-xs"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div
          className={`${isLoggedIn || !isPublished ? "lg:col-span-2" : "lg:col-span-3"} bg-paper border border-line rounded-md p-8 `}
        >
          <h3 className="text-2xl font-semibold mb-6 border-b border-line pb-4 flex items-center gap-3">
            <TrendingDown className="text-warning" />
            {t.criticalAnalysis}
          </h3>
          <p className="text-ink leading-relaxed whitespace-pre-wrap first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1">
            {data.analisis_critico}
          </p>
        </div>

        {(isLoggedIn || !isPublished) && (
          <div className="bg-paper border border-line rounded-md p-6 flex flex-col">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-success">
              <FileJson size={20} />
              {t.jsonExportTitle}
            </h3>
            <div className="bg-canvas rounded-md border border-line p-4 font-mono text-xs overflow-auto max-h-[300px] custom-scrollbar text-success mb-4 flex-1">
              <pre>{JSON.stringify(data, null, 2)}</pre>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopyJson}
                className="flex-1 flex items-center justify-center gap-2 bg-surface hover:bg-line text-ink py-3 rounded-md font-semibold text-xs transition-all"
              >
                {copiedJson ? (
                  <Check size={14} className="text-success" />
                ) : (
                  <Copy size={14} />
                )}
                {t.copyJson}
              </button>
              <button
                onClick={handleDownloadJson}
                className="flex-1 flex items-center justify-center gap-2 bg-success hover:bg-success-strong text-on-accent py-3 rounded-md font-semibold text-xs transition-all"
              >
                <Download size={14} />
                {t.downloadJson}
              </button>
            </div>
          </div>
        )}
      </div>

      <div>
        {/* Citizen Feedback Widget */}
        <div className="bg-paper border border-line rounded-md p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-base font-semibold text-ink mb-1.5 flex items-center gap-2">
              <MessageSquare size={18} className="text-accent" />
              {t.citizenFeedback}
            </h4>
            <p className="text-xs text-muted mb-4">
              {t.citizenFeedbackPrompt}
            </p>
          </div>
          {feedbackGiven ? (
            <div className="bg-success/15 border border-success/40 rounded-md p-4 text-success text-xs flex items-center gap-2">
              <CheckCircle size={16} className="text-success flex-shrink-0" />
              <span>{t.feedbackThanks}</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleFeedback("clear")}
                className="py-3 px-2 rounded-md font-semibold text-xs bg-success/15 hover:bg-success/15 text-success border border-success/40 transition-all flex flex-col items-center gap-1 text-center"
              >
                <ThumbsUp size={16} />
                <span>{t.feedbackClear}</span>
              </button>
              <button
                onClick={() => handleFeedback("confusing")}
                className="py-3 px-2 rounded-md font-semibold text-xs bg-warning/15 hover:bg-warning/15 text-warning border border-warning/40 transition-all flex flex-col items-center gap-1 text-center"
              >
                <AlertTriangle size={16} />
                <span>{t.feedbackConfusing}</span>
              </button>
              <button
                onClick={() => handleFeedback("alarming")}
                className="py-3 px-2 rounded-md font-semibold text-xs bg-danger/15 hover:bg-danger/15 text-danger border border-danger/40 transition-all flex flex-col items-center gap-1 text-center"
              >
                <ThumbsDown size={16} />
                <span>{t.feedbackAlarming}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Related / Recommended Critical Audits */}
      {relatedAudits.length > 0 && (
        <section className="bg-paper border border-line rounded-md p-6 md:p-8 space-y-4">
          <div>
            <h3 className="text-xl font-semibold text-ink flex items-center gap-2">
              <AlertTriangle size={20} className="text-warning" />
              {t.relatedAudits}
            </h3>
            <p className="text-muted text-xs">
              {t.relatedAuditsDesc}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedAudits.map((item) => (
              <a
                key={item.boeId}
                href={`/audit/${item.boeId}`}
                onClick={(e) => {
                  if (onSelectAudit) {
                    e.preventDefault();
                    onSelectAudit(item.boeId);
                  }
                }}
                className="bg-paper hover:bg-surface border border-line hover:border-line p-4 rounded-md text-left transition-all flex flex-col justify-between group block"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs text-muted">
                      {item.boeId}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                        item.audit.nivel_transparencia <= 33
                          ? "bg-danger/15 text-danger border border-danger/40"
                          : item.audit.nivel_transparencia < 70
                          ? "bg-warning/15 text-warning border border-warning/40"
                          : "bg-success/15 text-success border border-success/40"
                      }`}
                    >
                      {item.audit.nivel_transparencia}%
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-ink line-clamp-2 group-hover:text-ink mb-2">
                    {item.title}
                  </h4>
                </div>
                <span className="text-xs font-semibold text-accent flex items-center gap-1 mt-3">
                  {t.viewAudit}
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default AuditDashboard;
