import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouteMatch {
  pathname: string;
  page: 'landing' | 'dashboard' | 'new' | 'brief' | 'share' | 'not-found';
  id?: string;
}

function parsePathname(pathname: string): RouteMatch {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { pathname: clean, page: 'landing' };
  if (clean === '/dashboard') return { pathname: clean, page: 'dashboard' };
  if (clean === '/new') return { pathname: clean, page: 'new' };

  const briefMatch = clean.match(/^\/brief\/([^/]+)$/);
  if (briefMatch) {
    return { pathname: clean, page: 'brief', id: decodeURIComponent(briefMatch[1]) };
  }

  const shareMatch = clean.match(/^\/share\/([^/]+)$/);
  if (shareMatch) {
    return { pathname: clean, page: 'share', id: decodeURIComponent(shareMatch[1]) };
  }

  return { pathname: clean, page: 'not-found' };
}

interface RouterContextValue {
  route: RouteMatch;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  route: { pathname: '/', page: 'landing' },
  navigate: () => {},
});

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<RouteMatch>(() =>
    parsePathname(typeof window !== 'undefined' ? window.location.pathname : '/')
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (typeof window === 'undefined') return;
    if (to.startsWith('#')) {
      const target = document.getElementById(to.slice(1));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (options?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    setRoute(parsePathname(to.split('?')[0].split('#')[0]));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <RouterContext.Provider value={{ route, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}
