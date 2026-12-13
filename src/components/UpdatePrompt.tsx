import React, { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, WifiOff, X, Sparkles } from 'lucide-react';

/** Registers the PWA service worker and presents a responsive, user-controlled update banner. */
export const UpdatePrompt: React.FC = () => {
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const [isUpdating, setIsUpdating] = useState(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      registrationRef.current = registration;
      // Check as soon as the worker is registered; the periodic check below keeps
      // long-running tabs in sync with deployments without requiring a hard refresh.
      registration?.update().catch(() => {});
    },
  });

  useEffect(() => {
    const checkForUpdate = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        registrationRef.current?.update().catch(() => {});
      }
    };
    const interval = window.setInterval(checkForUpdate, 30_000);
    document.addEventListener('visibilitychange', checkForUpdate);
    window.addEventListener('online', checkForUpdate);
    window.addEventListener('focus', checkForUpdate);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkForUpdate);
      window.removeEventListener('online', checkForUpdate);
      window.removeEventListener('focus', checkForUpdate);
    };
  }, []);

  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timeout = window.setTimeout(() => setOfflineReady(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [offlineReady, needRefresh, setOfflineReady]);

  const applyUpdate = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      await updateServiceWorker(true);
    } catch {
      // Keep the banner available so the student can retry if the connection drops.
      setIsUpdating(false);
    }
  };

  if (!needRefresh && !offlineReady) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[80] px-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[min(26rem,calc(100vw-2rem))] sm:px-0"
      aria-live="polite"
    >
      <section className="relative overflow-hidden rounded-[1.35rem] border border-indigo-200/80 bg-white/95 p-4 shadow-[0_18px_55px_-18px_rgba(15,23,42,0.42)] backdrop-blur-xl dark:border-indigo-400/20 dark:bg-slate-950/95">
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-indigo-400/10 blur-2xl" />
        <div className="relative flex min-w-0 items-start gap-3">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${needRefresh ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
            {needRefresh ? <Sparkles className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1 pr-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                {needRefresh ? 'CourseMate just got an update' : 'Ready for offline use'}
              </p>
              {needRefresh && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">New version</span>}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {needRefresh
                ? 'A fresher CourseMate is ready. Update now to get the latest fixes and features.'
                : 'CourseMate is saved on this device and can open without an internet connection.'}
            </p>
            {needRefresh && (
              <button
                type="button"
                onClick={applyUpdate}
                disabled={isUpdating}
                className="mt-3 inline-flex min-h-10 max-w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
              >
                <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${isUpdating ? 'animate-spin' : ''}`} />
                {isUpdating ? 'Updating CourseMate…' : 'Update & refresh'}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setNeedRefresh(false);
              setOfflineReady(false);
            }}
            className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Dismiss update notice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
