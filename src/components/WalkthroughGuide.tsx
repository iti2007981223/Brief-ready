import { ArrowLeft, ArrowRight, Play, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { runDeterministicExtraction } from '../lib/extractor';
import { useRouter } from '../lib/router';
import { SAMPLE_INPUTS } from '../lib/sampleData';

interface WalkthroughStepConfig {
  time: string;
  title: string;
  description: string;
  actionLabel: string;
}

const STEPS: WalkthroughStepConfig[] = [
  {
    time: '0:00 – 0:15',
    title: 'Show the Pain',
    description:
      'Toggle between the raw client WhatsApp dump and the structured BriefReady output on the landing page preview.',
    actionLabel: 'Open Before / After Preview',
  },
  {
    time: '0:15 – 0:30',
    title: 'Live Transformation',
    description:
      'Open Smart Intake Studio, load the CarePlus Clinic sample note, and run deterministic extraction with zero API calls.',
    actionLabel: 'Go to Intake Studio',
  },
  {
    time: '0:30 – 0:45',
    title: 'Fix a Gap Live',
    description:
      'Inspect the flagged missing budget, ASAP risk, and 5 gap alerts. Answer 2 questions and watch the Readiness Ring jump in real time.',
    actionLabel: 'Open CarePlus Live Brief',
  },
  {
    time: '0:45 – 0:60',
    title: 'Close the Loop',
    description:
      'Open Export / Share to copy the follow-up email or publish a clean client approval link, then review the workspace KPIs.',
    actionLabel: 'Open Workspace Dashboard',
  },
];

export function WalkthroughGuide() {
  const { route, navigate } = useRouter();
  const {
    walkthroughOpen,
    setWalkthroughOpen,
    walkthroughStep,
    setWalkthroughStep,
    setGuestPreviewBrief,
    showToast,
  } = useApp();

  if (!walkthroughOpen || route.page === 'share') return null;

  const currentIdx = Math.max(0, Math.min(STEPS.length - 1, walkthroughStep));
  const step = STEPS[currentIdx];

  const handleRunStepAction = () => {
    if (currentIdx === 0) {
      if (route.page !== 'landing') {
        navigate('/');
        window.setTimeout(() => {
          document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (currentIdx === 1) {
      navigate('/new');
      return;
    }

    if (currentIdx === 2) {
      const sample = SAMPLE_INPUTS[0]; // CarePlus Clinic Booking App
      const { brief, processingTimeMs } = runDeterministicExtraction(sample.rawInput, {
        ownerId: 'demo-preview',
        clientName: sample.clientName,
        projectTitle: sample.projectTitle,
        strictness: 'balanced',
      });
      setGuestPreviewBrief(brief);
      showToast(`Parsed CarePlus sample in ${processingTimeMs}ms`, 'info');
      navigate('/brief/preview');
      return;
    }

    navigate('/dashboard');
  };

  return (
    <aside
      aria-label="60-second demo walkthrough guide"
      className="no-print fixed bottom-5 left-5 z-50 w-[min(360px,calc(100vw-2.5rem))] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden animate-fade-slide"
    >
      {/* Top Progress Strip */}
      <div className="flex gap-1 px-4 pt-3.5 pb-1">
        {STEPS.map((s, idx) => (
          <button
            key={s.time}
            type="button"
            onClick={() => setWalkthroughStep(idx)}
            aria-label={`Jump to step ${idx + 1}: ${s.title}`}
            className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
              idx <= currentIdx
                ? 'bg-indigo-600 dark:bg-indigo-500'
                : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>

      <div className="px-4 py-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
              <Play className="w-3 h-3" />
              <span>
                Step {currentIdx + 1}/4 · {step.time}
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setWalkthroughOpen(false)}
            aria-label="Close walkthrough guide"
            className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {step.description}
        </p>

        <button
          type="button"
          onClick={handleRunStepAction}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
        >
          {step.actionLabel}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setWalkthroughStep(Math.max(0, currentIdx - 1))}
            disabled={currentIdx === 0}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Previous
          </button>

          {currentIdx < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setWalkthroughStep(currentIdx + 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
            >
              Next Step
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setWalkthroughOpen(false)}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Finish Guide
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
