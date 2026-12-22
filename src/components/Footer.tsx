import { Moon, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useRouter } from '../lib/router';

export function Footer() {
  const { navigate, route } = useRouter();
  const { theme, toggleTheme, setRoadmapOpen, setAuditOpen, setWalkthroughOpen, setWalkthroughStep } =
    useApp();

  if (route.page === 'share') return null;

  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto">
      <div className="max-w-7xl mx-auto px-5 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            BriefReady
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scope-locked project briefs · Deterministic local extraction · Cloud-synced workspaces
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            Workspace
          </button>
          <button
            type="button"
            onClick={() => navigate('/new')}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            Intake Studio
          </button>
          <button
            type="button"
            onClick={() => {
              setWalkthroughStep(0);
              setWalkthroughOpen(true);
            }}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            60s Guide
          </button>
          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            Audit Checklist
          </button>
          <button
            type="button"
            onClick={() => setRoadmapOpen(true)}
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            Round 3 Roadmap
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>
    </footer>
  );
}
