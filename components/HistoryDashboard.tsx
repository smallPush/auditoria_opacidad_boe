import React from 'react';
import { AuditListing, ImportDataPayload } from '../types';
import { ChevronRight, BarChart3, ExternalLink, Download, Upload, FileJson, Search, Filter, Tag, MapPin, Zap } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { GITHUB_REPO, GITHUB_WORKFLOW } from '../constants';
import { translations, Language } from '../translations';
import { shortenText, SITE_URL } from '../services/sharing';
import { getAuditArchive } from '../services/auditReportService';
import { normalizeSearch } from '../services/auditSearch';
import { normalizePublicationDate } from '../services/boePublication.js';
import Pagination from './Pagination';
import SharePanel from './SharePanel';

interface Props {
  history: AuditListing[];
  onImport?: (data: ImportDataPayload) => void;
  lang: Language;
  isLoggedIn?: boolean;
  githubToken?: string;
}

function readScore(value: string | null, fallback: number): number {
  const score = Number(value);
  return value?.trim() && Number.isInteger(score) && score >= 0 && score <= 100 ? score : fallback;
}

const HistoryDashboard: React.FC<Props> = ({ history, onImport, lang, isLoggedIn, githubToken }) => {
  const t = translations[lang];
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get('q') ?? '';
  const minTransparency = readScore(searchParams.get('min'), 0);
  const maxTransparency = readScore(searchParams.get('max'), 100);
  const publicationFrom = normalizePublicationDate(searchParams.get('from')) ?? '';
  const publicationTo = normalizePublicationDate(searchParams.get('to')) ?? '';
  const department = searchParams.get('department')?.trim() ?? '';
  const departmentKey = normalizeSearch(department);
  const selectedTags = React.useMemo(() => {
    const tags = searchParams.getAll('tag').filter(Boolean);
    return tags.length ? tags : (searchParams.get('tags') ?? '').split(',').filter(Boolean);
  }, [searchParams]);
  const [isTagDropdownOpen, setIsTagDropdownOpen] = React.useState(false);
  const tagDropdownRef = React.useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [archiveStatus, setArchiveStatus] = React.useState<'idle' | 'loading' | 'error'>('idle');
  const itemsPerPage = 8;

  const historyUrl = new URL('/history', SITE_URL);
  if (searchTerm.trim()) historyUrl.searchParams.set('q', searchTerm);
  if (minTransparency !== 0) historyUrl.searchParams.set('min', String(minTransparency));
  if (maxTransparency !== 100) historyUrl.searchParams.set('max', String(maxTransparency));
  selectedTags.forEach(tag => historyUrl.searchParams.append('tag', tag));
  if (publicationFrom) historyUrl.searchParams.set('from', publicationFrom);
  if (publicationTo) historyUrl.searchParams.set('to', publicationTo);
  if (department) historyUrl.searchParams.set('department', department);

  React.useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when filters change
  }, [searchTerm, minTransparency, maxTransparency, selectedTags, publicationFrom, publicationTo, department]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(event.target as Node)) {
        setIsTagDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterChange = (key: 'q' | 'min' | 'max' | 'tag' | 'from' | 'to' | 'department', values: string[], replace = false) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete(key);
    if (key === 'tag') newParams.delete('tags');
    values.filter(Boolean).forEach(value => newParams.append(key, value));
    setSearchParams(newParams, { replace });
  };

  const toggleTag = (tag: string) => {
    const newTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    handleFilterChange('tag', newTags);
  };

  const allTags = React.useMemo(() => {
    const tags = new Set<string>();
    history.forEach(item => {
      if (item?.audit?.comunidad_autonoma) tags.add(item.audit.comunidad_autonoma);
      if (item?.audit?.tipologia) tags.add(item.audit.tipologia);
    });
    return Array.from(tags).sort();
  }, [history]);

  const departments = React.useMemo(() => {
    const values = new Map<string, string>();
    for (const item of history) {
      if (item?.department) values.set(normalizeSearch(item.department), item.department);
    }
    return [...values.entries()].sort(([, a], [, b]) => a.localeCompare(b, 'es'));
  }, [history]);

  const searchableHistory = React.useMemo(() => history
    .filter(item => item?.audit)
    .map(item => ({
      item,
      fields: [item.title, item.boeId, item.audit.resumen_ciudadano].map(value => normalizeSearch(value ?? '')),
      department: normalizeSearch(item.department ?? ''),
    })), [history]);

  const filteredHistory = React.useMemo(() => {
    const term = normalizeSearch(searchTerm.trim());
    return searchableHistory.filter(({ item, fields, department }) => {
      if (!fields.some(field => field.includes(term))) return false;
      if (departmentKey && departmentKey !== department) return false;
      if (publicationFrom && (!item.publicationDate || item.publicationDate < publicationFrom)) return false;
      if (publicationTo && (!item.publicationDate || item.publicationDate > publicationTo)) return false;

      const nivel = typeof item.audit.nivel_transparencia === 'number' ? item.audit.nivel_transparencia : 0;
      const matchesTransparency = nivel >= minTransparency && nivel <= maxTransparency;
      
      const ca = item.audit.comunidad_autonoma;
      const tipologia = item.audit.tipologia;
      const banderas = Array.isArray(item.audit.banderas_rojas) ? item.audit.banderas_rojas : [];

      const matchesTag = selectedTags.length === 0 ||
        (ca && selectedTags.includes(ca)) ||
        (tipologia && selectedTags.includes(tipologia)) ||
        banderas.some(flag => typeof flag === 'string' && selectedTags.includes(flag));

      return matchesTransparency && matchesTag;
    }).map(({ item }) => item);
  }, [searchableHistory, searchTerm, minTransparency, maxTransparency, selectedTags, departmentKey, publicationFrom, publicationTo]);

  const handleExportAll = async () => {
    setArchiveStatus('loading');
    try {
      const archive = await getAuditArchive();
      const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `BOE_Audit_Full_History_${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setArchiveStatus('idle');
    } catch {
      setArchiveStatus('error');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string) as ImportDataPayload;
        onImport?.(json);
      } catch (err) {
        alert(t.importError);
      }
    };
    reader.readAsText(file);
  };

  const handleExportIndex = () => {
    const index = history.map(item => ({
      id: item.boeId,
      titulo: item.title,
      url_boe: `https://www.boe.es/buscar/doc.php?id=${item.boeId}`,
      transparencia: item.audit.nivel_transparencia,
      fecha_auditoria: new Date(item.timestamp).toISOString()
    }));

    const blob = new Blob([JSON.stringify(index, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BOE_Audit_Index_${new Date().getTime()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkAudit = async () => {
    if (!githubToken) {
      window.open(`https://github.com/${GITHUB_REPO}/actions/workflows/${GITHUB_WORKFLOW}`, '_blank');
      return;
    }

    try {
      const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${GITHUB_WORKFLOW}/dispatches`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${githubToken}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify({
          ref: 'main'
        })
      });

      if (response.ok) {
        alert(t.bulkAuditSuccess);
      } else {
        const err = await response.json();
        alert(`Error: ${err.message || 'Failed to trigger audit'}`);
      }
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      alert(`Error: ${errorMessage}`);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input
              type="text"
              placeholder={t.historySearchPlaceholder}
              aria-label={t.historySearchPlaceholder}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 transition-all"
              value={searchTerm}
              onChange={(e) => handleFilterChange('q', [e.target.value], true)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <Filter size={14} className="text-slate-500" />
              <span className="text-xs text-slate-400 whitespace-nowrap">{t.minTransparency}:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={minTransparency}
                onChange={(e) => handleFilterChange('min', [e.target.value])}
                className="w-20 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <span className="text-xs font-mono text-blue-400 w-8 text-right">{minTransparency}%</span>
            </div>

            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <Filter size={14} className="text-slate-500" />
              <span className="text-xs text-slate-400 whitespace-nowrap">{t.maxTransparency}:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={maxTransparency}
                onChange={(e) => handleFilterChange('max', [e.target.value])}
                className="w-20 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
              />
              <span className="text-xs font-mono text-red-400 w-8 text-right">{maxTransparency}%</span>
            </div>
          </div>

          <div className="relative" ref={tagDropdownRef}>
            <button
              onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
              className={`flex items-center gap-2 bg-slate-950 border ${selectedTags.length > 0 ? 'border-blue-500/50 text-blue-400' : 'border-slate-800 text-slate-400'} rounded-xl px-3 py-2 text-xs transition-all hover:border-slate-700`}
            >
              <Tag size={14} />
              <span>{selectedTags.length > 0 ? `${selectedTags.length} ${t.filtersCount}` : t.allTags}</span>
            </button>
            
            {isTagDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-64 max-h-80 overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 p-2 custom-scrollbar">
                {allTags.length === 0 ? (
                  <div className="p-2 text-slate-500 text-xs italic text-center">{t.noTagsAvailable}</div>
                ) : (
                  <div className="space-y-1">
                    {allTags.map(tag => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <label key={tag} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-blue-900/20 hover:bg-blue-900/30' : 'hover:bg-slate-800'}`}>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-slate-600 bg-transparent'}`}>
                            {isSelected && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                          </div>
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={isSelected}
                            onChange={() => toggleTag(tag)}
                          />
                          <span className={`text-xs ${isSelected ? 'text-blue-200 font-medium' : 'text-slate-300'}`}>{tag}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="min-w-0 space-y-1 text-xs font-medium text-slate-300 sm:col-span-2 lg:col-span-1">
            <span>{t.publicationDepartment}</span>
            <select value={departmentKey}
              onChange={event => handleFilterChange('department', [departments.find(([key]) => key === event.target.value)?.[1] ?? ''])}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200">
              <option value="">{t.allDepartments}</option>
              {departmentKey && !departments.some(([key]) => key === departmentKey) && <option value={departmentKey}>{department}</option>}
              {departments.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-300">
            <span>{t.publicationFrom}</span>
            <input type="date" value={publicationFrom} onChange={event => handleFilterChange('from', [event.target.value])}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 [color-scheme:dark]" />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-300">
            <span>{t.publicationTo}</span>
            <input type="date" value={publicationTo} onChange={event => handleFilterChange('to', [event.target.value])}
              className="block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 [color-scheme:dark]" />
          </label>
        </div>

        <SharePanel
          label={historyUrl.search ? t.shareHistory : t.shareAllHistory}
          title={`${t.historyTitle} · Radar BOE`}
          text={searchTerm.trim() ? `${t.shareHistoryText}\n${shortenText(searchTerm, 100)}` : t.shareHistoryText}
          url={historyUrl.href}
          lang={lang}
        />

        {isLoggedIn && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={handleExportIndex}
              disabled={history.length === 0}
              className="bg-emerald-600/10 hover:bg-emerald-600 disabled:opacity-30 text-emerald-400 hover:text-white px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border border-emerald-600/20 flex items-center gap-1.5"
            >
              <Download size={12} />
              {t.exportHistoryJson}
            </button>
            <button
              onClick={handleExportAll}
              disabled={history.length === 0 || archiveStatus === 'loading'}
              className="bg-blue-600/10 hover:bg-blue-600 disabled:opacity-30 text-blue-400 hover:text-white px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border border-blue-600/20 flex items-center gap-1.5"
            >
              <FileJson size={12} />
              {archiveStatus === 'loading' ? t.loadingPage : t.exportAllJson}
            </button>
            {onImport && (
              <label className="cursor-pointer bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border border-purple-600/20 flex items-center gap-1.5">
                <Upload size={12} />
                {t.importJson}
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
            )}
            <div className="flex-1"></div>
            <button
              onClick={handleBulkAudit}
              title={t.bulkAuditDesc}
              className="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded-lg text-[10px] font-black transition-all shadow-lg shadow-red-900/20 flex items-center gap-1.5 ml-auto"
            >
              <Zap size={12} className="animate-pulse" />
              {t.bulkAuditBtn}
            </button>
          </div>
        )}
        {archiveStatus === 'error' && <p role="alert" className="text-sm text-red-300">{t.auditArchiveLoadFailed}</p>}
      </div>

      <div className="space-y-3 overflow-y-auto pr-2 custom-scrollbar flex-1 min-h-[400px]">
        {filteredHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-600 opacity-40 italic text-sm">
            {t.noAuditsFound}
          </div>
        )}
        {filteredHistory.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item) => (
          <div
            key={`${item.boeId}-${item.timestamp}`}
            className="group relative bg-slate-900/40 border border-slate-800/80 p-4 rounded-2xl hover:bg-slate-900 hover:border-blue-500/30 transition-all text-left shadow-lg flex flex-col"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex gap-2 items-center">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">{item.boeId}</span>
                {item.audit.comunidad_autonoma && (
                  <span className="flex items-center gap-1 bg-blue-950/40 text-blue-400 px-2 py-0.5 rounded text-[9px] border border-blue-900/50">
                    <MapPin size={8} /> {item.audit.comunidad_autonoma}
                  </span>
                )}
                {item.audit.tipologia && (
                  <span className="flex items-center gap-1 bg-purple-950/40 text-purple-400 px-2 py-0.5 rounded text-[9px] border border-purple-900/50">
                    <Tag size={8} /> {item.audit.tipologia}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://www.boe.es/buscar/doc.php?id=${item.boeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-blue-400 transition-colors"
                  title={t.viewOfficial}
                >
                  <ExternalLink size={14} />
                </a>
                <div className={`flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg text-[10px] font-bold border ${item.audit.nivel_transparencia >= 70 ? 'text-emerald-400 border-emerald-900/30' : item.audit.nivel_transparencia > 33 ? 'text-amber-400 border-amber-900/30' : 'text-red-400 border-red-900/30'}`}>
                  <BarChart3 size={10} />
                  {item.audit.nivel_transparencia}%
                </div>
              </div>
            </div>

            <Link to={`/audit/${item.boeId}`} className="text-left group/btn">
              <h3 className="font-bold text-slate-200 line-clamp-2 text-sm leading-snug mb-2 group-hover/btn:text-blue-400 transition-colors">
                {item.title}
              </h3>
              {(item.publicationDate || item.department) && (
                <p className="mb-3 text-xs text-slate-400">
                  {[
                    item.publicationDate && t.publishedOn(new Date(item.publicationDate).toLocaleDateString(lang, { timeZone: 'UTC' })),
                    item.department,
                  ].filter(Boolean).join(' · ')}
                </p>
              )}

              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden mb-3 border border-slate-800/50">
                <div
                  className={`h-full transition-all duration-1000 ${item.audit.nivel_transparencia >= 70 ? 'bg-emerald-500' : item.audit.nivel_transparencia > 33 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${item.audit.nivel_transparencia}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                  {t.auditedOn(new Date(item.timestamp).toLocaleDateString())}
                </span>
                <span className="flex items-center gap-1 text-blue-400 font-bold opacity-0 group-hover/btn:opacity-100 transition-all transform translate-x-2 group-hover/btn:translate-x-0">
                  {t.goToAudit} <ChevronRight size={10} />
                </span>
              </div>
            </Link>
          </div>
        ))}
      </div>
      
      <Pagination
        currentPage={currentPage}
        totalPages={Math.ceil(filteredHistory.length / itemsPerPage)}
        onPageChange={setCurrentPage}
        itemsPerPage={itemsPerPage}
        totalItems={filteredHistory.length}
        label={t.auditsLabel}
      />
    </div>
  );
};

export default HistoryDashboard;
