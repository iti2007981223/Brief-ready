import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageSquarePlus,
  Printer,
} from 'lucide-react';
import { BriefReadyMark } from '../components/Logo';
import { Modal } from '../components/Modal';
import { useApp } from '../contexts/AppContext';
import {
  getSharedBriefById,
  submitClientResponse,
} from '../lib/firestoreService';
import { useRouter } from '../lib/router';
import type { SharedBrief } from '../lib/types';

export function ClientSharePage({ shareId }: { shareId: string }) {
  const { navigate } = useRouter();
  const { showToast } = useApp();

  const [brief, setBrief] = useState<SharedBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [approveOpen, setApproveOpen] = useState(false);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedType, setSubmittedType] = useState<'approve' | 'request_revision' | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    (async () => {
      try {
        const fetched = await getSharedBriefById(shareId);
        if (cancelled) return;
        if (!fetched) {
          setNotFound(true);
        } else {
          setBrief(fetched);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  const handleSubmit = async (type: 'approve' | 'request_revision') => {
    if (!authorName.trim()) {
      showToast('Please enter your name before submitting.', 'error');
      return;
    }
    if (type === 'request_revision' && !note.trim()) {
      showToast('Please include a short note describing the revision needed.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitClientResponse(shareId, {
        type,
        authorName: authorName.trim(),
        note: note.trim(),
      });
      setSubmittedType(type);
      if (type === 'approve' && brief) {
        setBrief({
          ...brief,
          status: 'approved',
          hasApproval: true,
          approvalName: authorName.trim(),
          approvalNote: note.trim(),
          approvalAt: new Date().toISOString(),
        });
      }
      setApproveOpen(false);
      setReviseOpen(false);
      setAuthorName('');
      setNote('');
      showToast(
        type === 'approve'
          ? 'Brief approved! Your sign-off has been recorded.'
          : 'Revision note sent to the project team.'
      );
    } catch (err) {
      console.error(err);
      showToast('Could not submit your response. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] p-6 sm:p-10">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound || !brief) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Share link not found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            This client approval link may have been removed or entered incorrectly.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Go to BriefReady
          </button>
        </div>
      </div>
    );
  }

  const included = brief.deliverables.filter((d) => d.included);
  const excluded = [
    ...brief.outOfScope,
    ...brief.deliverables.filter((d) => !d.included).map((d) => d.title),
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6 print-container">
        {/* Clean Brand Header */}
        <header className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center gap-2.5">
            <BriefReadyMark className="w-6 h-6" />
            <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              BriefReady Client Review
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Save PDF
            </button>
          </div>
        </header>

        {/* Document Card */}
        <main className="print-section bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="space-y-2 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {brief.clientName || 'Client Project'} · {brief.projectType}
              </p>
              <span
                className={`text-xs font-semibold ${
                  brief.hasApproval
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-indigo-700 dark:text-indigo-400'
                }`}
              >
                {brief.hasApproval ? 'Approved' : 'Awaiting Approval'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              {brief.title}
            </h1>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                <strong className="text-slate-900 dark:text-slate-200">Budget:</strong>{' '}
                {brief.budgetRange}
              </span>
              <span>
                <strong className="text-slate-900 dark:text-slate-200">Target Timeline:</strong>{' '}
                {brief.deadline}
              </span>
            </div>
          </div>

          {brief.hasApproval && (
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 dark:text-emerald-200 space-y-0.5">
                <p className="font-semibold">
                  Approved by {brief.approvalName}
                </p>
                <p className="opacity-80">
                  {new Date(brief.approvalAt).toLocaleString()}
                </p>
                {brief.approvalNote && <p className="mt-1">&ldquo;{brief.approvalNote}&rdquo;</p>}
              </div>
            </div>
          )}

          {submittedType === 'request_revision' && (
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
              Revision request recorded. The project team will review your feedback and update this brief.
            </div>
          )}

          <section className="space-y-2">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Executive Summary
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {brief.executiveSummary}
            </p>
          </section>

          {brief.goals.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Project Goals
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                {brief.goals.map((g, idx) => (
                  <li key={`${idx}-${g.slice(0, 10)}`}>{g}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              In-Scope Deliverables
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {included.map((d) => (
                <div key={d.id} className="print-row p-3.5 bg-slate-50/50 dark:bg-slate-950/30">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {d.title}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                      {d.owner}
                    </span>
                  </div>
                  {d.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {d.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {excluded.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Explicitly Out of Scope
              </h2>
              <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400 list-disc list-inside">
                {excluded.map((item, idx) => (
                  <li key={`${idx}-${item.slice(0, 10)}`}>{item}</li>
                ))}
              </ul>
            </section>
          )}

          {brief.milestones.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Milestone Schedule
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Phase</th>
                      <th className="py-2 pr-3 font-semibold">Target Window</th>
                      <th className="py-2 font-semibold">Expected Output</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {brief.milestones.map((m) => (
                      <tr key={m.id} className="print-row">
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {m.phase}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {m.targetWindow}
                        </td>
                        <td className="py-2.5 text-slate-600 dark:text-slate-300">
                          {m.output}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {brief.openQuestions.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Open Questions Requiring Confirmation
              </h2>
              <ol className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
                {brief.openQuestions.map((q) => (
                  <li key={q.id}>{q.question}</li>
                ))}
              </ol>
            </section>
          )}

          {/* Action Bar */}
          <div className="no-print pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Confirm scope accuracy to lock kickoff, or send a revision note.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthorName('');
                  setNote('');
                  setReviseOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Request Revision
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthorName('');
                  setNote('');
                  setApproveOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {brief.hasApproval ? 'Update Approval' : 'Approve Brief'}
              </button>
            </div>
          </div>
        </main>

        <footer className="no-print text-center text-[11px] text-slate-400">
          Prepared with BriefReady · Sanitized client view
        </footer>
        <div className="print-only-footer">
          Generated by BriefReady · {new Date().toLocaleDateString()}
        </div>
      </div>

      {/* Approve Modal */}
      <Modal
        isOpen={approveOpen}
        onClose={() => setApproveOpen(false)}
        title="Approve Project Brief"
        subtitle="Your sign-off is timestamped and synced back to the project team."
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Optional Note
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Any quick kickoff note or confirmation..."
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setApproveOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit('approve')}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Confirm Approval'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Request Revision Modal */}
      <Modal
        isOpen={reviseOpen}
        onClose={() => setReviseOpen(false)}
        title="Request Revision"
        subtitle="Your note will be added directly to the project team's gap checklist."
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Your Name *
            </label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Rohan Mehta"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Requested Changes *
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Describe what needs adjustment (budget, timeline, deliverables)..."
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviseOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit('request_revision')}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send Revision Note'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
