import { useId, useState } from 'react';
import { ExternalLink, Flag, History } from 'lucide-react';
import { GITHUB_REPO } from '../constants';
import { auditPath, SITE_URL } from '../services/sharing';
import { translations, type Language } from '../translations';
import type { AuditRevisionSection, PublishedAudit } from '../types';

export default function AuditCorrections({ report, lang }: { report: PublishedAudit; lang: Language }) {
  const t = translations[lang];
  const sectionId = useId();
  const [section, setSection] = useState<AuditRevisionSection | 'general'>('general');
  const labels: Record<AuditRevisionSection, string> = {
    title: t.documentTitle,
    score: t.transparencyLevel,
    scoreBreakdown: t.auditScoreBreakdown,
    summary: t.citizenSummary,
    analysis: t.criticalAnalysis,
    findings: t.redFlags,
    impact: t.impactBalance,
    classification: t.filterByCategory,
    provenance: t.auditProvenance,
  };
  const sectionLabel = section === 'general' ? t.auditGeneralSection : labels[section];
  const reportDate = new Date(report.timestamp).toISOString();
  const reportUrl = `${SITE_URL}${auditPath(report.boeId)}`;
  const revisions = report.revisions ?? [];
  const draft = new URLSearchParams({
    title: `[${report.boeId}] ${t.reportAuditError}`,
    body: `**${t.auditPageTitle}** ${reportUrl}\n**${t.auditRevision}** ${reportDate}\n**${t.auditSection}** ${sectionLabel}\n\n${t.describeAuditError}\n`,
  });
  const detailsClass = 'rounded-md border border-line bg-paper px-4 py-3';

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <details className={detailsClass}>
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          <Flag size={15} aria-hidden="true" className="mr-2 inline text-accent" />{t.reportAuditError}
        </summary>
        <div className="mt-3 space-y-3 text-sm text-ink">
          <label htmlFor={sectionId} className="block font-semibold">{t.auditSection}</label>
          <select id={sectionId} value={section} onChange={event => setSection(event.target.value as typeof section)}
            className="block w-full rounded-lg border border-line bg-canvas px-3 py-2">
            <option value="general">{t.auditGeneralSection}</option>
            {Object.entries(labels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
          <p className="text-xs">{t.auditErrorGithubNote}</p>
          <a href={`https://github.com/${GITHUB_REPO}/issues/new?${draft}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 font-semibold text-accent hover:bg-line">
            {t.openAuditErrorDraft} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </details>

      {revisions.length > 0 && (
        <details className={detailsClass}>
          <summary className="cursor-pointer text-sm font-semibold text-ink">
            <History size={15} aria-hidden="true" className="mr-2 inline text-accent" />{t.auditRevisionHistory}
          </summary>
          <ul className="mt-3 space-y-3 text-sm text-ink">
            {revisions.map(revision => (
              <li key={revision.timestamp} className="border-t border-line pt-3">
                <time dateTime={new Date(revision.timestamp).toISOString()} className="font-semibold text-ink">
                  {new Date(revision.timestamp).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}
                </time>
                <ul className="mt-1 list-inside list-disc">
                  {revision.sections.map(key => (
                    <li key={key}>
                      {labels[key]}{key === 'score' && revision.score && (
                        <> · {t.auditScoreChange(revision.score.from, revision.score.to)}</>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
