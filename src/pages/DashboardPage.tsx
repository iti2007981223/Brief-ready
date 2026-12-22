import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FilePlus2,
  FolderOpen,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { ReadinessGauge } from '../components/ReadinessGauge';
import { useApp } from '../contexts/AppContext';
import { formatRelativeTime } from '../lib/exportUtils';
import {
  deleteBrief,
  duplicateBrief,
  listUserBriefs,
  seedSampleBriefsForUser,
} from '../lib/firestoreService';
import { useRouter } from '../lib/router';
import type { BriefDocument, BriefStatus } from '../lib/types';

type FilterTab = 'all' | BriefStatus;
type SortKey = 'updated' | 'highest' | 'lowest';

const STATUS_LABELS: Record<BriefStatus, string> = {
  draft: 'Draft',
  needs_review: 'Needs Review',
  ready: 'Ready',
  shared: 'Shared',
  approved: 'Approved',
};

const STATUS_TEXT_COLOR: Record<BriefStatus, string> = {
  draft: 'text-slate-600 dark:text-slate-400',
  needs_review: 'text-amber-700 dark:text-amber-400',
  ready: 'text-emerald-700 dark:text-emerald-400',
  shared: 'text-indigo-700 dark:text-indigo-400',
  approved: 'text-emerald-700 dark:text-emerald-400',
};

export function DashboardPage() {
  const { navigate } = useRouter();
  const { user, authReady, signingIn, signInWithGoogle, showToast } = useApp();

  const [briefs, setBriefs] = useState<BriefDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [deleteTarget, setDeleteTarget] = useState<BriefDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBriefs = useCallback(async (uid: string) => {
    setLoading(true);
    try {
      const data = await listUserBriefs(uid);
      setBriefs(data);
    } catch (err) {
      console.error(err);
      showToast('Could not load briefs from cloud storage.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setBriefs([]);
      return;
    }
    void loadBriefs(user.uid);
  }, [authReady, user, loadBriefs]);

  const handleLoadSamples = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const created = await seedSampleBriefsForUser(user.uid);
      setBriefs((prev) => [...created, ...prev]);
      showToast('Loaded 3 sample projects to your workspace.');
    } catch (err) {
      console.error(err);
      showToast('Unable to load sample projects.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleDuplicate = async (brief: BriefDocument) => {
    if (!user) return;
    try {
      const clone = await duplicateBrief(brief, user.uid);
      setBriefs((prev) => [clone, ...prev]);
      showToast(`Duplicated "${brief.title}"`);
    } catch (err) {
      console.error(err);
      showToast('Could not duplicate brief.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBrief(deleteTarget);
      setBriefs((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      showToast('Could not delete brief.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Live KPI metrics
  const kpis = useMemo(() => {
    const total = briefs.length;
    const avgScore =
      total === 0
        ? 0
        : Math.round(briefs.reduce((sum, b) => sum + b.readinessScore, 0) / total);
    const openGaps = briefs.reduce(
      (sum, b) => sum + b.gapQuestions.filter((q) => !q.answered).length,
      0
    );
    const approved = briefs.filter((b) => b.status === 'approved').length;
    return { total, avgScore, openGaps, approved };
  }, [briefs]);

  // Filtered and sorted briefs
  const visibleBriefs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = briefs.filter((b) => {
      if (activeFilter !== 'all' && b.status !== activeFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.projectType.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    if (sortBy === 'highest') {
      sorted.sort((a, b) => b.readinessScore - a.readinessScore);
    } else if (sortBy === 'lowest') {
      sorted.sort((a, b) => a.readinessScore - b.readinessScore);
    } else {
      sorted.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }
    return sorted;
  }, [briefs, searchQuery, activeFilter, sortBy]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Your cloud-synced brief workspace
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
          Sign in with Google to save project briefs, track version history snapshots, publish client approval links, and sync preferences across devices.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={signingIn}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Continue with Google'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/new')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 rounded-lg transition-colors cursor-pointer"
          >
            Try Intake Parser First
          </button>
        </div>
      </div>
    );
  }

  const filterTabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'draft', label: 'Draft' },
    { key: 'needs_review', label: 'Needs Review' },
    { key: 'ready', label: 'Ready' },
    { key: 'approved', label: 'Approved' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Project Workspace
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage scope-locked briefs, open gap alerts, and client approvals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {briefs.length === 0 && (
            <button
              type="button"
              onClick={() => void handleLoadSamples()}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              {seeding ? 'Loading...' : 'Load 3 Sample Projects'}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/new')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            New Brief
          </button>
        </div>
      </div>

      {/* Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Briefs', value: kpis.total, accent: '' },
          { label: 'Avg Readiness', value: `${kpis.avgScore}`, suffix: '/100', accent: '' },
          {
            label: 'Open Gap Questions',
            value: kpis.openGaps,
            accent: kpis.openGaps > 0 ? 'text-amber-700 dark:text-amber-400' : '',
          },
          {
            label: 'Approved Projects',
            value: kpis.approved,
            accent: kpis.approved > 0 ? 'text-emerald-700 dark:text-emerald-400' : '',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </p>
            <p
              className={`mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 ${kpi.accent}`}
            >
              {kpi.value}
              {kpi.suffix && (
                <span className="text-xs font-normal text-slate-400 ml-0.5">
                  {kpi.suffix}
                </span>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg self-start">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeFilter === tab.key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, client, or type..."
              aria-label="Search briefs"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort briefs"
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <option value="updated">Sort: Last Updated</option>
            <option value="highest">Sort: Highest Score</option>
            <option value="lowest">Sort: Lowest Score</option>
          </select>
        </div>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : briefs.length === 0 ? (
        <div className="p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center">
          <FolderOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            No briefs in your workspace yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Load the three realistic demo briefs (*CarePlus*, *KalaCraft*, *PulseTrack*) to explore the full workflow right away, or paste your own client note.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleLoadSamples()}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            >
              {seeding ? 'Loading Samples...' : 'Load 3 Sample Projects'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/new')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              Create First Brief
            </button>
          </div>
        </div>
      ) : visibleBriefs.length === 0 ? (
        <div className="p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No briefs match your current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="mt-3 px-4 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-lg transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleBriefs.map((brief) => {
            const openGaps = brief.gapQuestions.filter((q) => !q.answered).length;
            return (
              <div
                key={brief.id}
                className="flex flex-col justify-between p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/brief/${brief.id}`)}
                        className="text-left font-display text-base font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-2 cursor-pointer"
                      >
                        {brief.title}
                      </button>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {brief.clientName || 'Client TBD'} · {brief.projectType}
                      </p>
                    </div>
                    <ReadinessGauge score={brief.readinessScore} size="sm" />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${STATUS_TEXT_COLOR[brief.status]}`}>
                      {STATUS_LABELS[brief.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {openGaps === 0 ? 'No open gaps' : `${openGaps} open gap${openGaps === 1 ? '' : 's'}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatRelativeTime(brief.updatedAt)}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/brief/${brief.id}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 cursor-pointer"
                  >
                    Open Brief
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(brief)}
                      aria-label={`Duplicate ${brief.title}`}
                      title="Duplicate brief"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(brief)}
                      aria-label={`Delete ${brief.title}`}
                      title="Delete brief"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project Brief?"
        subtitle="This removes the brief, its version snapshots, and any published share link."
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to permanently delete{' '}
          <strong className="text-slate-900 dark:text-slate-100">
            {deleteTarget?.title}
          </strong>
          ?
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmDelete()}
            disabled={deleting}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
