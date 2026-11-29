import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  useNavigationType,
  Link,
} from "react-router-dom";
import {
  Lock,
  History,
  Database,
  Zap,
  ArrowLeft,
  ShieldCheck,
  KeyRound,
  ExternalLink,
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
import { canSaveAuditFiles, getAuditHistory, saveAuditFiles } from "./services/auditReportService";
import { cacheBoeEdition, fetchLatestBOEEdition, readCachedBoeEdition, type BoeEdition } from "./services/boeService";
import { readBoePublication } from "./services/boePublication.js";
import { toAuditListing } from "./services/auditCatalog.js";
import { resolveAuditSearch } from "./services/auditSearch";
import { AUDIT_TOPICS, topicPagePath } from "./services/auditTopics";

import Navbar from "./components/Navbar";
import GoogleAnalytics from "./components/GoogleAnalytics";
import SEO from "./components/SEO";
import AuditHome from "./components/AuditHome";
import CookieConsent from "./components/CookieConsent";
import PrivacyPolicy from "./components/PrivacyPolicy";
import { FEED_PATH } from "./services/sharing";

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
  const [radarPage, setRadarPage] = useState(1);
  const [radarSearchQuery, setRadarSearchQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const isHome = location.pathname === "/";
  const previousPath = useRef(location.pathname);
  const routeContent = useRef<HTMLDivElement>(null);
  const credentialsDialog = useRef<HTMLDialogElement>(null);

  const [auditStates, setAuditStates] = useState<Partial<Record<string, AnalysisState>>>({});
  const pendingAudits = useRef(new Map<string, symbol>());

  const t = translations[lang];
  const requiredPasswordHash = import.meta.env.VITE_AGENT_PASSWORD_HASH;
  const historyNotice = (
    <div role="status" className="flex flex-wrap items-center gap-3 p-4 text-sm text-slate-300">
      {historyStatus === "error" ? t.auditCatalogLoadFailed : t.loadingAuditHistory}
      {historyStatus === "error" && (
        <button type="button" className="text-blue-300 underline" onClick={() => setHistoryAttempt(attempt => attempt + 1)}>
          {t.retryBtn}
        </button>
      )}
    </div>
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PREF_LANG, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const dialog = credentialsDialog.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [isHome, showLogin]);

  const closeCredentials = () => {
    if (credentialsDialog.current?.open) credentialsDialog.current.close();
    else setShowLogin(false);
  };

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
    const from = previousPath.current;
    previousPath.current = location.pathname;
    if (from !== location.pathname && (from === "/" || isHome) && navigationType !== "POP") {
      routeContent.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [location.pathname, isHome, navigationType]);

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
        closeCredentials();
      } else {
        setLoginError(true);
        setTimeout(() => setLoginError(false), 3000);
      }
    } else {
      // If no password is configured in the environment, allow free access by default
      setIsLoggedIn(true);
      localStorage.setItem(STORAGE_KEYS.AGENT_SESSION, "active");
      closeCredentials();
    }
  };

  const handleApiKeySubmit = () => {
    if (tempApiKey.length >= 15) {
      setUserApiKey(tempApiKey);
      localStorage.setItem(STORAGE_KEYS.USER_API_KEY, tempApiKey);
      closeCredentials();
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

  const renderLoginForm = () => (
    <>
        <button
          onClick={closeCredentials}
          aria-label={t.closeCredentialForm}
          className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"
        >
          <ArrowLeft size={24} />
        </button>

        {!isHome && <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600/10 rounded-3xl border border-blue-600/20 text-blue-500 mb-2 rotate-3">
          <Lock size={40} />
        </div>}

        <div className="space-y-3">
          <h2 id="credentials-title" className="text-3xl font-black text-white">{isHome ? t.homeSession : t.loginTitle}</h2>
          {(!isHome || requiredPasswordHash) && <p className="text-slate-400 text-sm">{t.loginSubtitle}</p>}
        </div>

        <div className="space-y-4">
          {requiredPasswordHash && (
            <div className="space-y-4">
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
                  <KeyRound size={18} />
                </div>
                <input
                  type="password"
                  aria-label={t.passwordPlaceholder}
                  placeholder={t.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  className={`w-full bg-slate-950/50 border ${loginError ? "border-red-500 animate-shake" : "border-slate-800 group-hover:border-slate-700 focus:border-blue-500"} rounded-2xl py-4 pl-12 pr-4 outline-none text-white transition-all font-mono`}
                  autoFocus
                />
                {loginError && (
                  <p className="text-[10px] text-red-400 mt-2 text-left font-medium">
                    {t.invalidPassword}
                  </p>
                )}
              </div>
              <button
                onClick={handleLogin}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-blue-900/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 group"
              >
                <ShieldCheck
                  size={20}
                  className="group-hover:scale-110 transition-transform"
                />
                {t.loginBtn}
              </button>
            </div>
          )}

          <div className="relative py-4 flex items-center gap-4">
            <div className="flex-1 h-px bg-slate-800"></div>
            <span className="text-slate-600 text-xs font-bold uppercase tracking-widest">
              {isHome && !requiredPasswordHash ? t.configureAuditKey : t.orEnterApiKey}
            </span>
            <div className="flex-1 h-px bg-slate-800"></div>
          </div>

          <div className="space-y-4">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-400 transition-colors">
                <Database size={18} />
              </div>
              <input
                type="text"
                aria-label={t.apiKeyPlaceholder}
                placeholder={t.apiKeyPlaceholder}
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleApiKeySubmit()}
                className="w-full bg-slate-950/50 border border-slate-800 group-hover:border-slate-700 focus:border-emerald-500 rounded-2xl py-4 pl-12 pr-4 outline-none text-white transition-all font-mono text-sm"
              />
            </div>

            {isLoggedIn && (
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors">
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
                  className="w-full bg-slate-950/50 border border-slate-800 group-hover:border-slate-700 focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none text-white transition-all font-mono text-sm"
                />
              </div>
            )}
            <p className="text-[10px] text-slate-500 text-left px-2">
              {t.apiKeyNote}
            </p>
            <button
              onClick={handleApiKeySubmit}
              disabled={tempApiKey.length < 15}
              className="w-full bg-emerald-600/10 hover:bg-emerald-600 text-emerald-500 hover:text-white border border-emerald-600/20 py-4 rounded-2xl font-bold text-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
            >
              <Zap
                size={18}
                className="group-hover:scale-110 transition-transform"
              />
              {t.useApiKeyBtn}
            </button>
          </div>
        </div>
    </>
  );

  return (
    <div className={isHome ? "home-page" : "min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30"}>
      <GoogleAnalytics />
      <Navbar
        currentView={getCurrentView()}
        editorial={isHome}
        resetState={resetState}
        lang={lang}
        toggleLang={toggleLang}
        isLoggedIn={isLoggedIn}
        userApiKey={userApiKey}
        handleLogout={handleLogout}
        setShowLogin={setShowLogin}
        t={t}
      />

      <div ref={routeContent} tabIndex={-1} className={isHome ? "outline-none" : "max-w-7xl mx-auto px-4 pt-4 pb-16 md:pt-4 md:pb-24 mt-20 md:mt-24 outline-none"}>
        <Suspense fallback={<p role="status" className="p-4 text-slate-300">{t.loadingPage}</p>}>
        <Routes>
          <Route path="/" element={
            <AuditHome
              lang={lang}
              search={{
                query: searchId,
                onChange: query => { setSearchId(query); setOfficialSearchUrl(""); },
                onSubmit: submitHomeSearch,
                officialUrl: officialSearchUrl,
              }}
              history={history}
              historyStatus={historyStatus}
              retryHistory={() => setHistoryAttempt(attempt => attempt + 1)}
              summary={{
                ...radar,
                refresh: fetchLatestBOE,
                filter: radarSearchQuery,
                onFilterChange: filter => { setRadarSearchQuery(filter); setRadarPage(1); },
                page: radarPage,
                onPageChange: setRadarPage,
              }}
            />
          } />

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
                <div className="border-b border-slate-800 pb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-black flex items-center gap-3 text-white">
                      <History className="text-purple-500" size={32} />
                      {t.historyTitle}
                    </h2>
                    <p className="text-slate-500 text-sm font-medium uppercase tracking-widest mt-1">
                      {t.historySubtitle}
                    </p>
                  </div>
                  {history.length > 0 && (
                    <span className="bg-purple-950/40 text-purple-400 px-4 py-1.5 rounded-full text-xs font-bold border border-purple-900/50">
                      {history.length} Auditorías
                    </span>
                  )}
                </div>

                <div className="bg-slate-900/20 border border-slate-800 rounded-3xl min-h-[500px]">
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

        {!isHome && <footer className="mt-24 pt-12 border-t border-slate-800 text-center text-slate-500 text-sm">
          <p>&copy; 2026 Spanish BOE Transparency Auditor. {t.footerDesc}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
            <a href={FEED_PATH} className="inline-flex items-center gap-2 hover:text-blue-400 transition-colors">
              <Rss size={16} aria-hidden="true" /> {t.followRss}
            </a>
            <Link
              to="/privacy"
              className="hover:text-blue-400 transition-colors"
            >
              {t.privacyPolicy}
            </Link>
          </div>
        </footer>}
        {showLogin && (isHome ? (
          <dialog ref={credentialsDialog} className="home-credentials" aria-labelledby="credentials-title" onClose={() => setShowLogin(false)}>
            {renderLoginForm()}
          </dialog>
        ) : (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-8 md:p-12 rounded-[2.5rem] shadow-2xl text-center space-y-8 relative animate-in zoom-in duration-300">
              {renderLoginForm()}
            </div>
          </div>
        ))}
        <CookieConsent t={t} editorial={isHome} />
      </div>
    </div>
  );
};

export default App;
