import { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { IntakeDropzone } from '../components/IntakeDropzone';
import { useApp } from '../contexts/AppContext';
import {
  MAX_RAW_INPUT_LENGTH,
  MIN_RAW_INPUT_LENGTH,
  runDeterministicExtraction,
} from '../lib/extractor';
import { createBrief } from '../lib/firestoreService';
import { useRouter } from '../lib/router';
import { SAMPLE_INPUTS } from '../lib/sampleData';
import type { ExtractionStrictness } from '../lib/types';

const EXTRACTION_STEPS = [
  'Parsing intent & entities',
  'Mapping deliverables & ownership',
  'Checking out-of-scope traps & risks',
  'Calculating readiness score',
];

export function NewBriefPage() {
  const { navigate } = useRouter();
  const { user, setGuestPreviewBrief, showToast } = useApp();

  const [rawInput, setRawInput] = useState('');
  const [clientName, setClientName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [strictness, setStrictness] = useState<ExtractionStrictness>('balanced');
  const [error, setError] = useState<string | null>(null);
  const [extractingStep, setExtractingStep] = useState<number | null>(null);

  const loadSample = (key: string) => {
    const sample = SAMPLE_INPUTS.find((s) => s.key === key);
    if (!sample) return;
    setRawInput(sample.rawInput);
    setClientName(sample.clientName);
    setProjectTitle(sample.projectTitle);
    setError(null);
    showToast(`Loaded "${sample.label}" sample note`, 'info');
  };

  const handleGenerate = async () => {
    setError(null);
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setError('Paste client notes, an email, or upload a .txt / .md / .eml file first.');
      return;
    }
    if (trimmed.length < MIN_RAW_INPUT_LENGTH) {
      setError(`Please enter at least ${MIN_RAW_INPUT_LENGTH} characters so the parser has enough context.`);
      return;
    }
    if (trimmed.length > MAX_RAW_INPUT_LENGTH) {
      setError(`Input exceeds the ${MAX_RAW_INPUT_LENGTH.toLocaleString()} character limit.`);
      return;
    }

    // Crisp multi-step progress indication while deterministic extraction runs locally
    setExtractingStep(0);
    await new Promise((r) => setTimeout(r, 150));
    setExtractingStep(1);
    await new Promise((r) => setTimeout(r, 150));
    setExtractingStep(2);
    await new Promise((r) => setTimeout(r, 150));
    setExtractingStep(3);

    const { brief, processingTimeMs } = runDeterministicExtraction(trimmed, {
      ownerId: user?.uid ?? 'demo-preview',
      clientName: clientName.trim() || undefined,
      projectTitle: projectTitle.trim() || undefined,
      strictness,
    });

    await new Promise((r) => setTimeout(r, 160));

    if (user) {
      try {
        const saved = await createBrief(brief);
        setExtractingStep(null);
        showToast(`Brief created in ${processingTimeMs}ms and synced to cloud.`);
        navigate(`/brief/${saved.id}`);
      } catch (err) {
        console.error(err);
        setExtractingStep(null);
        setError('Could not save the brief to cloud storage. Please try again.');
      }
    } else {
      brief.id = 'preview';
      setGuestPreviewBrief(brief);
      setExtractingStep(null);
      showToast(`Parsed locally in ${processingTimeMs}ms. Sign in anytime to save to cloud.`);
      navigate('/brief/preview');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Smart Intake Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Paste unstructured client emails, WhatsApp messages, or transcripts. Parsed 100% locally with zero AI API calls.
        </p>
      </div>

      {/* One-Click Sample Loaders */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          One-click sample notes
        </p>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_INPUTS.map((sample) => (
            <button
              key={sample.key}
              type="button"
              onClick={() => loadSample(sample.key)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-lg text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Editor Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="raw-client-notes"
              className="text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Raw Client Input
            </label>
            <span
              className={`font-mono text-xs tabular-nums ${
                rawInput.length > MAX_RAW_INPUT_LENGTH
                  ? 'text-red-600 dark:text-red-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {rawInput.length.toLocaleString()} / {MAX_RAW_INPUT_LENGTH.toLocaleString()} chars
            </span>
          </div>
          <textarea
            id="raw-client-notes"
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              if (error) setError(null);
            }}
            rows={10}
            placeholder="Paste messy discovery call notes, WhatsApp messages, emails, or requirements here..."
            className="w-full p-4 font-mono text-sm leading-relaxed bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 resize-y"
          />
        </div>

        <IntakeDropzone
          onFileTextLoaded={(text, name) => {
            setRawInput(text.slice(0, MAX_RAW_INPUT_LENGTH));
            setError(null);
            showToast(`Loaded text from ${name}`);
          }}
        />

        {/* Metadata Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-1.5">
            <label
              htmlFor="meta-client"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Client Name (optional)
            </label>
            <input
              id="meta-client"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. CarePlus Health"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="meta-title"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Project Title (optional)
            </label>
            <input
              id="meta-title"
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g. Clinic Booking App"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Extraction Strictness
            </span>
            <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setStrictness('balanced')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  strictness === 'balanced'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Balanced
              </button>
              <button
                type="button"
                onClick={() => setStrictness('strict')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  strictness === 'strict'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Strict
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Progress Indicator */}
        {extractingStep !== null && (
          <div className="p-4 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 space-y-2">
            {EXTRACTION_STEPS.map((label, idx) => {
              const done = idx < extractingStep;
              const active = idx === extractingStep;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 text-xs font-medium ${
                    done
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : active
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-current shrink-0" />
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user
              ? 'New briefs save automatically to your cloud workspace with an initial snapshot.'
              : 'Preview mode active — sign in anytime after extraction to save to your cloud account.'}
          </p>
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={extractingStep !== null}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {extractingStep !== null ? 'Extracting...' : 'Generate Project Brief'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
