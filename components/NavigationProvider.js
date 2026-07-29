'use client';

import React, { createContext, useContext, useState, useEffect, useRef, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import LoadingSpinner from './LoadingSpinner';

const NavigationContext = createContext({
  isNavigating: false,
  startNavigating: () => {},
  stopNavigating: () => {},
});

function NavigationListener({ setIsNavigating }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentUrl = pathname + (searchParams ? searchParams.toString() : '');
  const prevUrlRef = useRef(currentUrl);

  // Turn off navigation overlay on path change
  useEffect(() => {
    if (prevUrlRef.current !== currentUrl) {
      prevUrlRef.current = currentUrl;
      setIsNavigating(false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    }
  }, [currentUrl, setIsNavigating]);

  // Turn off navigation overlay when pathname is Home ("/") or popstate (back button)
  useEffect(() => {
    if (pathname === '/') {
      setIsNavigating(false);
    }
    const handlePopState = () => {
      if (window.location.pathname === '/') {
        setIsNavigating(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [pathname, setIsNavigating]);

  useEffect(() => {
    const handleAnchorClick = (e) => {
      // Ignore new tab / modified clicks
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const anchor = e.target.closest('a');
      if (!anchor || !anchor.href) return;
      if (anchor.target && anchor.target !== '_self') return;

      // Ignore download anchors, blob URLs, and data URLs so downloads don't trigger global loading overlay
      if (anchor.hasAttribute('download') || anchor.download) return;
      if (
        anchor.href.startsWith('blob:') ||
        anchor.href.startsWith('data:') ||
        anchor.href.startsWith('javascript:')
      ) {
        return;
      }

      try {
        const targetUrl = new URL(anchor.href, window.location.origin);
        const targetPath = targetUrl.pathname.replace(/\/$/, '') || '/';

        // NEVER trigger loading overlay when current page is Home OR target is Home page ("/")
        if (targetPath === '/' || window.location.pathname === '/') {
          setIsNavigating(false);
          return;
        }

        if (
          targetUrl.origin === window.location.origin &&
          (targetUrl.pathname !== window.location.pathname || targetUrl.search !== window.location.search)
        ) {
          setIsNavigating(true);
        }
      } catch (err) {
        // ignore invalid urls
      }
    };

    window.addEventListener('click', handleAnchorClick, true);
    return () => {
      window.removeEventListener('click', handleAnchorClick, true);
    };
  }, [setIsNavigating]);

  return null;
}

export function NavigationProvider({ children }) {
  const [isNavigating, setIsNavigating] = useState(false);
  const pathname = usePathname();

  // STABLE GUARD: Overlay is strictly forbidden on the Home page ("/")
  const showOverlay = isNavigating && pathname !== '/' && (typeof window === 'undefined' || window.location.pathname !== '/');

  return (
    <NavigationContext.Provider
      value={{
        isNavigating: showOverlay,
        startNavigating: () => {
          if (pathname !== '/' && typeof window !== 'undefined' && window.location.pathname !== '/') {
            setIsNavigating(true);
          }
        },
        stopNavigating: () => setIsNavigating(false),
      }}
    >
      <Suspense fallback={null}>
        <NavigationListener setIsNavigating={setIsNavigating} />
      </Suspense>

      {children}

      {showOverlay && (
        <div className="fixed inset-0 z-[999999] bg-white/85 backdrop-blur-xs flex items-center justify-center pointer-events-auto transition-opacity duration-200">
          <LoadingSpinner />
        </div>
      )}
    </NavigationContext.Provider>
  );
}

export const useNavigation = () => useContext(NavigationContext);
