import { useState } from 'react';
import {
  Check,
  Code2,
  ExternalLink,
  FileDown,
  Link2,
  Printer,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  copyToClipboard,
  downloadTextFile,
  generateMarkdown,
  slugifyFilename,
} from '../lib/exportUtils';
import { publishSharedBrief } from '../lib/firestoreService';
import { useRouter } from '../lib/router';
import type { BriefDocument } from '../lib/types';
import { Modal } from './Modal';

interface ExportModalProps {
  brief: BriefDocument;
  isOpen: boolean;
  onClose: () => void;
  isPreview: boolean;
  onPublished?: (shareId: string) => void;
}

export function ExportModal({
  brief,
  isOpen,
  onClose,
  isPreview,
  onPublished,
}: ExportModalProps) {
  const { navigate } = useRouter();
  const { showToast, user } = useApp();
  const [publishing, setPublishing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = brief.shareId
    ? `${window.location.origin}/share/${brief.shareId}`
    : '';

  const handlePrintPdf = () => {
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdown(brief);
    downloadTextFile(md, `${slugifyFilename(brief.title)}.md`, 'text/markdown;charset=utf-8');
    showToast('Downloaded Markdown brief (.md)');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(brief, null, 2);
    downloadTextFile(json, `${slugifyFilename(brief.title)}.json`, 'application/json');
    showToast('Downloaded structured JSON brief (.json)');
  };

  const handlePublishAndCopy = async () => {
    if (isPreview || !user) {
      showToast('Sign in and save this brief to cloud first to publish a share link.', 'info');
      return;
    }
    setPublishing(true);
    try {
      const shareId = await publishSharedBrief(brief);
      onPublished?.(shareId);
      const url = `${window.location.origin}/share/${shareId}`;
      const ok = await copyToClipboard(url);
      if (ok) {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2500);
        showToast('Client share link published & copied!');
      } else {
        showToast('Client share link published.');
      }
    } catch (err) {
      console.error(err);
      showToast('Could not publish client share link.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleOpenClientView = async () => {
    if (isPreview || !user) {
      showToast('Sign in and save this brief to open a live client approval link.', 'info');
      return;
    }
    let id = brief.shareId;
    if (!id) {
      setPublishing(true);
      try {
        id = await publishSharedBrief(brief);
        onPublished?.(id);
      } catch (err) {
        console.error(err);
        showToast('Could not publish client view.', 'error');
        setPublishing(false);
        return;
      } finally {
        setPublishing(false);
      }
    }
    onClose();
    navigate(`/share/${id}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export & Share Brief"
      subtitle="Zero-dependency exports and sanitized client approval portal."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handlePrintPdf}
          className="w-full flex items-center justify-between gap-4 p-4 text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Printer className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Print / Save PDF
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clean black-and-white executive layout via native print stylesheet
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
            Print
          </span>
        </button>

        <button
          type="button"
          onClick={handleDownloadMarkdown}
          className="w-full flex items-center justify-between gap-4 p-4 text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <FileDown className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Download Markdown (.md)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                GitHub-Flavored Markdown with checklists and milestone table
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
            .md
          </span>
        </button>

        <button
          type="button"
          onClick={handleDownloadJson}
          className="w-full flex items-center justify-between gap-4 p-4 text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Code2 className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Download JSON (.json)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete round-trip BriefDocument schema for tooling or backups
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
            .json
          </span>
        </button>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
          <div className="flex items-start gap-3">
            <Link2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Client Share & Approval Link
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Publishes a sanitized read-only view stripped of internal risks, raw notes, and readiness score.
              </p>
            </div>
          </div>

          {shareUrl && (
            <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {shareUrl}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePublishAndCopy()}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied Link
                </>
              ) : publishing ? (
                'Publishing...'
              ) : brief.shareId ? (
                'Sync & Copy Share URL'
              ) : (
                'Publish & Copy URL'
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleOpenClientView()}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Client View
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
