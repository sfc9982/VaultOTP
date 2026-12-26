/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Search,
  QrCode,
  Folder,
  Star,
  LayoutGrid,
  List,
  Plus,
  Download,
  CheckCircle2,
  Sun,
  Moon,
  Shield,
  ShieldCheck,
  Menu,
  X,
  Monitor,
  KeyRound,
  SearchX,
  Settings,
  ChevronDown,
  Lock,
} from 'lucide-react';
import {
  BitwardenParseResult,
  exportToBitwardenJson,
  uniqueItems,
  VaultTotpItem,
} from './lib/bitwardenParser';
import { buildOtpMigrationUris, exportOtpauthUriList } from './lib/otpMigration';
import { encryptVaultJson } from './lib/vaultCrypto';
import { useVault } from './hooks/useVault';
import { EMPTY_VAULT_STATE, STORAGE_KEY } from './lib/vaultStorage';
import { TotpCard } from './components/TotpCard';
import { TotpTableView } from './components/TotpTableView';
import { ClockProvider } from './context/ClockContext';

import { LOCALE_OPTIONS, TRANSLATIONS, resolveLocale, type Locale } from './lib/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageContext } from './context/LanguageContext';

import { AccountDialog } from './components/AccountDialog';
import { VaultDialog } from './components/VaultDialog';
import { UnlockScreen } from './components/UnlockScreen';

const ImportModal = lazy(() =>
  import('./components/ImportModal').then((m) => ({ default: m.ImportModal }))
);
const QrMigrationModal = lazy(() =>
  import('./components/QrMigrationModal').then((m) => ({ default: m.QrMigrationModal }))
);

function preference(key: string) {
  try { return localStorage.getItem('vaultotp_' + key); } catch { return null; }
}

export default function App() {
  const [locale, setLocale] = useState(() => resolveLocale(preference('locale'), navigator.languages));
  const t = TRANSLATIONS[locale];
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = 'VaultOTP — ' + t.appTitle;
  }, [locale, t]);

  return (
    <LanguageContext.Provider value={t}>
      <ErrorBoundary>
        <Workspace locale={locale} setLocale={setLocale} />
      </ErrorBoundary>
    </LanguageContext.Provider>
  );
}

function Workspace({ locale, setLocale }: { locale: Locale; setLocale: (locale: Locale) => void }) {
  const t = React.useContext(LanguageContext);
  const [darkMode, setDarkMode] = useState(() => preference('theme') === 'dark');
  const [showIcons, setShowIcons] = useState(() => preference('icons') !== 'off');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => preference('view') === 'grid' ? 'grid' : 'table');
  const [showNextCode, setShowNextCode] = useState<boolean>(false);
  const [expandedQrIds, setExpandedQrIds] = useState<Set<string>>(() => new Set());

  // Modals
  const [importModalTab, setImportModalTab] = useState<'json' | 'manual' | null>(null);
  const [qrModalIndex, setQrModalIndex] = useState<number | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [isWorkspaceDragging, setIsWorkspaceDragging] = useState<boolean>(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const focusOrigin = useRef<HTMLElement | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [settings, setSettings] = useState(false);
  const [lockPassphrase, setLockPassphrase] = useState('');
  const [lockConfirm, setLockConfirm] = useState('');
  const [lockError, setLockError] = useState('');
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [showEncryptedExport, setShowEncryptedExport] = useState(false);
  const [collapsed, setCollapsed] = useState(() => preference('folders') === 'collapsed');
  const [account, setAccount] = useState<VaultTotpItem | null>(null);
  const modalOpen = settings || !!account || importModalTab !== null || qrModalIndex !== null;

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (modalOpen || !focusOrigin.current) return;
    const trigger = focusOrigin.current;
    focusOrigin.current = null;
    trigger.focus();
    if (document.activeElement === document.body) searchRef.current?.focus();
  }, [modalOpen]);

  useEffect(() => {
    if (modalOpen) return;
    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMenuOpen(false);
        searchRef.current?.select();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [modalOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('vaultotp_theme', darkMode ? 'dark' : 'light');
      localStorage.setItem('vaultotp_view', viewMode);
      localStorage.setItem('vaultotp_icons', showIcons ? 'on' : 'off');
    } catch { /* Preferences are optional in restricted browsers. */ }
  }, [darkMode, viewMode, showIcons]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showTransientNotice = (msg: string) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setBannerNotice(msg);
    noticeTimerRef.current = setTimeout(() => {
      setBannerNotice((prev) => (prev === msg ? null : prev));
      noticeTimerRef.current = null;
    }, 3500);
  };

  const {
    vaultState,
    change,
    retry,
    refresh,
    recover,
    original,
    status,
    encrypted,
    locked,
    externalChange,
    unlock,
    enableEncryption,
    disableEncryption,
    lockNow,
  } = useVault(modalOpen, showTransientNotice);

  useEffect(() => {
    if (externalChange) {
      setExpandedQrIds(new Set());
      setSelectedFolderId('ALL');
      setBannerNotice(null);
    }
  }, [externalChange]);

  // Recompute folders dynamically when items are modified
  const computedFolders = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const item of vaultState.items) {
      const key = (item.folderId || '__unassigned__');
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          id: key,
          name: item.folderName || t.sidebar.unassigned,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [vaultState.items, t]);

  const favoritesCount = useMemo(
    () => vaultState.items.filter((i) => i.favorite).length,
    [vaultState.items]
  );

  // Pre-indexed lowercase search text per item for instant filtering on large vaults
  const searchIndex = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of vaultState.items) {
      const folderLabel = item.folderId ? item.folderName : t.sidebar.unassigned;
      map.set(
        item.id,
        `${item.name}\0${item.username}\0${folderLabel}\0${item.domain ?? ''}\0${item.totp.issuer}`.toLowerCase()
      );
    }
    return map;
  }, [vaultState.items, t.sidebar.unassigned]);

  // Filtered items based on folder & search query
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vaultState.items.filter((item) => {
      if (selectedFolderId === 'FAVORITES' && !item.favorite) {
        return false;
      }
      if (
        selectedFolderId !== 'ALL' &&
        selectedFolderId !== 'FAVORITES' &&
        (item.folderId || '__unassigned__') !== selectedFolderId
      ) {
        return false;
      }
      if (!q) return true;
      return searchIndex.get(item.id)?.includes(q) ?? false;
    });
  }, [vaultState.items, selectedFolderId, searchQuery, searchIndex]);

  const handleImportResult = (result: BitwardenParseResult, merge: boolean) => {
    resetFilters();
    const skippedCount = result.skippedInvalidTotp.length;
    const skippedSuffix = skippedCount > 0 ? ` · ${t.skippedNotice(skippedCount)}` : '';
    const message = merge ? t.notices.mergedCount : t.notices.importedCount;
    change(prev => {
      if (!merge) return result;
      const items = [...prev.items, ...uniqueItems(result.items, prev.items)];
      return { ...result, items, totpItemsCount: items.length };
    }, message(result.items.length) + skippedSuffix);
    setExpandedQrIds(new Set());
  };

  const handleAddSingleItem = (newItem: VaultTotpItem) => {
    resetFilters();
    const folder = computedFolders.find(f => f.id !== '__unassigned__' && f.name === newItem.folderName);
    const folderId = folder?.id ?? newItem.folderId;
    change((prev) => ({
      ...prev,
      items: [{ ...newItem, folderId }, ...prev.items],
      totpItemsCount: prev.items.length + 1,
    }), t.notices.addedItem(newItem.name));
  };

  const handleToggleFavorite = (id: string) => {
    change((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item
      ),
    }));
  };

  const handleDeleteItem = (id: string) => {
    const target = vaultState.items.find((i) => i.id === id);
    if (!target || !window.confirm(t.remove(target.name))) return;
    if (computedFolders.some(f => f.id === selectedFolderId && f.count === 1)) resetFilters();
    setExpandedQrIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    change((prev) => {
      const nextItems = prev.items.filter((item) => item.id !== id);
      return {
        ...prev,
        items: nextItems,
        totpItemsCount: nextItems.length,
      };
    }, t.notices.deletedItem(target.name));
  };

  const handleToggleInlineQr = useCallback((id: string) => {
    setExpandedQrIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleToggleAllInlineQr = () => {
    if (allInlineExpanded) {
      setExpandedQrIds(new Set());
    } else {
      setExpandedQrIds(new Set(filteredItems.map((i) => i.id)));
    }
  };

  const filteredItemsRef = useRef(filteredItems);
  filteredItemsRef.current = filteredItems;
  const handleOpenQrModalById = useCallback((id: string) => {
    const index = filteredItemsRef.current.findIndex(item => item.id === id);
    if (index >= 0) setQrModalIndex(index);
  }, []);

  const handleExportBackupJson = () => {
    if (vaultState.items.length === 0) return;
    const jsonStr = exportToBitwardenJson(vaultState.items);
    downloadJson(jsonStr, 'bitwarden-totp-export');
    showTransientNotice(t.notices.exportedCount(vaultState.items.length));
  };

  function downloadText(content: string, prefix: string, ext: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadJson(jsonStr: string, prefix: string) {
    downloadText(jsonStr, prefix, 'json', 'application/json;charset=utf-8');
  }

  const handleExportUriList = () => {
    if (vaultState.items.length === 0) return;
    downloadText(exportOtpauthUriList(vaultState.items), 'vaultotp-uris', 'txt', 'text/plain;charset=utf-8');
    showTransientNotice(t.notices.exportedCount(vaultState.items.length));
  };

  const handleExportMigration = () => {
    if (vaultState.items.length === 0) return;
    const { uris, skipped } = buildOtpMigrationUris(vaultState.items);
    if (uris.length > 0) {
      downloadText(uris.join('\n') + '\n', 'vaultotp-migration', 'txt', 'text/plain;charset=utf-8');
    }
    const base = uris.length > 0 ? t.notices.exportedCount(vaultState.items.length - skipped) : '';
    const extra = skipped > 0 ? t.migrationSkipped(skipped) : '';
    showTransientNotice([base, extra].filter(Boolean).join(' · ') || t.migrationSkipped(skipped));
  };

  const handleExportEncrypted = async (event: React.FormEvent) => {
    event.preventDefault();
    if (vaultState.items.length === 0) return;
    if (exportPassphrase.length < 6) {
      setLockError(t.passphraseTooShort);
      return;
    }
    setLockError('');
    try {
      const jsonStr = exportToBitwardenJson(vaultState.items);
      const encryptedJson = await encryptVaultJson(jsonStr, exportPassphrase);
      downloadJson(encryptedJson, 'vaultotp-encrypted');
      setExportPassphrase('');
      setShowEncryptedExport(false);
      showTransientNotice(t.notices.exportedCount(vaultState.items.length));
    } catch {
      setLockError(t.storageError);
    }
  };

  const handleEnableLock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (lockPassphrase.length < 6) {
      setLockError(t.passphraseTooShort);
      return;
    }
    if (lockPassphrase !== lockConfirm) {
      setLockError(t.passphraseMismatch);
      return;
    }
    setLockError('');
    const ok = await enableEncryption(lockPassphrase, t.encryptedEnabled);
    if (ok) {
      setLockPassphrase('');
      setLockConfirm('');
    } else {
      setLockError(t.storageError);
    }
  };

  const allInlineExpanded = filteredItems.length > 0 && filteredItems.every(item => expandedQrIds.has(item.id));
  const hasItems = vaultState.items.length > 0;
  const sections = [
    { id: 'ALL', name: t.sidebar.allItems, count: vaultState.items.length, icon: KeyRound },
    { id: 'FAVORITES', name: t.sidebar.favorites, count: favoritesCount, icon: Star },
    ...computedFolders.map(folder => ({ ...folder, name: folder.id === '__unassigned__' ? t.sidebar.unassigned : folder.name, icon: Folder })),
  ];
  const current = sections.find(section => section.id === selectedFolderId) ?? sections[0];

  function resetFilters() {
    setSelectedFolderId('ALL');
    setSearchQuery('');
  }

  function clearVault() {
    if (!window.confirm(t.clearAll(vaultState.items.length))) return;
    resetFilters();
    setExpandedQrIds(new Set());
    setSettings(false);
    change(() => EMPTY_VAULT_STATE, t.notices.cleared);
  }

  function resetAllData() {
    if (!window.confirm(t.resetConfirm)) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      refresh(true);
    } catch {
      showTransientNotice(t.resetFailed);
    }
  }

  if (locked) {
    return <UnlockScreen onUnlock={unlock} onReset={resetAllData} />;
  }

  return (
    <ClockProvider active={hasItems}>
    <div className="workspace"
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        if (!modalOpen) setIsWorkspaceDragging(true);
      }}
      onDragLeave={event => { if (!event.relatedTarget) setIsWorkspaceDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setIsWorkspaceDragging(false);
        const file = event.dataTransfer.files[0];
        if (!modalOpen && file) {
          setDroppedFile(file);
          setImportModalTab('json');
        }
      }}>
      <div className="shell" inert={modalOpen} onFocus={event => { focusOrigin.current = event.target; }}>
        {menuOpen && <button className="scrim mobile" aria-label={t.closeMenu} onClick={() => setMenuOpen(false)} />}
        <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
          <div className="brand"><Shield fill="#3478ef" size={33} /><span>VaultOTP</span>
            <button className="mobile" aria-label={t.closeMenu} onClick={() => setMenuOpen(false)}><X /></button>
          </div>
          <nav aria-label={t.vault} onClick={event => { if ((event.target as Element).closest('button:not([aria-expanded])')) setMenuOpen(false); }}>
            <h2>{t.vault}</h2>
            {sections.map(({ id, name, count, icon: Icon }, index) => (
              <React.Fragment key={id}>
                {index === 2 && <h2><button className="folder-toggle" aria-expanded={!collapsed} onClick={() => {
                  setCollapsed(!collapsed);
                  try { localStorage.setItem('vaultotp_folders', collapsed ? 'open' : 'collapsed'); } catch { /* Session only */ }
                }}>{t.sidebar.folders}<ChevronDown /></button></h2>}
                <button hidden={index >= 2 && collapsed} aria-current={id === selectedFolderId ? 'page' : undefined}
                  onClick={() => { setSelectedFolderId(id); setSearchQuery(''); }}>
                  <Icon /><span className="truncate" title={name}>{name}</span><small>{count}</small>
                </button>
              </React.Fragment>
            ))}
            <h2>{t.tools}</h2>
            <button onClick={() => setImportModalTab('json')}><Upload />{t.header.importJson}</button>
            <button disabled={!filteredItems.length} onClick={() => setQrModalIndex(0)}><QrCode />{t.header.batchQr}</button>
            <button disabled={!hasItems} onClick={handleExportBackupJson}><Download />{t.header.exportJson}</button>
          </nav>
          <div className="side-bottom">
            {encrypted && <button onClick={() => { setMenuOpen(false); lockNow(); }}><Lock />{t.lockNow}</button>}
            <button onClick={() => { setMenuOpen(false); setSettings(true); }}><Settings />{t.settings}</button>
            <div><Monitor />{t.local}</div>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="topbar">
            <button className="mobile" aria-label={t.openMenu} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu /></button>
            <div className="search-box">
              <Search size={19} />
              <input ref={searchRef} value={searchQuery} aria-label={t.toolbar.searchAria} placeholder={t.toolbar.searchPlaceholder}
                onChange={event => setSearchQuery(event.target.value)}
                onKeyDown={event => { if (event.key === 'Escape') setSearchQuery(''); }} />
              {searchQuery ? <button aria-label={t.clearSearch} onClick={() => { setSearchQuery(''); searchRef.current?.focus(); }}><X size={17} /></button> : <kbd>Ctrl K</kbd>}
            </div>
            <button className="settings-trigger" title={t.settings} aria-label={t.settings} onClick={() => setSettings(true)}><Settings size={20} /></button>
            <button className="theme" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? t.header.switchToLight : t.header.switchToDark}>
              {darkMode ? <Sun /> : <Moon />}
            </button>
          </header>
          <main className="vault">
            {status !== 'saved' && status !== 'pending' && (
              <div role="alert" className="vault-warning">
                <p>{status === 'recovery' ? t.recovery : status === 'conflict' ? t.conflict : t.storageError}</p>
                {status === 'recovery' && <>
                  <button onClick={() => downloadJson(original ?? '', 'vaultotp-recovery')}>{t.backupOriginal}</button>
                  <button onClick={() => { if (window.confirm(t.confirmRecovery)) recover(t.saved); }}>{t.recover}</button>
                </>}
                {status === 'failed' && <button onClick={() => retry(t.saved)}>{t.retry}</button>}
                {status === 'conflict' && <button onClick={() => { if (window.confirm(t.discard)) refresh(true); }}>{t.reload}</button>}
                {hasItems && <button onClick={handleExportBackupJson}>{t.header.exportJson}</button>}
              </div>
            )}
            <div className="heading">
              <h1 className="truncate" title={current.name}>{current.name}</h1>
              <button className="action primary" onClick={() => setImportModalTab('manual')}><Plus />{t.header.addKey}</button>
            </div>
            {hasItems && <div className="tools">
              <span role="status">{t.count(filteredItems.length)}</span>
              <label><input type="checkbox" checked={showNextCode} onChange={() => setShowNextCode(!showNextCode)} />{t.toolbar.nextTotp}</label>
              {viewMode === 'grid' && filteredItems.length > 0 && <button onClick={handleToggleAllInlineQr}><QrCode />{allInlineExpanded ? t.toolbar.collapseAllQr : t.toolbar.expandAllQr}</button>}
              <div className="view-toggle">
                <button aria-label={t.toolbar.list} title={t.toolbar.list} aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')}><List /></button>
                <button aria-label={t.toolbar.grid} title={t.toolbar.grid} aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}><LayoutGrid /></button>
              </div>
            </div>}
            {!hasItems && selectedFolderId === 'ALL' && !searchQuery.trim() ? (
              <section className="empty-panel">
                <div className="illustration" aria-hidden="true">
                  <div className="ticket"><i /><b>••• •••</b><em /></div>
                  <ShieldCheck className="seal" strokeWidth={1.6} />
                </div>
                <h2>{t.empty.title}</h2>
                <p>{t.intro}</p>
                <button className="action primary" onClick={() => setImportModalTab('json')}><Upload />{t.empty.importJson}</button>
                <small>{t.drag}</small>
              </section>
            ) : filteredItems.length === 0 ? (
              <section className="empty-panel">
                {searchQuery.trim() ? <SearchX size={44} /> : <Star size={44} />}
                <h2>{searchQuery.trim() ? t.empty.noMatch : t.noFavorites}</h2>
                <p>{searchQuery.trim() ? t.searchHint : t.starHint}</p>
                <button className="action primary" onClick={resetFilters}>{t.empty.resetFilter}</button>
              </section>
            ) : viewMode === 'grid' ? (
              <div className="cards">
                {filteredItems.map((item) => (
                  <TotpCard
                    key={item.id}
                    item={item}
                    showIcons={showIcons}
                    showNextCode={showNextCode}
                    inlineQrExpanded={expandedQrIds.has(item.id)}
                    onToggleInlineQr={handleToggleInlineQr}
                    onOpenQrModal={handleOpenQrModalById}
                    onToggleFavorite={handleToggleFavorite}
                    onView={setAccount}
                    onDeleteItem={handleDeleteItem}
                  />
                ))}
              </div>
            ) : (
              <TotpTableView
                items={filteredItems}
                showIcons={showIcons}
                showNextCode={showNextCode}
                onOpenQrModal={handleOpenQrModalById}
                onToggleFavorite={handleToggleFavorite}
                onView={setAccount}
                onDeleteItem={handleDeleteItem}
              />
            )}
          </main>
        </div>
      </div>
      {isWorkspaceDragging && <div className="drop-overlay">{t.empty.dropHint}</div>}
      {bannerNotice && status === 'saved' && !modalOpen && !menuOpen && <div className="notice animate-toast-in" role="status"><CheckCircle2 size={18} />{bannerNotice}</div>}

      {account && (
        <AccountDialog item={account} folders={computedFolders} showIcons={showIcons}
          close={() => setAccount(null)} save={updated => {
            change(prev => ({ ...prev, items: prev.items.map(item => item.id === updated.id ? updated : item) }), t.saved);
            if (selectedFolderId !== 'ALL' && (selectedFolderId === 'FAVORITES' ? !updated.favorite : selectedFolderId !== (updated.folderId || '__unassigned__'))) {
              setSelectedFolderId('ALL');
            }
            setAccount(null);
          }} />
      )}
      {settings && (
        <VaultDialog title={t.settings} close={() => setSettings(false)}>
          <div className="panel-body">
            <label>{t.appearance}
              <select value={darkMode ? 'dark' : 'light'} onChange={e => setDarkMode(e.target.value === 'dark')}>
                <option value="light">{t.header.lightMode}</option>
                <option value="dark">{t.header.darkMode}</option>
              </select>
            </label>
            <label >
              {t.header.languageLabel}
              <select aria-label={t.header.languageLabel} value={locale} onChange={event => {
                const next = resolveLocale(event.target.value, navigator.languages);
                setLocale(next);
                setBannerNotice(null);
                try { localStorage.setItem('vaultotp_locale', next); } catch { /* Session only */ }
              }}>
                {LOCALE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <h3>{t.privacy}</h3>
            <label className="check-field"><input type="checkbox" checked={showIcons} onChange={() => setShowIcons(!showIcons)} />{t.icons}</label>
            <p>{t.iconHint}</p>
            <h3>{t.security}</h3>
            <p>{t.encryptedHint}</p>
            {encrypted ? (
              <div className="data-actions">
                <button className="action secondary" onClick={() => { setSettings(false); lockNow(); }}><Lock size={16} />{t.lockNow}</button>
                <button className="action danger" onClick={() => { void disableEncryption(t.encryptedDisabled); }}>{t.disableLock}</button>
              </div>
            ) : (
              <form className="lock-form" onSubmit={handleEnableLock}>
                <label>{t.passphrase}
                  <input type="password" autoComplete="new-password" value={lockPassphrase} onChange={e => setLockPassphrase(e.target.value)} />
                </label>
                <label>{t.confirmPassphrase}
                  <input type="password" autoComplete="new-password" value={lockConfirm} onChange={e => setLockConfirm(e.target.value)} />
                </label>
                {lockError && !showEncryptedExport && <p role="alert">{lockError}</p>}
                <button type="submit" className="action secondary" disabled={!lockPassphrase || !lockConfirm}><Lock size={16} />{t.enableLock}</button>
              </form>
            )}
            <h3>{t.data}</h3>
            <p>{t.storage}</p>
            <div className="data-actions">
              <button className="action secondary" onClick={() => { setSettings(false); setImportModalTab('json'); }}>{t.header.importJson}</button>
              <button className="action secondary" disabled={!hasItems} onClick={handleExportBackupJson}>{t.header.exportJson}</button>
              <button className="action secondary" disabled={!hasItems} onClick={() => { setLockError(''); setShowEncryptedExport(v => !v); }}>{t.exportEncrypted}</button>
              <button className="action secondary" disabled={!hasItems} onClick={handleExportUriList}>{t.exportUriList}</button>
              <button className="action secondary" disabled={!hasItems} onClick={handleExportMigration}>{t.exportMigration}</button>
              <button className="action danger" disabled={!hasItems} onClick={clearVault}>{t.sidebar.clear}</button>
            </div>
            {showEncryptedExport && hasItems && (
              <form className="lock-form" onSubmit={handleExportEncrypted}>
                <label>{t.passphrase}
                  <input type="password" autoComplete="new-password" value={exportPassphrase} onChange={e => setExportPassphrase(e.target.value)} />
                </label>
                {lockError && <p role="alert">{lockError}</p>}
                <button type="submit" className="action primary" disabled={!exportPassphrase}>{t.exportEncrypted}</button>
              </form>
            )}
          </div>
        </VaultDialog>
      )}
      {/* Modals (lazy-loaded to keep the initial bundle lean) */}
      <Suspense fallback={null}>
        {importModalTab !== null && (
          <ImportModal
            initialTab={importModalTab}
            initialFile={droppedFile}
            existing={vaultState.items}
            onImportResult={handleImportResult}
            onAddSingleItem={handleAddSingleItem}
            onClose={() => { setImportModalTab(null); setDroppedFile(null); }}
          />
        )}

        {qrModalIndex !== null && filteredItems.length > 0 && (
          <QrMigrationModal
            key={filteredItems[qrModalIndex]?.id}
            items={filteredItems}
            activeIndex={qrModalIndex}
            onSelectIndex={(idx) => setQrModalIndex(idx)}
            onClose={() => setQrModalIndex(null)}
          />
        )}
      </Suspense>
    </div>
    </ClockProvider>
  );
}
