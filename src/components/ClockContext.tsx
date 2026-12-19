import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const ClockContext = createContext<number>(Math.floor(Date.now() / 1000) * 1000);

interface ClockProviderProps {
  active: boolean;
  children: ReactNode;
}

/**
 * Provides an integer-second timestamp via context so 1-second ticks only
 * re-render OTP/countdown consumers instead of the whole application tree.
 * Uses a single second-boundary-aligned timeout instead of 250ms polling.
 */
export function ClockProvider({ active, children }: ClockProviderProps) {
  const [nowMs, setNowMs] = useState<number>(() => Math.floor(Date.now() / 1000) * 1000);

  useEffect(() => {
    if (!active) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const syncAndSchedule = () => {
      if (cancelled || document.hidden) return;
      const realNow = Date.now();
      const currentSecMs = Math.floor(realNow / 1000) * 1000;
      setNowMs((prev) => (prev !== currentSecMs ? currentSecMs : prev));
      const delay = 1000 - (realNow % 1000) + 5;
      timer = setTimeout(syncAndSchedule, delay);
    };

    const handleVisibility = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (!document.hidden) {
        syncAndSchedule();
      }
    };

    if (!document.hidden) {
      syncAndSchedule();
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [active]);

  return <ClockContext.Provider value={nowMs}>{children}</ClockContext.Provider>;
}

export function useClockMs(): number {
  return useContext(ClockContext);
}
