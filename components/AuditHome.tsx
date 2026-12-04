import { useMemo, type FormEvent } from 'react';
import { ArrowRight, ExternalLink, Rss } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getFeaturedAudits } from '../services/auditReportService';
import { normalizeSearch } from '../services/auditSearch';
import { AUDIT_TOPICS, topicPagePath } from '../services/auditTopics';
import type { BoeEdition } from '../services/boeService';
import { auditPath, FEED_PATH, shortenText, SITE_URL } from '../services/sharing';
import { translations, type Language, type Translations } from '../translations';
import type { AuditListing } from '../types';
import Pagination from './Pagination';
import SEO from './SEO';
import SharePanel from './SharePanel';

const transparencyBands = [
  { min: 0, max: 33, label: 'homeLowTransparency' },
  { min: 34, max: 66, label: 'homeMediumTransparency' },
  { min: 67, max: 100, label: 'homeHighTransparency' },
] as const;

interface SearchProps {
  query: string;
  onChange: (query: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  officialUrl: string;
}

interface SummaryProps {
  edition: BoeEdition | null;
  status: 'loading' | 'ready' | 'stale';
  refresh: () => void;
  filter: string;
  onFilterChange: (filter: string) => void;
  page: number;
  onPageChange: (page: number) => void;
}

interface AuditHomeProps {
  lang: Language;
  search: SearchProps;
  history: AuditListing[];
  historyStatus: 'loading' | 'ready' | 'error';
  retryHistory: () => void;
  summary: SummaryProps;
}

function SearchIntroduction({ search, t }: { search: SearchProps; t: Translations }) {
  return (
    <section className="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">{t.homeTitleStart} <span>{t.homeTitleEmphasis}</span> {t.homeTitleEnd}</h1>
      <p>{t.homePurpose}</p>
      <form onSubmit={search.onSubmit} role="search" aria-label={t.searchPlaceholder}>
        <label htmlFor="home-search">{t.searchPlaceholder}</label>
        <div className="home-search-controls">
          <input id="home-search" type="search" value={search.query} onChange={event => search.onChange(event.target.value)} />
          <button className="home-button home-button-primary" type="submit" disabled={!search.query.trim()}>
            {t.homeSearchButton} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        {search.officialUrl && (
          <p className="home-search-hint" role="status">
            {t.officialSearchHint}{' '}
            <a href={search.officialUrl} target="_blank" rel="noopener noreferrer">{t.homeReadOfficial}</a>
          </p>
        )}
      </form>
      <Link className="home-text-action" to="/history">{t.homeArchive} <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  );
}

function FeaturedAudit({ item, lang, lead = false }: { item: AuditListing; lang: Language; lead?: boolean }) {
  const t = translations[lang];
  const titleId = `featured-${item.boeId}`;
  const Title = lead ? 'h2' : 'h3';
  const alert = !lead && item.audit.banderas_rojas.find(flag => flag.trim());
  const excerpt = shortenText(alert || item.audit.resumen_ciudadano, lead ? 300 : 220);
  const score = item.audit.nivel_transparencia;
  const date = item.timestamp ? new Date(item.timestamp) : undefined;

  return (
    <article className={lead ? 'home-lead-audit' : 'home-featured-row'} aria-labelledby={titleId}>
      <div className="home-audit-copy">
        {lead && <p className="home-kicker">{t.homeLatestAudit}</p>}
        <Title id={titleId} lang="es">{item.title}</Title>
        {excerpt && <p className="home-excerpt">{alert && <strong>{t.homeAuditAlert}. </strong>}<span lang="es">{excerpt}</span></p>}
      </div>
      <div className="home-audit-details">
        <p className="home-score" data-low={score <= transparencyBands[0].max}>
          <strong>{new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 }).format(score / 100)}</strong>
          <span>{t.homeEstimatedTransparency}</span>
        </p>
        <p className="home-meta">
          <span className="home-reference">{item.boeId}</span>
          {date && <time dateTime={date.toISOString()}>{t.auditedOn(date.toLocaleDateString(lang, { dateStyle: 'medium' }))}</time>}
        </p>
        <Link className="home-text-action" to={auditPath(item.boeId)} aria-describedby={titleId}>
          {t.homeReadAudit} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function ExploreAudits({ history, lang }: { history?: AuditListing[]; lang: Language }) {
  const t = translations[lang];
  return (
    <div className="home-explore">
      <nav aria-labelledby="home-topics-title">
        <h2 id="home-topics-title">{t.homeExploreTopics}</h2>
        <ul className="home-topic-links">
          {AUDIT_TOPICS.map(topic => (
            <li key={topic.slug}>
              <Link to={topicPagePath(topic.slug)}>{topic[lang]} <ArrowRight size={14} aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
        <Link className="home-text-action" to="/history?q=decreto">{t.homeDecrees} <ArrowRight size={16} aria-hidden="true" /></Link>
      </nav>
      <nav aria-labelledby="home-transparency-title">
        <h2 id="home-transparency-title">{t.homeExploreTransparency}</h2>
        <ul className="home-bands">
          {transparencyBands.map(({ min, max, label }) => (
            <li key={label}>
              <Link to={`/history?min=${min}&max=${max}`}>
                <span>{t[label]}</span>
                <strong>{min}–{max} %</strong>
                {history && <small>{t.homeAuditCount(history.filter(item => {
                  const score = item.audit.nivel_transparencia;
                  return score >= min && score <= max;
                }).length)}</small>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function OfficialSummary({ summary, auditedIds, historyStatus, lang }: {
  summary: SummaryProps;
  auditedIds: Set<string>;
  historyStatus: AuditHomeProps['historyStatus'];
  lang: Language;
}) {
  const t = translations[lang];
  const { edition, status, refresh, filter, onFilterChange, page, onPageChange } = summary;
  const editionIds = new Set(edition?.articles.map(article => article.id));
  const auditedCount = [...editionIds].filter(id => auditedIds.has(id)).length;
  const number = new Intl.NumberFormat(lang);
  const term = normalizeSearch(filter.trim());
  const articles = edition?.articles.filter(article => (
    normalizeSearch(article.titulo).includes(term) || normalizeSearch(article.id).includes(term)
  )) ?? [];
  const pageSize = 5;
  const totalPages = Math.ceil(articles.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const first = (currentPage - 1) * pageSize;

  return (
    <section className="home-section home-summary" aria-labelledby="home-summary-title">
      <div className="home-section-heading">
        <h2 id="home-summary-title">{t.homeOfficialSummary}</h2>
        <button className="home-button" type="button" onClick={refresh} disabled={status === 'loading'}>{t.refreshBtn}</button>
      </div>
      {edition && (
        <dl className="home-summary-dates">
          <div>
            <dt>{t.homeOfficialEdition}</dt>
            <dd><time dateTime={edition.publicationDate}>
              {new Date(edition.publicationDate).toLocaleDateString(lang, { timeZone: 'UTC', dateStyle: 'long' })}
            </time></dd>
          </div>
          <div>
            <dt>{t.radarLastChecked}</dt>
            <dd><time dateTime={new Date(edition.fetchedAt).toISOString()}>
              {new Date(edition.fetchedAt).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' })}
            </time></dd>
          </div>
          <div>
            <dt>{t.radarEditionEntries}</dt>
            <dd>{number.format(editionIds.size)}</dd>
          </div>
          <div>
            <dt>{t.radarEditionAudited}</dt>
            <dd>{historyStatus === 'ready' ? number.format(auditedCount)
              : historyStatus === 'loading' ? t.radarCoverageLoading : t.radarCoverageUnknown}</dd>
          </div>
        </dl>
      )}
      {status === 'loading' && <p className="home-notice" role="status">{t.loadingArticles}</p>}
      {status === 'stale' && <p className="home-notice" role="status">{edition ? t.radarSavedEdition : t.radarUnavailable}</p>}
      {edition && (
        <>
          <div className="home-summary-filter">
            <label htmlFor="home-summary-filter">{t.homeFilterSummary}</label>
            <input id="home-summary-filter" type="search" value={filter} onChange={event => onFilterChange(event.target.value)} />
          </div>
          {articles.length === 0 ? (
            <p className="home-notice" role="status">{term ? `${t.noResultsFound} «${filter.trim()}»` : t.noArticlesAvailable}</p>
          ) : (
            <ul className="home-summary-list">
              {articles.slice(first, first + pageSize).map(article => {
                const titleId = `summary-${article.id}`;
                return (
                  <li key={article.id} className="home-summary-row">
                    <div>
                      <p className="home-meta">
                        <span className="home-reference">{article.id}</span>
                        {article.departamento && <span lang="es">{article.departamento}</span>}
                      </p>
                      <h3 id={titleId} lang="es">{article.titulo}</h3>
                    </div>
                    <div className="home-summary-actions">
                      <a href={`https://www.boe.es/buscar/doc.php?id=${article.id}`} target="_blank" rel="noopener noreferrer" aria-describedby={titleId}>
                        {t.homeReadOfficial} <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <Link to={auditPath(article.id)} aria-describedby={titleId}>
                        {auditedIds.has(article.id) ? t.homeReadAudit : t.homeViewProvision} <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} itemsPerPage={pageSize}
            totalItems={articles.length} editorialLabels={{ range: t.homeSummaryRange, previous: t.homePreviousPage, next: t.homeNextPage }} />
        </>
      )}
    </section>
  );
}

function AuditMethod({ lang }: { lang: Language }) {
  const t = translations[lang];
  const questions = [[t.faqQ1, t.faqA1], [t.faqQ2, t.faqA2], [t.faqQ3, t.faqA3]];
  return (
    <section className="home-section home-method" aria-labelledby="home-method-title">
      <div>
        <h2 id="home-method-title">{t.homeMethod}</h2>
        <p>{t.homeMethodDescription}</p>
      </div>
      <div className="home-faq">
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function AuditHome({ lang, search, history, historyStatus, retryHistory, summary }: AuditHomeProps) {
  const t = translations[lang];
  const [lead, ...otherAudits] = useMemo(() => getFeaturedAudits(history), [history]);
  const auditedIds = useMemo(() => new Set(history.map(item => item.boeId)), [history]);

  return (
    <>
      <SEO title={`${t.homeTitleStart} ${t.homeTitleEmphasis} ${t.homeTitleEnd} · Radar BOE`} description={t.homePurpose} canonicalPath="/" />
      <main className="audit-home home-shell">
        <div className="home-opening">
          <SearchIntroduction search={search} t={t} />
          {historyStatus === 'ready' && lead ? <FeaturedAudit item={lead} lang={lang} lead /> : (
            <section className="home-lead-audit" aria-labelledby="home-publications-title">
              <h2 id="home-publications-title">{t.featuredAlerts}</h2>
              <p className="home-notice" role="status">
                {historyStatus === 'error' ? t.auditCatalogLoadFailed
                  : historyStatus === 'loading' ? t.loadingAuditHistory : t.noPublishedAudits}
              </p>
              {historyStatus === 'error' && <button className="home-button" type="button" onClick={retryHistory}>{t.retryBtn}</button>}
            </section>
          )}
        </div>
        {historyStatus === 'ready' && otherAudits.length > 0 && (
          <section className="home-section" aria-labelledby="home-featured-title">
            <h2 id="home-featured-title">{t.featuredAlerts}</h2>
            <ul className="home-featured-list">
              {otherAudits.map(item => <li key={item.boeId}><FeaturedAudit item={item} lang={lang} /></li>)}
            </ul>
          </section>
        )}
        <ExploreAudits history={historyStatus === 'ready' ? history : undefined} lang={lang} />
        <OfficialSummary summary={summary} auditedIds={auditedIds} historyStatus={historyStatus} lang={lang} />
        <AuditMethod lang={lang} />
      </main>
      <footer className="home-footer home-shell">
        <Link className="home-wordmark" to="/">Radar <span>BOE</span></Link>
        <a className="home-text-action" href={FEED_PATH}><Rss size={16} aria-hidden="true" />{t.followRss}</a>
        <SharePanel label={t.shareSite} title="Radar BOE" text={t.shareSiteText} url={`${SITE_URL}/`} lang={lang} editorial />
      </footer>
    </>
  );
}
