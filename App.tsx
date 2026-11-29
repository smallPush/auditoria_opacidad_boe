import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Link,
} from "react-router-dom";
import {
  Search,
  Loader2,
  Lock,
  Radio,
  History,
  BookmarkCheck,
  Database,
  Zap,
  ArrowLeft,
  ShieldCheck,
  KeyRound,
  ExternalLink,
  AlertTriangle,
  Rss,
} from "lucide-react";
import { STORAGE_KEYS } from "./constants";
import {
  AnalysisState,
  AuditHistoryItem,
  AuditListing,
  ImportDataPayload,
} from "./types";
import { translations, Language } from "./translations";
import { canSaveAuditFiles, getAuditHistory, getFeaturedAudits, saveAuditFiles } from "./services/auditReportService";
import { cacheBoeEdition, fetchLatestBOEEdition, readCachedBoeEdition, type BoeEdition } from "./services/boeService";
import { readBoePublication } from "./services/boePublication.js";
import { toAuditListing } from "./services/auditCatalog.js";
import { normalizeSearch, resolveAuditSearch } from "./services/auditSearch";
import { AUDIT_TOPICS, topicPagePath } from "./services/auditTopics";

import Navbar from "./components/Navbar";
import GoogleAnalytics from "./components/GoogleAnalytics";
import SEO from "./components/SEO";
import Pagination from "./components/Pagination";
import CookieConsent from "./components/CookieConsent";
import PrivacyPolicy from "./components/PrivacyPolicy";
import SharePanel from "./components/SharePanel";
import { FEED_PATH, SITE_URL } from "./services/sharing";

const HistoryDashboard = lazy(() => import("./components/HistoryDashboard"));
const AuditTrigger = lazy(() => import("./components/AuditTrigger"));
const Tags3DCloud = lazy(() => import("./components/Tags3DCloud"));
const RelatedTags3D = lazy(() => import("./components/RelatedTags3D"));
const AuditTopicPage = lazy(() => import("./components/AuditTopicPage"));

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PREF_LANG);
    return (saved as Language) || "es";
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.AGENT_SESSION) === "active";
  });
  const [userApiKey, setUserApiKey] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.USER_API_KEY) || "";
  });
  const [githubToken, setGithubToken] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.GITHUB_TOKEN) || "";
  });
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [tempApiKey, setTempApiKey] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [searchId, setSearchId] = useState("");
  const [officialSearchUrl, setOfficialSearchUrl] = useState("");
  const [history, setHistory] = useState<AuditListing[]>([]);
  const [historyStatus, setHistoryStatus] = useState<"loading" | "ready" | "error">("loading");
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [auditDataVersion, setAuditDataVersion] = useState(0);
  const [radar, setRadar] = useState<{ edition: BoeEdition | null; status: "loading" | "ready" | "stale" }>(
    () => ({ edition: readCachedBoeEdition(), status: "loading" }),
  );
  const radarRequest = useRef(false);
  const isFetchingLatest = radar.status === "loading";
  const [radarPage, setRadarPage] = useState(1);
  const [radarSearchQuery, setRadarSearchQuery] = useState("");
  const radarItemsPerPage = 5;
  const navigate = useNavigate();
  const location = useLocation();

  const [auditStates, setAuditStates] = useState<Partial<Record<string, AnalysisState>>>({});
  const pendingAudits = useRef(new Map<string, symbol>());

  const t = translations[lang];
  const requiredPasswordHash = import.meta.env.VITE_AGENT_PASSWORD_HASH;
  const historyNotice = (
    <div role="status" className="flex flex-wrap items-center gap-3 p-4 text-sm text-ink">
      {historyStatus === "error" ? t.auditCatalogLoadFailed : t.loadingAuditHistory}
      {historyStatus === "error" && (
        <button type="button" className="text-accent underline" onClick={() => setHistoryAttempt(attempt => attempt + 1)}>
          {t.retryBtn}
        </button>
      )}
    </div>
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PREF_LANG, lang);
  }, [lang]);

  useEffect(() => {
    const controller = new AbortController();
    setHistoryStatus("loading");
    getAuditHistory(controller.signal).then(records => {
      if (controller.signal.aborted) return;
      setHistory(records);
      setHistoryStatus("ready");
    }).catch(error => {
      if (controller.signal.aborted) return;
      console.error("Failed to load history:", error);
      setHistoryStatus("error");
    });
    return () => controller.abort();
  }, [historyAttempt]);

  const radarTerm = normalizeSearch(radarSearchQuery.trim());
  const filteredArticles = (radar.edition?.articles ?? []).filter(article =>
    normalizeSearch(article.titulo).includes(radarTerm) || normalizeSearch(article.id).includes(radarTerm),
  );

  const fetchLatestBOE = useCallback(async () => {
    if (radarRequest.current) return;
    radarRequest.current = true;
    setRadar(current => ({ ...current, status: "loading" }));
    try {
      const edition = await fetchLatestBOEEdition();
      setRadar(current => edition && (!current.edition || edition.publicationDate >= current.edition.publicationDate)
        ? { edition, status: "ready" }
        : { ...current, status: "stale" });
    } catch {
      setRadar(current => ({ ...current, status: "stale" }));
    } finally {
      radarRequest.current = false;
    }
  }, []);

  useEffect(() => {
    if (location.pathname === "/") void fetchLatestBOE();
  }, [location.pathname, fetchLatestBOE]);

  useEffect(() => {
    if (radar.edition) cacheBoeEdition(radar.edition);
    setRadarPage(1);
  }, [radar.edition]);

  const toggleLang = () => setLang((l) => (l === "es" ? "en" : "es"));

  const handleLogin = async () => {
    if (requiredPasswordHash) {
      // Hashing for secure comparison
      const encoder = new TextEncoder();
      const data = encoder.encode(password);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      if (hashHex === requiredPasswordHash) {
        setIsLoggedIn(true);
        localStorage.setItem(STORAGE_KEYS.AGENT_SESSION, "active");
        setLoginError(false);
        setShowLogin(false);
      } else {
        setLoginError(true);
        setTimeout(() => setLoginError(false), 3000);
      }
    } else {
      // If no password is configured in the environment, allow free access by default
      setIsLoggedIn(true);
      localStorage.setItem(STORAGE_KEYS.AGENT_SESSION, "active");
      setShowLogin(false);
    }
  };

  const handleApiKeySubmit = () => {
    if (tempApiKey.length >= 15) {
      setUserApiKey(tempApiKey);
      localStorage.setItem(STORAGE_KEYS.USER_API_KEY, tempApiKey);
      setShowLogin(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserApiKey("");
    setGithubToken("");
    localStorage.removeItem(STORAGE_KEYS.AGENT_SESSION);
    localStorage.removeItem(STORAGE_KEYS.USER_API_KEY);
    localStorage.removeItem(STORAGE_KEYS.GITHUB_TOKEN);
    pendingAudits.current.clear();
    setAuditStates({});
    resetState();
  };

  const handleAudit = (boeId: string) => {
    navigate(`/audit/${boeId}`);
  };

  const submitHomeSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = resolveAuditSearch(searchId);
    if (!result) return;
    if ('path' in result) navigate(result.path);
    else setOfficialSearchUrl(result.officialUrl);
  };

  const savePublishedFiles = useCallback(async (data: ImportDataPayload) => {
    const saved = await saveAuditFiles(data);
    setHistory(previous => {
      const byId = new Map(previous.map(item => [item.boeId, item]));
      for (const item of saved) {
        const current = byId.get(item.boeId);
        if (!current || item.timestamp >= current.timestamp) byId.set(item.boeId, toAuditListing({ ...current, ...item }));
      }
      return [...byId.values()].sort((a, b) => b.timestamp - a.timestamp || a.boeId.localeCompare(b.boeId));
    });
    setAuditDataVersion(version => version + 1);
  }, []);

  const performAudit = useCallback(async (boeId: string) => {
    if (!userApiKey || pendingAudits.current.has(boeId)) return;

    const request = Symbol();
    pendingAudits.current.set(boeId, request);
    const update = (state: AnalysisState) => {
      if (pendingAudits.current.get(boeId) === request) {
        setAuditStates(previous => ({ ...previous, [boeId]: state }));
      }
    };

    update({ status: "loading" });
    try {
      const response = await fetch(
        `https://www.boe.es/diario_boe/xml.php?id=${encodeURIComponent(boeId)}`,
      );
      if (!response.ok) throw new Error(t.boeDocumentLoadError);
      const xmlText = await response.text();
      const xml = new DOMParser().parseFromString(xmlText, "text/xml");
      const title = xml.querySelector("titulo")?.textContent?.trim();
      if (!title || xml.querySelector("parsererror")) throw new Error(t.boeDocumentLoadError);

      const { analyzeBOE } = await import("./services/geminiService");
      const audit = await analyzeBOE(xmlText, lang, userApiKey);
      const item = { boeId, title, audit, timestamp: Date.now(), ...readBoePublication(xmlText) };
      let saveFailed = false;
      if (canSaveAuditFiles) {
        try {
          await savePublishedFiles(item);
        } catch (error) {
          console.error("Failed to save audit file:", error);
          saveFailed = true;
        }
      }
      update({ status: "ready", item, saveFailed });
    } catch (error) {
      update({
        status: "error",
        message: error instanceof Error ? error.message : t.errorTitle,
      });
    } finally {
      if (pendingAudits.current.get(boeId) === request) pendingAudits.current.delete(boeId);
    }
  }, [lang, savePublishedFiles, t, userApiKey]);

  const handleImportData = async (data: ImportDataPayload) => {
    try {
      await savePublishedFiles(data);
      alert(t.importSuccess);
    } catch (error) {
      console.error("Import failed:", error);
      alert(t.importError);
    }
  };

  const resetState = () => {
    setSearchId("");
    setOfficialSearchUrl("");
  };

  const getCurrentView = () => {
    if (location.pathname === "/") return "home";
    if (location.pathname === "/history") return "history";
    if (location.pathname === "/tags") return "tags";
    if (location.pathname === "/related-tags") return "related-tags";
    if (location.pathname.startsWith("/audit/") || location.pathname.startsWith("/a/")) return "audit";
    return "home";
  };

  const auditedIdsSet = useMemo(
    () => new Set(history.map((h) => h.boeId)),
    [history],
  );
  const isAlreadyAudited = (id: string) => auditedIdsSet.has(id);

  const opacityCounts = useMemo(() => {
    return history.reduce(
      (acc, h) => {
        const t = h.audit.nivel_transparencia;
        if (t <= 33) acc.critical++;
        else if (t <= 66) acc.warning++;
        else acc.transparent++;
        return acc;
      },
      { critical: 0, warning: 0, transparent: 0 },
    );
  }, [history]);

  const featuredAudits = useMemo(() => getFeaturedAudits(history), [history]);

  const renderLoginOverlay = () => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-ink/40 animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-paper border border-line p-8 md:p-12 rounded-md text-center space-y-8 relative animate-in zoom-in duration-300">
        <button
          onClick={() => setShowLogin(false)}
          aria-label={t.closeCredentialForm}
          className="absolute top-6 right-6 text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={24} />
        </button>

        <div className="inline-flex items-center justify-center w-20 h-20 bg-accent/10 rounded-md border border-accent/20 text-accent mb-2">
          <Lock size={40} />
        </div>

        <div className="space-y-3">
          <h2 className="text-3xl font-semibold text-ink">{t.loginTitle}</h2>
          <p className="text-muted text-sm">{t.loginSubtitle}</p>
        </div>

        <div className="space-y-4">
          {requiredPasswordHash && (
            <div className="space-y-4">
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                  <KeyRound size={18} />
                </div>
                <input
                  type="password"
                  placeholder={t.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  className={`w-full bg-canvas border ${loginError ? "border-danger animate-shake" : "border-line group-hover:border-line focus:border-accent"} rounded-md py-4 pl-12 pr-4 outline-none text-ink transition-all font-mono`}
                  autoFocus
                />
                {loginError && (
                  <p className="text-xs text-danger mt-2 text-left font-medium">
                    {t.invalidPassword}
                  </p>
                )}
              </div>
              <button
                onClick={handleLogin}
                className="w-full bg-accent hover:bg-accent-strong text-on-accent py-4 rounded-md font-semibold text-lg transition-all flex items-center justify-center gap-2 group"
              >
                <ShieldCheck
                  size={20}
                  className="transition-transform"
                />
                {t.loginBtn}
              </button>
            </div>
          )}

          <div className="relative py-4 flex items-center gap-4">
            <div className="flex-1 h-px bg-surface"></div>
            <span className="text-muted text-xs font-semibold uppercase tracking-widest">
              {t.orEnterApiKey}
            </span>
            <div className="flex-1 h-px bg-surface"></div>
          </div>

          <div className="space-y-4">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-success transition-colors">
                <Database size={18} />
              </div>
              <input
                type="text"
                placeholder={t.apiKeyPlaceholder}
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleApiKeySubmit()}
                className="w-full bg-canvas border border-line group-hover:border-line focus:border-success rounded-md py-4 pl-12 pr-4 outline-none text-ink transition-all font-mono text-sm"
              />
            </div>

            {isLoggedIn && (
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors">
                  <ExternalLink size={18} />
                </div>
                <input
                  type="password"
                  placeholder={t.githubTokenPlaceholder}
                  value={githubToken}
                  onChange={(e) => {
                    setGithubToken(e.target.value);
                    localStorage.setItem(
                      STORAGE_KEYS.GITHUB_TOKEN,
                      e.target.value,
                    );
                  }}
                  className="w-full bg-canvas border border-line group-hover:border-line focus:border-accent rounded-md py-4 pl-12 pr-4 outline-none text-ink transition-all font-mono text-sm"
                />
              </div>
            )}
            <p className="text-xs text-muted text-left px-2">
              {t.apiKeyNote}
            </p>
            <button
              onClick={handleApiKeySubmit}
              disabled={tempApiKey.length < 15}
              className="w-full bg-success/10 hover:bg-success-strong text-success hover:text-on-accent border border-success/20 py-4 rounded-md font-semibold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
            >
              <Zap
                size={18}
                className="transition-transform"
              />
              {t.useApiKeyBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink selection:bg-accent/30">
      <GoogleAnalytics />
      <Navbar
        currentView={getCurrentView()}
        resetState={resetState}
        lang={lang}
        toggleLang={toggleLang}
        isLoggedIn={isLoggedIn}
        userApiKey={userApiKey}
        handleLogout={handleLogout}
        setShowLogin={setShowLogin}
        t={t}
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-16 md:pt-12 md:pb-24 mt-20">
        {location.pathname === "/" && (
          <header className="mx-auto mb-10 max-w-4xl border-b border-ink pb-8 sm:pb-10">
            <p className="section-label mb-5 text-accent">{t.badge}</p>
            <h1 className="editorial-heading text-5xl sm:text-6xl md:text-7xl mb-5">
              {t.title}
            </h1>
            <p className="text-muted text-base md:text-lg max-w-2xl leading-relaxed">
              {t.subtitle}
            </p>
            <div className="mt-6 max-w-sm">
              <SharePanel label={t.shareSite} title="Radar BOE" text={t.shareSiteText} url={`${SITE_URL}/`} lang={lang} />
            </div>
          </header>
        )}

        <Suspense fallback={<p role="status" className="p-4 text-ink">{t.loadingPage}</p>}>
        <Routes>
          <Route
            path="/"
            element={
              <div className="space-y-12 animate-in fade-in duration-500">
                 <SEO
                   title={t.title + " - " + t.subtitle}
                   description="Plataforma de auditoría ciudadana del BOE utilizando inteligencia artificial para detectar opacidad y red flags."
                   canonicalPath="/"
                  keywords={[
                    "BOE",
                    "Auditoría",
                    "Transparencia",
                    "IA",
                    "Civic Tech",
                    "España",
                    "Leyes",
                  ]}
                />

                {/* SECTION 1: SEARCH / HERO (Full Width) */}
                <section className="w-full max-w-4xl mx-auto">
                  <div className="bg-paper border border-line p-5 sm:p-7 rounded-md flex flex-col gap-5">
                    <div className="space-y-2">
                      <h2 className="editorial-heading text-2xl sm:text-3xl">
                        {t.smartSearchTitle}
                      </h2>
                      <p className="text-muted text-sm leading-relaxed">
                        {t.smartSearchSubtitle}
                      </p>
                    </div>
                    <form className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3" onSubmit={submitHomeSearch}>
                      <input
                        type="search"
                        placeholder={t.searchPlaceholder}
                        aria-label={t.searchPlaceholder}
                        className="min-w-0 w-full bg-paper border border-line rounded-sm py-3.5 px-4 text-ink text-base focus:border-accent transition-colors placeholder:text-muted"
                        value={searchId}
                        onChange={(e) => { setSearchId(e.target.value); setOfficialSearchUrl(""); }}
                      />
                      <button
                        type="submit"
                        disabled={!searchId.trim()}
                        className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-strong disabled:bg-surface disabled:text-muted text-on-accent py-3.5 px-7 rounded-sm font-semibold text-base transition-colors"
                      >
                        <Search size={18} aria-hidden="true" />
                        {t.homeSearchButton}
                      </button>
                      {officialSearchUrl && (
                        <p role="status" className="sm:col-span-2 text-sm text-ink">
                          {t.officialSearchHint}{" "}
                          <a href={officialSearchUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                            {t.viewOfficial}
                          </a>
                        </p>
                      )}

                      {/* Quick filter pills */}
                      <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-2">
                        <span className="text-xs font-semibold text-muted uppercase tracking-wider">
                          {t.popularFilters}:
                        </span>
                        {[
                          {
                            label: lang === "es" ? "Menor transparencia" : "Lower transparency",
                            action: () => navigate("/history?min=0&max=33"),
                          },
                          { label: lang === "es" ? "Decretos" : "Decrees", q: "decreto" },
                        ].map((pill, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              if (pill.action) {
                                pill.action();
                              } else if (pill.q) {
                                navigate(
                                  `/history?q=${encodeURIComponent(pill.q)}`,
                                );
                              }
                            }}
                            className="text-sm text-accent hover:underline underline-offset-4 py-1 transition-colors"
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>
                    </form>
                  </div>
                </section>

                <nav aria-label={t.auditTopicsLabel} className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-5 gap-y-3 border-y border-line py-4">
                  <span className="flex items-center gap-2 px-2 text-sm font-semibold text-ink">
                    <Rss size={16} className="text-accent" aria-hidden="true" />{t.auditTopicsLabel}
                  </span>
                  {AUDIT_TOPICS.map(topic => (
                    <Link key={topic.slug} to={topicPagePath(topic.slug)} className="py-1 text-sm text-accent hover:underline underline-offset-4">
                      {topic[lang]}
                    </Link>
                  ))}
                </nav>

                {/* Featured published audits */}
                <section aria-labelledby="featured-audits" className="w-full max-w-4xl mx-auto">
                  <div className="border-t-2 border-ink pt-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                      <div>
                        <h2 id="featured-audits" className="text-xl font-semibold text-ink flex items-center gap-2">
                          <AlertTriangle className="text-danger" size={22} />
                          {t.featuredAlerts}
                        </h2>
                        <p className="text-xs text-muted mt-1">
                          {t.featuredAlertsDesc}
                        </p>
                      </div>
                      <Link
                        to="/history"
                        className="text-xs font-semibold text-danger hover:text-danger flex items-center gap-1 self-start sm:self-auto bg-danger/15 border border-danger/50 py-1.5 px-3 rounded-md transition-all"
                      >
                        {t.viewAuditHistory}
                      </Link>
                    </div>

                    {featuredAudits.length === 0 && (historyStatus === "ready"
                      ? <p role="status" className="text-sm text-muted">{t.noPublishedAudits}</p>
                      : historyNotice)}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {featuredAudits.map((item) => {
                        const excerpt = item.audit.banderas_rojas[0] || item.audit.resumen_ciudadano;
                        const formattedDate = item.timestamp
                          ? new Date(item.timestamp).toLocaleDateString(
                              lang === "es" ? "es-ES" : "en-US",
                            )
                          : "";
                        return (
                          <Link
                            key={item.boeId}
                            to={`/audit/${item.boeId}`}
                            className="bg-canvas hover:bg-paper border border-danger/20 hover:border-danger/40 p-4 rounded-md transition-all flex flex-col justify-between group block"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="font-mono text-xs text-muted">
                                  {item.boeId}
                                </span>
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-danger/15 text-danger border border-danger/50">
                                  {item.audit.nivel_transparencia}%{" "}
                                  {t.transparencyLevel}
                                </span>
                              </div>
                              <h4 className="text-sm font-semibold text-ink line-clamp-2 group-hover:text-ink leading-snug mb-2">
                                {item.title}
                              </h4>
                              <p className="text-xs text-muted line-clamp-2">
                                {excerpt}
                              </p>
                            </div>
                            <div className="pt-3 mt-3 border-t border-line flex items-center justify-between text-xs">
                              <span className="text-xs text-muted font-mono">
                                {formattedDate}
                              </span>
                              <span className="font-semibold text-accent transition-transform flex items-center gap-1">
                                {t.viewAudit}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* SECTION 2: EXPLORATION AND LATEST RADAR */}
                <div className="w-full max-w-4xl mx-auto space-y-8">
                  <section aria-labelledby="explore-opacity-title">
                    <div className="bg-paper border border-line p-4 sm:p-5 rounded-md">
                      <h2 id="explore-opacity-title" className="text-sm font-semibold text-muted uppercase tracking-widest mb-4">
                        {t.exploreByOpacity}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => navigate("/history?min=0&max=33")}
                          className="flex items-center justify-between gap-3 p-4 rounded-md bg-danger/10 border border-danger/20 hover:bg-danger/10 transition-all group text-left"
                        >
                          <span className="text-sm font-semibold text-danger">
                            {t.opacityCritical}
                            <span className="block mt-1 text-xs font-normal text-muted">0–33%</span>
                          </span>
                          <span className="text-xl font-semibold text-danger font-mono tabular-nums">
                            {opacityCounts.critical}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate("/history?min=34&max=66")}
                          className="flex items-center justify-between gap-3 p-4 rounded-md bg-warning/10 border border-warning/20 hover:bg-warning/10 transition-all group text-left"
                        >
                          <span className="text-sm font-semibold text-warning">
                            {t.opacityWarning}
                            <span className="block mt-1 text-xs font-normal text-muted">34–66%</span>
                          </span>
                          <span className="text-xl font-semibold text-warning font-mono tabular-nums">
                            {opacityCounts.warning}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate("/history?min=67&max=100")}
                          className="flex items-center justify-between gap-3 p-4 rounded-md bg-success/10 border border-success/20 hover:bg-success/10 transition-all group text-left"
                        >
                          <span className="text-sm font-semibold text-success">
                            {t.opacityTransparent}
                            <span className="block mt-1 text-xs font-normal text-muted">67–100%</span>
                          </span>
                          <span className="text-xl font-semibold text-success font-mono tabular-nums">
                            {opacityCounts.transparent}
                          </span>
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Latest radar follows the compact exploration controls. */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-line pb-4">
                      <div>
                        <h2 className="text-2xl font-semibold flex items-center gap-2 text-ink">
                            <Radio
                            className="text-accent"
                            size={24}
                          />
                          {t.latestRadarTitle}
                        </h2>
                        <p className="text-muted text-xs font-medium uppercase tracking-widest">
                          {t.latestRadarSubtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => fetchLatestBOE()}
                          disabled={isFetchingLatest}
                          className="p-2 rounded-lg bg-surface hover:bg-line text-ink transition-all flex items-center gap-2 text-xs font-semibold border border-line disabled:opacity-50"
                          title={t.refreshBtn}
                        >
                          <Radio
                            size={14}
                            className={isFetchingLatest ? "animate-pulse" : ""}
                          />
                          {t.refreshBtn}
                        </button>
                        {isFetchingLatest && (
                          <Loader2
                            className="animate-spin text-muted"
                            size={20}
                          />
                        )}
                      </div>
                    </div>

                    {radar.edition && (
                      <div className="space-y-1 text-xs text-ink">
                        <p>{t.radarEditionDate}{" "}<time dateTime={radar.edition.publicationDate}>
                          {new Date(radar.edition.publicationDate).toLocaleDateString(lang, { timeZone: "UTC", dateStyle: "long" })}
                        </time></p>
                        <p>{t.radarLastChecked}{" "}<time dateTime={new Date(radar.edition.fetchedAt).toISOString()}>
                          {new Date(radar.edition.fetchedAt).toLocaleString(lang, { dateStyle: "short", timeStyle: "short" })}
                        </time></p>
                        {radar.status === "stale" && <p role="status" className="pt-2 text-warning">{t.radarSavedEdition}</p>}
                      </div>
                    )}

                    {/* Search Input for Radar */}
                    {radar.edition && (
                    <div className="relative">
                      <Search
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                        size={18}
                      />
                      <input
                        type="text"
                        placeholder={t.radarSearchPlaceholder}
                        className="w-full bg-paper border border-line rounded-md py-3 pl-12 pr-4 text-sm text-ink focus:border-accent/50 outline-none transition-all placeholder:text-muted"
                        value={radarSearchQuery}
                        onChange={(e) => {
                          setRadarSearchQuery(e.target.value);
                          setRadarPage(1); // Reset to first page on search
                        }}
                      />
                    </div>
                    )}

                    <div className="space-y-3 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                      {isFetchingLatest && !radar.edition ? (
                        <div role="status" className="py-16 flex flex-col items-center justify-center gap-3 text-muted">
                          <Loader2 className="animate-spin text-accent" size={32} />
                          <span className="text-xs font-mono text-muted">
                            {t.loadingArticles}
                          </span>
                        </div>
                      ) : !radar.edition ? (
                        <p role="status" className="rounded-md border border-line p-4 text-sm text-ink">
                          {t.radarUnavailable}
                        </p>
                      ) : filteredArticles.length === 0 ? (
                        <div className="text-center py-12 text-muted italic">
                          {radarSearchQuery
                            ? `${t.noResultsFound} "${radarSearchQuery}"`
                            : t.noArticlesAvailable}
                        </div>
                      ) : (
                        filteredArticles
                          .slice(
                            (radarPage - 1) * radarItemsPerPage,
                            radarPage * radarItemsPerPage,
                          )
                          .map((art) => {
                            const audited = isAlreadyAudited(art.id);
                            return (
                              <div
                                key={art.id}
                                className={`bg-paper border p-4 rounded-md transition-all flex flex-col justify-between group relative overflow-hidden ${audited ? "border-success/20" : "border-line hover:border-accent/30"}`}
                              >
                                {audited && (
                                  <div className="absolute top-2 right-2 flex items-center gap-1 bg-success/15 text-success px-2 py-0.5 rounded text-xs font-semibold border border-success/30">
                                    <BookmarkCheck size={10} />
                                    {t.alreadyAudited}
                                  </div>
                                )}
                                <div>
                                  <span className="text-xs font-mono text-muted block mb-1">
                                    {art.departamento}
                                  </span>
                                  <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug group-hover:text-ink">
                                    {art.titulo}
                                  </h3>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                  <a
                                    href={`https://www.boe.es/buscar/doc.php?id=${art.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-muted font-mono hover:text-accent transition-colors flex items-center gap-1"
                                  >
                                    {art.id} <ExternalLink size={10} />
                                  </a>
                                  <Link
                                    to={`/audit/${art.id}`}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${audited ? "bg-success/10 text-success border border-success/20 hover:bg-success-strong hover:text-on-accent" : "bg-accent/10 text-accent border border-accent/20 hover:bg-accent-strong hover:text-on-accent"}`}
                                  >
                                    <Zap size={10} />
                                    {audited ? t.goToAudit : t.auditWithGemini}
                                  </Link>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                    {filteredArticles.length > 0 && (
                      <Pagination
                        currentPage={radarPage}
                        totalPages={Math.ceil(
                          filteredArticles.length / radarItemsPerPage,
                        )}
                        onPageChange={setRadarPage}
                        itemsPerPage={radarItemsPerPage}
                        totalItems={filteredArticles.length}
                        label={t.articlesLabel}
                      />
                    )}
                  </div>
                </div>

                {/* SECTION 3: CIVIC EDUCATION */}
                <section className="w-full max-w-4xl mx-auto pt-4" aria-labelledby="about-radar-boe">
                  <div className="bg-paper border border-line rounded-md p-6 md:p-10">
                    <p className="text-accent text-xs font-semibold uppercase tracking-[0.2em] mb-3">
                      {t.aboutBadge}
                    </p>
                    <h2 id="about-radar-boe" className="text-2xl md:text-3xl font-semibold text-ink mb-4">
                      {t.aboutTitle}
                    </h2>
                    <p className="text-muted leading-relaxed mb-8">
                      {t.aboutDesc}
                    </p>
                    <div className="grid gap-6 md:grid-cols-3 text-sm">
                      <div className="bg-canvas border border-line p-4 rounded-md">
                        <h3 className="font-semibold text-ink mb-2">{t.aboutTransparencyTitle}</h3>
                        <p className="text-muted text-xs leading-relaxed">{t.aboutTransparencyDesc}</p>
                      </div>
                      <div className="bg-canvas border border-line p-4 rounded-md">
                        <h3 className="font-semibold text-ink mb-2">{t.aboutImpactTitle}</h3>
                        <p className="text-muted text-xs leading-relaxed">{t.aboutImpactDesc}</p>
                      </div>
                      <div className="bg-canvas border border-line p-4 rounded-md">
                        <h3 className="font-semibold text-ink mb-2">{t.aboutSourceTitle}</h3>
                        <p className="text-muted text-xs leading-relaxed">{t.aboutSourceDesc}</p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* SECTION 4: FREQUENTLY ASKED QUESTIONS */}
                <section className="w-full max-w-4xl mx-auto" aria-labelledby="faq-title">
                  <h2 id="faq-title" className="text-2xl font-semibold text-ink mb-5">
                    {t.faqTitle}
                  </h2>
                  <div className="space-y-3">
                    <details className="group bg-paper border border-line rounded-md p-5 cursor-pointer">
                      <summary className="cursor-pointer font-semibold text-ink group-hover:text-accent transition-colors">
                        {t.faqQ1}
                      </summary>
                      <p className="text-muted mt-3 leading-relaxed text-sm">
                        {t.faqA1}
                      </p>
                    </details>
                    <details className="group bg-paper border border-line rounded-md p-5 cursor-pointer">
                      <summary className="cursor-pointer font-semibold text-ink group-hover:text-accent transition-colors">
                        {t.faqQ2}
                      </summary>
                      <p className="text-muted mt-3 leading-relaxed text-sm">
                        {t.faqA2}
                      </p>
                    </details>
                    <details className="group bg-paper border border-line rounded-md p-5 cursor-pointer">
                      <summary className="cursor-pointer font-semibold text-ink group-hover:text-accent transition-colors">
                        {t.faqQ3}
                      </summary>
                      <p className="text-muted mt-3 leading-relaxed text-sm">
                        {t.faqA3}
                      </p>
                    </details>
                  </div>
                </section>
              </div>
            }
          />

          <Route
            path="/history"
            element={
              <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                 <SEO
                   title={`${t.historyTitle} - ${t.title}`}
                   description="Historial de auditorías y análisis de transparencia de documentos del Boletín Oficial del Estado (BOE)."
                   canonicalPath="/history"
                  keywords={[
                    "BOE",
                    "Historial",
                    "Auditorías",
                    "Transparencia",
                    "Archivo",
                  ]}
                />
                <div className="border-b border-line pb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-semibold flex items-center gap-3 text-ink">
                      <History className="text-accent" size={32} />
                      {t.historyTitle}
                    </h2>
                    <p className="text-muted text-sm font-medium uppercase tracking-widest mt-1">
                      {t.historySubtitle}
                    </p>
                  </div>
                  {history.length > 0 && (
                    <span className="bg-accent/15 text-accent px-4 py-1.5 rounded-full text-xs font-semibold border border-accent/50">
                      {history.length} Auditorías
                    </span>
                  )}
                </div>

                <div className="bg-paper border border-line rounded-md min-h-[500px]">
                  {historyStatus === "ready" ? <HistoryDashboard
                    history={history}
                    onImport={canSaveAuditFiles ? handleImportData : undefined}
                    lang={lang}
                    isLoggedIn={isLoggedIn}
                    githubToken={githubToken}
                  /> : historyNotice}
                </div>
              </div>
            }
          />

          <Route
            path="/tags"
            element={
              <div className="space-y-8 animate-in fade-in duration-500">
                 <SEO
                   title={`${t.tagsMenu} - ${t.title}`}
                   description="Visualización 3D interactiva de los conceptos y banderas rojas detectados en el BOE."
                   canonicalPath="/tags"
                  keywords={[
                    "BOE",
                    "3D",
                    "Visualización",
                    "Datos",
                    "React Three Fiber",
                  ]}
                />
                {historyStatus === "ready" ? <Tags3DCloud history={history} lang={lang} /> : historyNotice}
              </div>
            }
          />

          <Route
            path="/related-tags"
            element={
              <div className="space-y-8 animate-in fade-in duration-500">
                 <SEO
                   title={`Red de Conceptos - ${t.title}`}
                   description="Grafo 3D de relaciones entre etiquetas y conceptos detectados en las auditorías."
                   canonicalPath="/related-tags"
                  keywords={["BOE", "Grafo", "3D", "Relaciones", "Datos"]}
                />
                {historyStatus === "ready" ? <RelatedTags3D
                  history={history}
                  lang={lang}
                  isHistoryLoaded
                /> : historyNotice}
              </div>
            }
          />

          {["/audit/:boeId", "/a/:boeId"].map(path => (
            <Route
              key={path}
              path={path}
              element={
                <AuditTrigger
                  performAudit={performAudit}
                  auditStates={auditStates}
                  t={t}
                  isLoggedIn={isLoggedIn}
                  hasApiKey={Boolean(userApiKey)}
                  openCredentials={() => setShowLogin(true)}
                  onSave={canSaveAuditFiles ? savePublishedFiles : undefined}
                  lang={lang}
                  history={history}
                  auditDataVersion={auditDataVersion}
                  isCatalogLoading={historyStatus === "loading"}
                />
              }
            />
          ))}

          {AUDIT_TOPICS.map(topic => (
            <Route key={topic.slug} path={topicPagePath(topic.slug)} element={historyStatus === "ready"
              ? <AuditTopicPage topic={topic} lang={lang} history={history} />
              : historyNotice} />
          ))}
          <Route path="/privacy" element={<PrivacyPolicy t={t} />} />
        </Routes>
        </Suspense>

        <footer className="mt-24 pt-12 border-t border-line text-center text-muted text-sm">
          <p>&copy; 2026 Spanish BOE Transparency Auditor. {t.footerDesc}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
            <a href={FEED_PATH} className="inline-flex items-center gap-2 hover:text-accent transition-colors">
              <Rss size={16} aria-hidden="true" /> {t.followRss}
            </a>
            <Link
              to="/privacy"
              className="hover:text-accent transition-colors"
            >
              {t.privacyPolicy}
            </Link>
          </div>
        </footer>
        {showLogin && renderLoginOverlay()}
        <CookieConsent t={t} />
      </div>
    </div>
  );
};

export default App;
