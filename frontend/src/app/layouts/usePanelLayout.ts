import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

type PanelKey = 'user' | 'trainer' | 'admin';

const STORAGE_PREFIX = 'fitness-tracker:panel:sidebar-collapsed:';

function readCollapsedPreference(panelKey: PanelKey): boolean {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${panelKey}`) === 'true';
  } catch {
    return false;
  }
}

export function usePanelLayout(panelKey: PanelKey) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    readCollapsedPreference(panelKey),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${panelKey}`, String(sidebarCollapsed));
    } catch {
      // Storage may be disabled; the in-memory preference still works for this session.
    }
  }, [panelKey, sidebarCollapsed]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  return {
    location,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileOpen,
    setMobileOpen,
    isActive,
  };
}
