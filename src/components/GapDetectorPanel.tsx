import { useState } from 'react';
import { Check, Copy, Plus } from 'lucide-react';
import type { GapCategory, GapQuestion } from '../lib/types';

interface GapDetectorPanelProps {
  questions: GapQuestion[];
  onAnswer: (id: string, answer: string) => void;
  onReopen: (id: string) => void;
  onAddQuestion: (category: GapCategory, question: string) => void;
  onCopyEmail: () => void;
}

const CATEGORY_CLASS: Record<GapCategory, string> = {
  budget: 'text-red-700 dark:text-red-400',
  timeline: 'text-amber-700 dark:text-amber-400',
  scope: 'text-indigo-700 dark:text-indigo-400',
  tech: 'text-sky-700 dark:text-sky-400',
  brand: 'text-fuchsia-700 dark:text-fuchsia-400',
  stakeholders: 'text-emerald-700 dark:text-emerald-400',
};

export function GapDetectorPanel({
  questions,
  onAnswer,
  onReopen,
  onAddQuestion,
  onCopyEmail,
}: GapDetectorPanelProps) {
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [newCategory, setNewCategory] = useState<GapCategory>('scope');
  const [newText, setNewText] = useState('');

  const unanswered = questions.filter((q) => !q.answered);
  const answered = questions.filter((q) => q.answered);

  const submitAnswer = (id: string) => {
    const val = (draftAnswers[id] ?? '').trim() || 'Confirmed with client';
    onAnswer(id, val);
    setDraftAnswers((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAdd = () => {
    const cleaned = newText.trim();
    if (!cleaned) return;
    onAddQuestion(newCategory, cleaned);
    setNewText('');
    setShowAdd(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Gap Detector
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {unanswered.length} unanswered · {answered.length} resolved
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {showAdd && (
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as GapCategory)}
            aria-label="Gap question category"
            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200"
          >
            <option value="budget">Budget</option>
            <option value="timeline">Timeline</option>
            <option value="scope">Scope</option>
            <option value="tech">Tech</option>
            <option value="brand">Brand</option>
            <option value="stakeholders">Stakeholders</option>
          </select>
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            placeholder="Question for client..."
            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer"
            >
              Add Question
            </button>
          </div>
        </div>
      )}

      {/* Unanswered Group */}
      <div className="space-y-3">
        {unanswered.length === 0 ? (
          <div className="py-4 px-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>All client clarification questions are answered.</span>
          </div>
        ) : (
          unanswered.map((q) => (
            <div
              key={q.id}
              className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-semibold uppercase tracking-wider ${CATEGORY_CLASS[q.category]}`}>
                  {q.category}
                </span>
                <span className="text-slate-400">Open</span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                {q.question}
              </p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={draftAnswers[q.id] ?? ''}
                  onChange={(e) =>
                    setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitAnswer(q.id);
                  }}
                  placeholder="Type answer & press Enter..."
                  aria-label={`Answer for: ${q.question}`}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => submitAnswer(q.id)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Answered Group */}
      {answered.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Resolved ({answered.length})
          </p>
          {answered.map((q) => (
            <div
              key={q.id}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-xs space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-slate-500 dark:text-slate-400 line-through">
                  {q.question}
                </p>
                <button
                  type="button"
                  onClick={() => onReopen(q.id)}
                  className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reopen
                </button>
              </div>
              <p className="text-slate-800 dark:text-slate-200 font-medium">
                {q.answer}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Copy Follow-Up Email Button */}
      <button
        type="button"
        onClick={onCopyEmail}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-950 rounded-lg transition-colors cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5" />
        Copy Follow-Up Email
      </button>
    </div>
  );
}
