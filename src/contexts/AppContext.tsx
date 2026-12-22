import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  getOrCreateUserProfile,
  updateUserAuditChecked,
  updateUserTheme,
} from '../lib/firestoreService';
import type { BriefDocument, ThemeMode, UserProfile } from '../lib/types';

export type ToastType = 'success' | 'info' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  signingIn: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;

  theme: ThemeMode;
  toggleTheme: () => void;

  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;

  auditCheckedIds: string[];
  toggleAuditCheck: (checkpointId: string) => void;

  roadmapOpen: boolean;
  setRoadmapOpen: (open: boolean) => void;
  auditOpen: boolean;
  setAuditOpen: (open: boolean) => void;
  walkthroughOpen: boolean;
  setWalkthroughOpen: (open: boolean) => void;
  walkthroughStep: number;
  setWalkthroughStep: (step: number) => void;

  // Holds a freshly parsed brief for guests who want to preview before signing in
  guestPreviewBrief: BriefDocument | null;
  setGuestPreviewBrief: (brief: BriefDocument | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = 'briefready_theme';
const AUDIT_STORAGE_KEY = 'briefready_audit_checked';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

function readLocalAuditChecks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [auditCheckedIds, setAuditCheckedIds] = useState<string[]>(readLocalAuditChecks);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [guestPreviewBrief, setGuestPreviewBrief] = useState<BriefDocument | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  // Boot Firebase connection check + auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const loaded = await getOrCreateUserProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName,
            email: nextUser.email,
          });
          setProfile(loaded);
          setTheme(loaded.theme);
          if (loaded.auditCheckedIds.length > 0) {
            setAuditCheckedIds(loaded.auditCheckedIds);
          }
        } catch (err) {
          console.error('Failed to load profile:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3200);
    },
    [dismissToast]
  );

  // Global ESC key to dismiss latest toast
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toasts.length > 0) {
        dismissToast(toasts[toasts.length - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toasts, dismissToast]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email || 'Account'}`);
      return cred.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Unable to sign in with Google. Please try again.', 'error');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    showToast('Signed out of BriefReady', 'info');
  }, [showToast]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const loaded = await getOrCreateUserProfile({
      uid: auth.currentUser.uid,
      displayName: auth.currentUser.displayName,
      email: auth.currentUser.email,
    });
    setProfile(loaded);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      if (auth.currentUser) {
        void updateUserTheme(auth.currentUser.uid, next).catch(() => {});
      }
      return next;
    });
  }, []);

  const toggleAuditCheck = useCallback((checkpointId: string) => {
    setAuditCheckedIds((prev) => {
      const next = prev.includes(checkpointId)
        ? prev.filter((id) => id !== checkpointId)
        : [...prev, checkpointId].slice(0, 200);
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
      if (auth.currentUser) {
        void updateUserAuditChecked(auth.currentUser.uid, next).catch(() => {});
      }
      return next;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authReady,
        signingIn,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
        theme,
        toggleTheme,
        toasts,
        showToast,
        dismissToast,
        auditCheckedIds,
        toggleAuditCheck,
        roadmapOpen,
        setRoadmapOpen,
        auditOpen,
        setAuditOpen,
        walkthroughOpen,
        setWalkthroughOpen,
        walkthroughStep,
        setWalkthroughStep,
        guestPreviewBrief,
        setGuestPreviewBrief,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
