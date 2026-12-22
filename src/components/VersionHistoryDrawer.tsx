import { useCallback, useEffect, useState } from 'react';
import { Clock, History, RotateCcw, Save, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatRelativeTime } from '../lib/exportUtils';
import {
  listBriefVersions,
  restoreBriefVersion,
  saveBriefVersion,
} from '../lib/firestoreService';
import type { BriefDocument, BriefVersion } from '../lib/types';

interface VersionHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  brief: BriefDocument;
  isPreview: boolean;
  onRestored: (restored: BriefDocument) => void;
}

export function VersionHistoryDrawer({
  isOpen,
  onClose,
  brief,
  isPreview,
  onRestored,
}: VersionHistoryDrawerProps) {
  const { showToast, user } = useApp();
  const [versions, setVersions] = useState<BriefVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  // Local in-memory snapshots when testing in guest preview mode
  const [localSnapshots, setLocalSnapshots] = useState<BriefVersion[]>([]);

  const loadVersions = useCallback(async () => {
    if (isPreview || !user) return;
    setLoading(true);
    try {
      const items = await listBriefVersions(brief.id, user.uid);
      setVersions(items);
    } catch (err) {
      console.error(err);
      showToast('Could not load version history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [brief.id, isPreview, user, showToast]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isPreview && user) {
      void loadVersions();
    }
  }, [isOpen, isPreview, user, loadVersions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeList = isPreview ? localSnapshots : versions;

  const handleSaveSnapshot = async () => {
    const snapLabel = label.trim() || `Snapshot ${activeList.length + 1}`;
    setSaving(true);
    try {
      if (isPreview || !user) {
        const snap: BriefVersion = {
          id: `local-${Date.now()}`,
          briefId: brief.id,
          ownerId: 'demo-preview',
          label: snapLabel,
          readinessScore: brief.readinessScore,
          title: brief.title,
          clientName: brief.clientName,
          projectType: brief.projectType,
          status: brief.status,
          executiveSummary: brief.executiveSummary,
          goals: [...brief.goals],
          targetAudience: brief.targetAudience,
          budgetRange: brief.budgetRange,
          deadline: brief.deadline,
          deliverables: brief.deliverables.map((d) => ({ ...d })),
          outOfScope: [...brief.outOfScope],
          milestones: brief.milestones.map((m) => ({ ...m })),
          risks: brief.risks.map((r) => ({ ...r })),
          gapQuestions: brief.gapQuestions.map((g) => ({ ...g })),
          createdAt: new Date().toISOString(),
        };
        setLocalSnapshots((prev) => [snap, ...prev]);
        setLabel('');
        showToast(`Saved local snapshot "${snapLabel}"`);
      } else {
        const created = await saveBriefVersion(brief, snapLabel);
        setVersions((prev) => [created, ...prev]);
        setLabel('');
        showToast(`Saved snapshot "${snapLabel}" to cloud`);
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to save snapshot.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (ver: BriefVersion) => {
    setRestoringId(ver.id);
    try {
      if (isPreview || !user) {
        const restored: BriefDocument = {
          ...brief,
          title: ver.title,
          clientName: ver.clientName,
          projectType: ver.projectType,
          status: ver.status,
          readinessScore: ver.readinessScore,
          executiveSummary: ver.executiveSummary,
          goals: [...ver.goals],
          targetAudience: ver.targetAudience,
          budgetRange: ver.budgetRange,
          deadline: ver.deadline,
          deliverables: ver.deliverables.map((d) => ({ ...d })),
          outOfScope: [...ver.outOfScope],
          milestones: ver.milestones.map((m) => ({ ...m })),
          risks: ver.risks.map((r) => ({ ...r })),
          gapQuestions: ver.gapQuestions.map((g) => ({ ...g })),
          updatedAt: new Date().toISOString(),
        };
        onRestored(restored);
        showToast(`Restored "${ver.label}"`);
      } else {
        const restored = await restoreBriefVersion(brief, ver);
        onRestored(restored);
        await loadVersions();
        showToast(`Restored "${ver.label}" (auto-backup created)`);
      }
    } catch (err) {
      console.error(err);
      showToast('Could not restore snapshot.', 'error');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="animate-fade-slide w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Version History & Snapshots
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Save New Snapshot */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
          <label
            htmlFor="snapshot-label"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Capture current state before major edits
          </label>
          <div className="flex gap-2">
            <input
              id="snapshot-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveSnapshot();
              }}
              placeholder="e.g. Pre-client review"
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => void handleSaveSnapshot()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Snapshot'}
            </button>
          </div>
        </div>

        {/* Snapshot List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : activeList.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Clock className="w-7 h-7 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                No snapshots saved yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Save a snapshot above to create a one-click restore point.
              </p>
            </div>
          ) : (
            activeList.map((ver) => {
              const delta = ver.readinessScore - brief.readinessScore;
              return (
                <div
                  key={ver.id}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {ver.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {formatRelativeTime(ver.createdAt)} · {ver.deliverables.length} items · {ver.milestones.length} phases
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {ver.readinessScore}/100
                      </span>
                      {delta !== 0 && (
                        <span
                          className={`block font-mono text-[10px] tabular-nums ${
                            delta > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta} vs live
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => void handleRestore(ver)}
                      disabled={restoringId === ver.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {restoringId === ver.id ? 'Restoring...' : 'Restore Snapshot'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
