import { CRITERION_MAX } from '../services/auditRubric.js';
import { translations, type Language } from '../translations';
import type { BOEAuditResponse } from '../types';

export function AuditSourceExcerpt({ quote, location, boeUrl, label }: {
  quote: string;
  location?: string;
  boeUrl: string;
  label: string;
}) {
  return (
    <figure className="mt-3 border-l-2 border-line pl-3">
      <blockquote cite={boeUrl} lang="es" className="break-words leading-relaxed text-ink">
        «{quote}»
      </blockquote>
      <figcaption className="mt-2">
        <a href={boeUrl} target="_blank" rel="noopener noreferrer" className="rounded text-accent underline underline-offset-2">
          {label}{location && <> · <span lang="es">{location}</span></>}
        </a>
      </figcaption>
    </figure>
  );
}

export default function AuditScoreDetails({ data, lang, boeUrl, timestamp }: {
  data: BOEAuditResponse;
  lang: Language;
  boeUrl: string;
  timestamp?: number;
}) {
  const t = translations[lang];
  const { scoreBreakdown, provenance } = data;
  const date = timestamp === undefined ? undefined : new Date(timestamp);

  return (
    <section aria-labelledby="audit-score-details" className="space-y-5 rounded-md border border-line bg-paper p-4 sm:p-6">
      <div>
        <h3 id="audit-score-details" className="text-xl font-semibold">{t.auditScoreBreakdown}</h3>
        <p className="mt-2 text-sm text-muted">{scoreBreakdown ? t.auditScoreBreakdownIntro : t.auditScoreBreakdownUnavailable}</p>
      </div>
      {scoreBreakdown && (
        <ul className="grid gap-3 md:grid-cols-2">
          {scoreBreakdown.map(({ id, points, reason, quote }) => (
            <li key={id} className="min-w-0 space-y-2 rounded-md border border-line p-4 text-sm">
              <h4 className="font-semibold">{t.auditCriterionLabels[id]}</h4>
              <p className="font-mono font-semibold text-accent">{t.auditPoints(points, CRITERION_MAX)}</p>
              <p className="break-words">{reason}</p>
              {quote ? <AuditSourceExcerpt boeUrl={boeUrl} label={t.auditSourceQuote} quote={quote} />
                : <p className="text-muted">{t.auditExcerptUnavailable}</p>}
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-line pt-4">
        <h4 className="text-sm font-semibold">{t.auditProvenance}</h4>
        <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">{t.auditModel}</dt>
            <dd className="break-words">{provenance?.model ?? t.auditMetadataUnavailable}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.auditMethodologyVersion}</dt>
            <dd>{provenance?.methodologyVersion ?? t.auditMetadataUnavailable}</dd>
          </div>
          <div>
            <dt className="text-muted">{t.auditAnalysisDate}</dt>
            <dd>{date ? <time dateTime={date.toISOString()}>
              {date.toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' })}
            </time> : t.auditMetadataUnavailable}</dd>
          </div>
        </dl>
        {provenance?.sourceTruncated && <p className="mt-3 text-sm text-muted">{t.auditSourceTruncated}</p>}
      </div>
    </section>
  );
}
