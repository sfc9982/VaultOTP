import { useCallback, useEffect, useRef, useState } from 'react';
import type { BitwardenParseResult } from './utils/bitwardenParser';
import { EMPTY_VAULT_STATE, readSnapshot, saveSnapshot, STORAGE_KEY, type SaveStatus, type Snapshot } from './utils/vaultStorage';

function load(previous?: Snapshot) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return previous && previous.raw === raw ? previous : readSnapshot(raw);
  } catch {
    return null;
  }
}

export function useVault(pauseSync: boolean, notice: (message: string) => void) {
  const [view, setView] = useState(() => load());
  const snapshot = useRef<Snapshot>(view ?? readSnapshot(null));
  const [status, setStatus] = useState<SaveStatus>(!view ? 'failed' : view.damaged ? 'recovery' : 'saved');
  const dirty = useRef(false);
  const [externalChange, setExternalChange] = useState(0);

  const refresh = useCallback((discard = false) => {
    const latest = load(discard ? undefined : snapshot.current);
    if (!latest) {
      setStatus('failed');
      return;
    }
    if (!discard && dirty.current) {
      if (latest.raw !== snapshot.current.raw) setStatus('conflict');
      return;
    }
    if (!discard && latest.raw === snapshot.current.raw) return;
    dirty.current = false;
    snapshot.current = latest;
    setView(latest);
    setStatus(latest.damaged ? 'recovery' : 'saved');
    setExternalChange(prev => prev + 1);
  }, []);

  useEffect(() => {
    if (pauseSync) return;
    function onRestore() { refresh(); }
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) refresh();
    }
    window.addEventListener('storage', sync);
    refresh();
    window.addEventListener('pageshow', onRestore);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', onRestore);
    };
  }, [pauseSync, refresh]);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!dirty.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  async function persist(message?: string) {
    const pending = snapshot.current;
    function write() {
      // A newer edit already includes this operation. Only persist the latest draft.
      if (pending !== snapshot.current) return;
      const attempt = { ...pending };
      const result = saveSnapshot(localStorage, attempt);
      if (result === 'saved') {
        snapshot.current = attempt;
        setView(attempt);
      }
      dirty.current = result !== 'saved';
      setStatus(result);
      if (result === 'saved' && message) notice(message);
    }
    setStatus(current => current === 'saved' ? 'pending' : current);
    try {
      if (navigator.locks) await navigator.locks.request(STORAGE_KEY, write);
      else write();
    } catch {
      if (snapshot.current === pending) setStatus('failed');
    }
  }

  function change(update: (prev: BitwardenParseResult) => BitwardenParseResult, message?: string) {
    const vault = update(snapshot.current.vault);
    snapshot.current = { ...snapshot.current, vault };
    dirty.current = true;
    setView(snapshot.current);
    void persist(message);
  }

  function retry(message: string) {
    if (dirty.current) void persist(message);
    else refresh(true);
  }

  function recover(message: string) {
    snapshot.current = { ...snapshot.current, damaged: false };
    setView(snapshot.current);
    dirty.current = true;
    void persist(message);
  }

  return {
    vaultState: view?.vault ?? EMPTY_VAULT_STATE,
    original: view?.raw ?? null,
    status,
    externalChange,
    change,
    retry,
    recover,
    refresh,
  };
}
