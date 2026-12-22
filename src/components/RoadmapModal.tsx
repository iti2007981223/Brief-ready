import { ArrowRight, GitCompare, Mic, Send } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { Modal } from './Modal';

const ROADMAP_ITEMS = [
  {
    phase: 'Round 3 · Track A',
    title: 'Live Audio & Call Transcript Ingestion',
    description:
      'Direct upload of Zoom and Google Meet recordings with automatic speech-to-text transcription and speaker diarization that separates client requests from agency promises.',
    impact: 'Eliminates manual post-call note cleanup while preserving who promised what.',
    Icon: Mic,
  },
  {
    phase: 'Round 3 · Track B',
    title: 'Real-Time Collaborative Approval & Diff Tracking',
    description:
      'Multi-user live editing workspace with line-by-line scope-change diffs and immutable signed-brief audit snapshots for agencies and legal reviewers.',
    impact: 'Prevents mid-sprint scope disputes by locking exact revision baselines.',
    Icon: GitCompare,
  },
  {
    phase: 'Round 3 · Track C',
    title: 'Direct PM Tool & Invoice Sync',
    description:
      'One-click push of approved deliverables and milestone windows directly into Linear, Notion, Jira, or starter invoice draft schedules.',
    impact: 'Moves signed briefs straight into delivery execution in seconds.',
    Icon: Send,
  },
];

export function RoadmapModal() {
  const { roadmapOpen, setRoadmapOpen, setWalkthroughOpen, setWalkthroughStep } = useApp();

  return (
    <Modal
      isOpen={roadmapOpen}
      onClose={() => setRoadmapOpen(false)}
      title="Round 3 Strategic Roadmap"
      subtitle="Three committed platform upgrades following the Round 2 MVP release"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {ROADMAP_ITEMS.map(({ phase, title, description, impact, Icon }) => (
            <div key={title} className="p-5 bg-white dark:bg-slate-900 flex gap-4">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {phase}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {description}
                </p>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 pt-0.5">
                  Outcome: {impact}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Want to walk through what ships today?
          </p>
          <button
            type="button"
            onClick={() => {
              setRoadmapOpen(false);
              setWalkthroughStep(0);
              setWalkthroughOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
          >
            Open 60-Second Guide
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
