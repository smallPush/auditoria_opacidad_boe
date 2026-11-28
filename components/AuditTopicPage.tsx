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
      <header className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-7">
        <nav aria-label={t.auditTopicsLabel} className="flex flex-wrap gap-2">
          {AUDIT_TOPICS.map(candidate => (
            <Link key={candidate.slug} to={topicPagePath(candidate.slug)} aria-current={candidate.slug === topic.slug ? 'page' : undefined}
              className="rounded-full border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800 aria-[current=page]:border-blue-500 aria-[current=page]:text-blue-300">
              {candidate[lang]}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 id="topic-title" className="text-3xl font-black text-white">{topic[lang]}</h1>
            <p className="mt-2 text-sm text-slate-400">{t.auditTopicDescription(topic[lang])}</p>
          </div>
          <a href={topicFeedPath(topic.slug)} className="inline-flex items-center gap-2 rounded-xl border border-blue-900 bg-blue-950/40 px-4 py-2 text-sm font-bold text-blue-200 hover:bg-blue-950">
            <Rss size={16} aria-hidden="true" />{t.followRss}
          </a>
        </div>
      </header>

      {items.length === 0 && <p className="text-sm text-slate-400">{t.noAuditsFound}</p>}
      <ol className="space-y-3">
        {items.map(item => (
          <li key={item.boeId}>
            <Link to={auditPath(item.boeId)} className="block space-y-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4 hover:border-blue-600">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>{item.boeId}</span>
                <time dateTime={new Date(item.timestamp).toISOString()}>{t.auditedOn(new Date(item.timestamp).toLocaleDateString(lang))}</time>
              </div>
              <h2 className="font-bold text-slate-100">{item.title}</h2>
              <p className="line-clamp-2 text-sm text-slate-300">{item.audit.resumen_ciudadano}</p>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
