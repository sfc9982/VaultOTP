import { useCallback, useEffect, useRef, useState } from 'react';
import type { BitwardenParseResult } from '../lib/bitwardenParser';
import {
  decryptEnvelope,
  deriveVaultSession,
  encryptWithSession,
  parseEncryptedEnvelope,
  type VaultCryptoSession,
} from '../lib/vaultCrypto';
import {
  EMPTY_VAULT_STATE,
  readSnapshot,
  saveSnapshot,
  serializeVaultState,
  STORAGE_KEY,
  type SaveStatus,
  type Snapshot,
} from '../lib/vaultStorage';

function readRaw(): { ok: true; raw: string | null } | { ok: false } {
  try {
    return { ok: true, raw: localStorage.getItem(STORAGE_KEY) };
  } catch {
    return { ok: false };
  }
}

export function useVault(pauseSync: boolean, notice: (message: string) => void) {
  const initial = useRef<{
    ok: boolean;
    raw: string | null;
    encrypted: boolean;
    snapshot: Snapshot;
  } | null>(null);
  if (!initial.current) {
    const res = readRaw();
    if (!res.ok) {
      initial.current = { ok: false, raw: null, encrypted: false, snapshot: readSnapshot(null) };
    } else if (parseEncryptedEnvelope(res.raw)) {
      initial.current = {
        ok: true,
        raw: res.raw,
        encrypted: true,
        snapshot: { raw: res.raw, vault: EMPTY_VAULT_STATE, damaged: false },
      };
    } else {
      initial.current = {
        ok: true,
        raw: res.raw,
        encrypted: false,
        snapshot: readSnapshot(res.raw),
      };
    }
  }

  const [view, setView] = useState<Snapshot | null>(initial.current.ok ? initial.current.snapshot : null);
  const snapshot = useRef<Snapshot>(initial.current.snapshot);
  const sessionRef = useRef<VaultCryptoSession | null>(null);
  const [encrypted, setEncrypted] = useState(initial.current.encrypted);
  const [locked, setLocked] = useState(initial.current.encrypted);
  const [status, setStatus] = useState<SaveStatus>(
    !initial.current.ok
      ? 'failed'
      : initial.current.encrypted
        ? 'locked'
        : initial.current.snapshot.damaged
          ? 'recovery'
          : 'saved'
  );
  const dirty = useRef(false);
  const [externalChange, setExternalChange] = useState(0);

  const refresh = useCallback((discard = false) => {
    const res = readRaw();
    if (!res.ok) {
      setStatus('failed');
      return;
    }
    if (!discard && dirty.current) {
      if (res.raw !== snapshot.current.raw) setStatus('conflict');
      return;
    }
    if (!discard && res.raw === snapshot.current.raw) return;

    const envelope = parseEncryptedEnvelope(res.raw);
    if (envelope) {
      sessionRef.current = null;
      dirty.current = false;
      const lockedSnap: Snapshot = { raw: res.raw, vault: EMPTY_VAULT_STATE, damaged: false };
      snapshot.current = lockedSnap;
      setEncrypted(true);
      setLocked(true);
      setView(lockedSnap);
      setStatus('locked');
      setExternalChange(prev => prev + 1);
      return;
    }

    sessionRef.current = null;
    const latest = readSnapshot(res.raw);
    dirty.current = false;
    snapshot.current = latest;
    setEncrypted(false);
    setLocked(false);
    setView(latest);
    setStatus(latest.damaged ? 'recovery' : 'saved');
    setExternalChange(prev => prev + 1);
  }, []);

  useEffect(() => {
    if (pauseSync || locked) return;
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
  }, [pauseSync, locked, refresh]);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!dirty.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const persist = useCallback(async (message?: string) => {
    const pending = snapshot.current;
    const activeSession = sessionRef.current;

    if (activeSession) {
      setStatus(current => current === 'saved' ? 'pending' : current);
      let encryptedPayload: string;
      try {
        encryptedPayload = await encryptWithSession(activeSession, serializeVaultState(pending.vault));
      } catch {
        if (snapshot.current === pending) setStatus('failed');
        return;
      }
      const writeEncrypted = () => {
        if (pending !== snapshot.current) return;
        try {
          if (localStorage.getItem(STORAGE_KEY) !== pending.raw) {
            dirty.current = true;
            setStatus('conflict');
            return;
          }
          localStorage.setItem(STORAGE_KEY, encryptedPayload);
          const nextSnap: Snapshot = { ...pending, raw: encryptedPayload };
          snapshot.current = nextSnap;
          setView(nextSnap);
          dirty.current = false;
          setStatus('saved');
          if (message) notice(message);
        } catch {
          dirty.current = true;
          setStatus('failed');
        }
      };
      try {
        if (navigator.locks) await navigator.locks.request(STORAGE_KEY, writeEncrypted);
        else writeEncrypted();
      } catch {
        if (snapshot.current === pending) setStatus('failed');
      }
      return;
    }

    const write = () => {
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
    };
    setStatus(current => current === 'saved' ? 'pending' : current);
    try {
      if (navigator.locks) await navigator.locks.request(STORAGE_KEY, write);
      else write();
    } catch {
      if (snapshot.current === pending) setStatus('failed');
    }
  }, [notice]);

  function change(update: (prev: BitwardenParseResult) => BitwardenParseResult, message?: string) {
    if (locked) return;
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

  async function unlock(passphrase: string): Promise<boolean> {
    const res = readRaw();
    if (!res.ok) {
      setStatus('failed');
      return false;
    }
    const envelope = parseEncryptedEnvelope(res.raw);
    if (!envelope) {
      refresh(true);
      return true;
    }
    try {
      const { plaintext, session } = await decryptEnvelope(envelope, passphrase);
      const parsed = readSnapshot(plaintext);
      const nextSnap: Snapshot = { raw: res.raw, vault: parsed.vault, damaged: parsed.damaged };
      sessionRef.current = session;
      snapshot.current = nextSnap;
      dirty.current = false;
      setEncrypted(true);
      setLocked(false);
      setView(nextSnap);
      setStatus(parsed.damaged ? 'recovery' : 'saved');
      return true;
    } catch {
      return false;
    }
  }

  async function enableEncryption(passphrase: string, message?: string): Promise<boolean> {
    try {
      const session = await deriveVaultSession(passphrase);
      sessionRef.current = session;
      setEncrypted(true);
      dirty.current = true;
      await persist(message);
      return true;
    } catch {
      return false;
    }
  }

  async function disableEncryption(message?: string): Promise<void> {
    sessionRef.current = null;
    setEncrypted(false);
    dirty.current = true;
    await persist(message);
  }

  function lockNow() {
    if (!encrypted || dirty.current) return;
    sessionRef.current = null;
    const lockedSnap: Snapshot = { raw: snapshot.current.raw, vault: EMPTY_VAULT_STATE, damaged: false };
    snapshot.current = lockedSnap;
    setLocked(true);
    setView(lockedSnap);
    setStatus('locked');
  }

  return {
    vaultState: view?.vault ?? EMPTY_VAULT_STATE,
    original: view?.raw ?? null,
    status,
    encrypted,
    locked,
    externalChange,
    change,
    retry,
    recover,
    refresh,
    unlock,
    enableEncryption,
    disableEncryption,
    lockNow,
  };
}
