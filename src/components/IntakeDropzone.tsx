import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, Upload } from 'lucide-react';

interface IntakeDropzoneProps {
  onFileTextLoaded: (text: string, fileName: string) => void;
}

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.eml'];
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export function IntakeDropzone({ onFileTextLoaded }: IntakeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedFile, setLoadedFile] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setLoadedFile(null);
      setError('Please upload a .txt, .md, or .eml file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLoadedFile(null);
      setError('File exceeds 2 MB limit. Paste the relevant text directly instead.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setError('That file appears to be empty.');
        return;
      }
      setLoadedFile(file.name);
      onFileTextLoaded(content, file.name);
    };
    reader.onerror = () => {
      setError('Could not read the selected file. Please try again.');
    };
    reader.readAsText(file);
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload .txt, .md, or .eml client note file"
        className={`flex items-center justify-between gap-4 px-4 py-3 rounded-lg border border-dashed transition-colors cursor-pointer ${
          dragging
            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 hover:border-indigo-400 dark:hover:border-indigo-500'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {loadedFile ? (
            <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          )}
          <div className="text-xs min-w-0">
            <span className="font-medium text-slate-800 dark:text-slate-200 truncate block">
              {loadedFile
                ? `Loaded: ${loadedFile}`
                : 'Drop a client note file (.txt, .md, .eml) or click to browse'}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Max file size 2 MB · Parsed locally on device
            </span>
          </div>
        </div>
        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0">
          Browse
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,.eml,text/plain,text/markdown"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
