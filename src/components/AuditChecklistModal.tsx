import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  AUDIT_DOMAINS,
  TOTAL_AUDIT_CHECKPOINTS,
  getDomainCheckpoints,
} from '../lib/auditData';
import { Modal } from './Modal';

type FilterMode = 'all' | 'named' | 'checked' | 'remaining';

export function AuditChecklistModal() {
  const { auditOpen, setAuditOpen, auditCheckedIds, toggleAuditCheck } = useApp();
  const [selectedDomainId, setSelectedDomainId] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('named');

  const checkedSet = useMemo(() => new Set(auditCheckedIds), [auditCheckedIds]);

  const activeDomain = useMemo(
    () => AUDIT_DOMAINS.find((d) => d.id === selectedDomainId) ?? AUDIT_DOMAINS[0],
    [selectedDomainId]
  );

  const allDomainCheckpoints = useMemo(
    () => getDomainCheckpoints(activeDomain),
    [activeDomain]
  );

  const filteredCheckpoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDomainCheckpoints.filter((cp) => {
      if (filter === 'named' && !cp.named) return false;
      if (filter === 'checked' && !checkedSet.has(cp.id)) return false;
      if (filter === 'remaining' && checkedSet.has(cp.id)) return false;
      if (!q) return true;
      return cp.id.toLowerCase().includes(q) || cp.label.toLowerCase().includes(q);
    });
  }, [allDomainCheckpoints, filter, search, checkedSet]);

  const domainCheckedCount = useMemo(
    () => allDomainCheckpoints.filter((cp) => checkedSet.has(cp.id)).length,
    [allDomainCheckpoints, checkedSet]
  );

  const totalProgressPct = Math.min(
    100,
    Math.round((auditCheckedIds.length / TOTAL_AUDIT_CHECKPOINTS) * 100)
  );

  const filterOptions: { key: FilterMode; label: string }[] = [
    { key: 'named', label: 'Core Named' },
    { key: 'all', label: 'All 100' },
    { key: 'checked', label: 'Checked' },
    { key: 'remaining', label: 'Remaining' },
  ];

  return (
    <Modal
      isOpen={auditOpen}
      onClose={() => setAuditOpen(false)}
      title="Master Audit Checklist"
      subtitle={`20 engineering domains · ${TOTAL_AUDIT_CHECKPOINTS.toLocaleString()} total checkpoints · Synced to your account`}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4">
        {/* Summary Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
              {auditCheckedIds.length} / {TOTAL_AUDIT_CHECKPOINTS.toLocaleString()} checked
            </div>
            <div className="hidden sm:block w-40 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
                style={{ width: `${totalProgressPct}%` }}
              />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Domain {activeDomain.code}: {domainCheckedCount}/100
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Up to 200 selections sync to cloud profile
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Domain Selector */}
          <div className="lg:col-span-4 space-y-2">
            <label
              htmlFor="audit-domain-select"
              className="block lg:hidden text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Audit Domain
            </label>
            <select
              id="audit-domain-select"
              value={selectedDomainId}
              onChange={(e) => setSelectedDomainId(Number(e.target.value))}
              className="lg:hidden w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {AUDIT_DOMAINS.map((domain) => (
                <option key={domain.id} value={domain.id}>
                  {domain.code}. {domain.name}
                </option>
              ))}
            </select>

            <div className="hidden lg:flex flex-col max-h-[54vh] overflow-y-auto pr-1 divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg">
              {AUDIT_DOMAINS.map((domain) => {
                const isSelected = domain.id === selectedDomainId;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => setSelectedDomainId(domain.id)}
                    className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold mt-0.5 tabular-nums opacity-70">
                      {domain.code}
                    </span>
                    <span className="text-xs font-medium leading-snug">
                      {domain.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Checkpoints List */}
          <div className="lg:col-span-8 flex flex-col gap-3 min-w-0">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID or checkpoint description..."
                  aria-label="Search audit checkpoints"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                />
              </div>

              <div
                className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                role="tablist"
                aria-label="Filter checkpoints"
              >
                {filterOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === opt.key}
                    onClick={() => setFilter(opt.key)}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      filter === opt.key
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[48vh] overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredCheckpoints.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No checkpoints match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilter('all');
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Show all 100 in this domain
                  </button>
                </div>
              ) : (
                filteredCheckpoints.map((cp) => {
                  const checked = checkedSet.has(cp.id);
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => toggleAuditCheck(cp.id)}
                      className="w-full text-left px-3.5 py-2.5 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            {cp.id}
                          </span>
                          {cp.named && (
                            <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                              Core Spec
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs mt-0.5 leading-relaxed ${
                            checked
                              ? 'text-slate-400 dark:text-slate-500 line-through'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {cp.label}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
