import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Rss } from 'lucide-react';
import { type AuditTopic, latestTopicAudits, topicFeedPath, topicPagePath, AUDIT_TOPICS } from '../services/auditTopics';
import { auditPath } from '../services/sharing';
import { translations, type Language } from '../translations';
import type { AuditListing } from '../types';
import SEO from './SEO';

export default function AuditTopicPage({ topic, history, lang }: {
  topic: AuditTopic;
  history: AuditListing[];
  lang: Language;
}) {
  const t = translations[lang];
  const items = useMemo(() => latestTopicAudits(history, topic), [history, topic]);
  return (
    <section className="mx-auto max-w-4xl space-y-6" aria-labelledby="topic-title">
      <SEO title={`${topic[lang]} · Radar BOE`} description={t.auditTopicDescription(topic[lang])} canonicalPath={topicPagePath(topic.slug)} />
      <header className="space-y-4 rounded-md border border-line bg-paper p-5 sm:p-7">
        <nav aria-label={t.auditTopicsLabel} className="flex flex-wrap gap-2">
          {AUDIT_TOPICS.map(candidate => (
            <Link key={candidate.slug} to={topicPagePath(candidate.slug)} aria-current={candidate.slug === topic.slug ? 'page' : undefined}
              className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-surface aria-[current=page]:border-accent aria-[current=page]:text-accent">
              {candidate[lang]}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 id="topic-title" className="text-3xl font-semibold text-ink">{topic[lang]}</h1>
            <p className="mt-2 text-sm text-muted">{t.auditTopicDescription(topic[lang])}</p>
          </div>
          <a href={topicFeedPath(topic.slug)} className="inline-flex items-center gap-2 rounded-md border border-accent bg-accent/15 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/10">
            <Rss size={16} aria-hidden="true" />{t.followRss}
          </a>
        </div>
      </header>

      {items.length === 0 && <p className="text-sm text-muted">{t.noAuditsFound}</p>}
      <ol className="space-y-3">
        {items.map(item => (
          <li key={item.boeId}>
            <Link to={auditPath(item.boeId)} className="block space-y-2 rounded-md border border-line bg-paper p-4 hover:border-accent">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>{item.boeId}</span>
                <time dateTime={new Date(item.timestamp).toISOString()}>{t.auditedOn(new Date(item.timestamp).toLocaleDateString(lang))}</time>
              </div>
              <h2 className="font-semibold text-ink">{item.title}</h2>
              <p className="line-clamp-2 text-sm text-ink">{item.audit.resumen_ciudadano}</p>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
