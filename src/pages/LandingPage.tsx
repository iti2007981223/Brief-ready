import { useState } from 'react';
import {
  ArrowRight,
  Check,
  FileDown,
  FileSearch,
  Gauge,
  Link2,
  Mail,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { runDeterministicExtraction } from '../lib/extractor';
import { useRouter } from '../lib/router';
import { SAMPLE_INPUTS } from '../lib/sampleData';

export function LandingPage() {
  const { navigate } = useRouter();
  const { setGuestPreviewBrief, setWalkthroughOpen, setWalkthroughStep, setRoadmapOpen, showToast } =
    useApp();
  const [previewMode, setPreviewMode] = useState<'raw' | 'structured'>('raw');

  const handleTryLiveDemo = () => {
    const sample = SAMPLE_INPUTS[1]; // KalaCraft discovery email
    const { brief, processingTimeMs } = runDeterministicExtraction(sample.rawInput, {
      ownerId: 'demo-preview',
      clientName: sample.clientName,
      projectTitle: sample.projectTitle,
      strictness: 'balanced',
    });
    brief.id = 'preview';
    setGuestPreviewBrief(brief);
    showToast(`Parsed live demo in ${processingTimeMs}ms (local engine)`);
    navigate('/brief/preview');
  };

  const features = [
    {
      icon: Gauge,
      title: 'Live Readiness Scoring',
      description:
        'Dynamic 0–100 rubric tracking summary, budget, deadline, scope boundaries, milestones, and resolved gaps in real time.',
      span: 'md:col-span-2',
    },
    {
      icon: ShieldCheck,
      title: 'Out-of-Scope Guardrails',
      description:
        'Explicitly separate Phase 1 deliverables from Phase 2 wishlists before signing off on fixed quotes.',
      span: 'md:col-span-1',
    },
    {
      icon: ShieldAlert,
      title: 'Scope-Creep Risk Radar',
      description:
        'Flags vague timelines, open-ended asks, missing budgets, and benchmark traps with ready-to-edit mitigations.',
      span: 'md:col-span-1',
    },
    {
      icon: Mail,
      title: 'Auto Gap Follow-Up Email',
      description:
        'Compiles only unanswered clarification questions into a polite, ready-to-send client email in one click.',
      span: 'md:col-span-1',
    },
    {
      icon: FileDown,
      title: 'Executive PDF, Markdown & JSON',
      description:
        'Zero-dependency print stylesheet, GitHub-Flavored Markdown tables, and round-trip JSON downloads.',
      span: 'md:col-span-1',
    },
    {
      icon: Link2,
      title: 'Client Share & Approval Portal',
      description:
        'Publish a distraction-free read-only snapshot stripped of internal risk notes so clients can approve or request revisions.',
      span: 'md:col-span-2',
    },
  ];

  return (
    <div className="bg-slate-50 dark:bg-[#0B1120]">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-5 pt-14 pb-16 md:pt-20 md:pb-24">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 tracking-wide mb-4">
            Deterministic extraction · Cloud-synced workspaces · Client approval links
          </p>
          <h1
            className="font-display text-4xl sm:text-5xl md:text-[3.5rem] font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Turn messy client notes into scope-locked briefs in 60 seconds.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Paste WhatsApp messages, discovery emails, or transcripts. BriefReady structures deliverables, flags scope-creep risks, scores brief readiness from 0 to 100, and gives clients one clean link to approve.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleTryLiveDemo}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Try Live Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setWalkthroughStep(0);
                setWalkthroughOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              60-second walkthrough
            </button>
          </div>
        </div>

        {/* Before / After Interactive Preview */}
        <div id="preview" className="mt-14 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Interactive Before & After Preview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                CarePlus Clinic Booking App · Real WhatsApp intake transformed locally in under 10ms
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Preview mode"
              className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={previewMode === 'raw'}
                onClick={() => setPreviewMode('raw')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  previewMode === 'raw'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Raw WhatsApp Mess
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={previewMode === 'structured'}
                onClick={() => setPreviewMode('structured')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  previewMode === 'structured'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Structured Brief Output
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {previewMode === 'raw' ? (
              <div key="raw" className="animate-fade-slide p-6 sm:p-8">
                <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <span>Source: WhatsApp message · CarePlus Health</span>
                  <span className="font-mono tabular-nums">395 chars · Unstructured</span>
                </div>
                <p className="font-mono text-sm leading-7 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {SAMPLE_INPUTS[0].rawInput}
                </p>
                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                    Detected issues: Missing budget · Vague ASAP deadline · Practo benchmark trap
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('structured')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 cursor-pointer"
                  >
                    See structured output
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div key="structured" className="animate-fade-slide p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      CarePlus Clinic Booking App
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      CarePlus Health · Mobile MVP · Draft · 5 open gaps flagged
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                      48
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                      / 100 readiness
                    </span>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Extracted Deliverables
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {[
                        'Appointment booking flow',
                        'Doctors directory & direct call',
                        'Google Maps & WhatsApp link',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Risk Radar
                    </h4>
                    <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                      <li>
                        <span className="font-semibold text-red-700 dark:text-red-400">High</span>
                        {' · '}Missing budget ceiling (&ldquo;flexible&rdquo;)
                      </li>
                      <li>
                        <span className="font-semibold text-red-700 dark:text-red-400">High</span>
                        {' · '}Practo-level expectation vs. MVP window
                      </li>
                      <li>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">Medium</span>
                        {' · '}ASAP / next month launch without buffer
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Auto-Generated Gap Questions
                    </h4>
                    <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-decimal list-inside">
                      <li>What is your approved budget range?</li>
                      <li>What is the exact branch opening date?</li>
                      <li>Are online payments in v1 or Phase 2?</li>
                    </ol>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <section
        id="workflow"
        className="scroll-mt-20 border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60"
      >
        <div className="max-w-6xl mx-auto px-5 py-16">
          <div className="grid md:grid-cols-3 gap-10 md:gap-8">
            {[
              {
                num: '01',
                icon: FileSearch,
                title: 'Paste Notes or Upload File',
                body: 'Drop raw emails, Slack threads, WhatsApp dumps, or .txt/.md/.eml transcripts into the intake studio.',
              },
              {
                num: '02',
                icon: ShieldAlert,
                title: 'Extract Scope & Flag Gaps',
                body: 'The deterministic local engine maps budgets, deadlines, deliverables, out-of-scope traps, and risk alerts in milliseconds.',
              },
              {
                num: '03',
                icon: Link2,
                title: 'Review, Share & Lock Approval',
                body: 'Close gap questions, save version snapshots, export Markdown or PDF, and send clients a clean approval link.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-3">
                <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {step.num}
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Matrix */}
      <section id="features" className="scroll-mt-20 max-w-6xl mx-auto px-5 py-20">
        <div className="max-w-2xl mb-10">
          <h2
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            style={{ textWrap: 'balance' }}
          >
            Built to stop scope creep before kickoff.
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Every section, score, snapshot, and client action stays synchronized across your account.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`${feat.span} p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 rounded-xl transition-colors`}
              >
                <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-4" />
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-16 pt-10 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Ready to test with a real discovery note?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Open the workspace with 3 sample projects, or inspect the committed Round 3 roadmap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRoadmapOpen(true)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Round 3 Roadmap
            </button>
            <button
              type="button"
              onClick={() => navigate('/new')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Intake Studio
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
