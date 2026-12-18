/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Trash2,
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
  Languages,
} from 'lucide-react';
import {
  BitwardenParseResult,
  exportToBitwardenJson,
  VaultTotpItem,
} from './utils/bitwardenParser';
import { TotpCard } from './components/TotpCard';
import { TotpTableView } from './components/TotpTableView';
import { QrMigrationModal } from './components/QrMigrationModal';
import { ImportModal } from './components/ImportModal';

import { LOCALE_OPTIONS, TRANSLATIONS, resolveLocale } from './utils/i18n';
import { LanguageContext } from './components/LanguageContext';

const STORAGE_KEY = 'vaultotp_bitwarden_state_v2';

const EMPTY_VAULT_STATE: BitwardenParseResult = {
  items: [],
  folders: [],
  totalItemsInBackup: 0,
  loginItemsInBackup: 0,
  totpItemsCount: 0,
  skippedInvalidTotp: [],
  sourceLabel: '',
};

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

  const [vaultState, setVaultState] = useState<BitwardenParseResult>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsedSaved = JSON.parse(saved) as BitwardenParseResult;
        if (parsedSaved && Array.isArray(parsedSaved.items)) {
          return {
            ...parsedSaved,
            items: parsedSaved.items.map(item => item.folderId === 'folder-manual'
              ? { ...item, folderId: 'manual:' + item.folderName }
              : item),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return EMPTY_VAULT_STATE;
  });

  const [darkMode, setDarkMode] = useState(() => preference('theme') === 'dark');
  const [showIcons, setShowIcons] = useState(() => preference('icons') !== 'off');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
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
  const modalOpen = importModalTab !== null || qrModalIndex !== null;

  useEffect(() => {
    if (modalOpen) {
      const firstField = document.getElementById('manual-service-name');
      (firstField ?? document.querySelector<HTMLElement>('[role="dialog"] button'))?.focus();
    } else if (focusOrigin.current) {
      focusOrigin.current.focus();
      focusOrigin.current = null;
    }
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

  // Persist current items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vaultState));
    } catch {
      // ignore quota error
    }
  }, [vaultState]);

  // 1-second synchronized tick timer (only updates React state when the integer second changes)
  useEffect(() => {
    const timer = setInterval(() => {
      const currentSecMs = Math.floor(Date.now() / 1000) * 1000;
      setNowMs((prev) => (Math.floor(prev / 1000) * 1000 !== currentSecMs ? currentSecMs : prev));
    }, 250);
    return () => clearInterval(timer);
  }, []);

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
      return (
        item.name.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        (item.folderId ? item.folderName : t.sidebar.unassigned).toLowerCase().includes(q) ||
        (item.domain && item.domain.toLowerCase().includes(q)) ||
        item.totp.issuer.toLowerCase().includes(q)
      );
    });
  }, [vaultState.items, selectedFolderId, searchQuery, t]);

  const showTransientNotice = (msg: string) => {
    setBannerNotice(msg);
    setTimeout(() => {
      setBannerNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleImportResult = (result: BitwardenParseResult, merge: boolean) => {
    resetFilters();
    if (!merge) {
      setVaultState(result);
      setExpandedQrIds(new Set());
      showTransientNotice(t.notices.importedCount(result.totpItemsCount));
    } else {
      setVaultState((prev) => {
        const existingIds = new Set(prev.items.map((i) => i.id));
        const mergedItems = [...prev.items];
        let added = 0;
        for (const item of result.items) {
          const uniqueItem = existingIds.has(item.id)
            ? { ...item, id: `${item.id}-${Date.now()}-${added}` }
            : item;
          mergedItems.push(uniqueItem);
          added++;
        }
        return {
          ...result,
          items: mergedItems,
          totpItemsCount: mergedItems.length,
          sourceLabel: `${prev.sourceLabel} + ${result.sourceLabel}`,
        };
      });
      showTransientNotice(t.notices.mergedCount(result.totpItemsCount));
    }
  };

  const handleAddSingleItem = (newItem: VaultTotpItem) => {
    resetFilters();
    const folder = computedFolders.find(f => f.name === newItem.folderName);
    const folderId = folder?.id === '__unassigned__' ? null : folder?.id ?? newItem.folderId;
    setVaultState((prev) => ({
      ...prev,
      items: [{ ...newItem, folderId }, ...prev.items],
      totpItemsCount: prev.items.length + 1,
    }));
    showTransientNotice(t.notices.addedItem(newItem.name));
  };

  const handleToggleFavorite = (id: string) => {
    setVaultState((prev) => ({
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
    setVaultState((prev) => {
      const nextItems = prev.items.filter((item) => item.id !== id);
      return {
        ...prev,
        items: nextItems,
        totpItemsCount: nextItems.length,
      };
    });
    showTransientNotice(t.notices.deletedItem(target.name));
  };

  const handleToggleInlineQr = (id: string) => {
    setExpandedQrIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleAllInlineQr = () => {
    if (allInlineExpanded) {
      setExpandedQrIds(new Set());
    } else {
      setExpandedQrIds(new Set(filteredItems.map((i) => i.id)));
    }
  };

  const handleOpenQrModalById = (id: string) => {
    const index = filteredItems.findIndex(item => item.id === id);
    if (index >= 0) setQrModalIndex(index);
  };

  const handleExportBackupJson = () => {
    if (vaultState.items.length === 0) return;
    const jsonStr = exportToBitwardenJson(vaultState.items);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitwarden-totp-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showTransientNotice(t.notices.exportedCount(vaultState.items.length));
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
    setVaultState(EMPTY_VAULT_STATE);
    showTransientNotice(t.notices.cleared);
  }

  return (
    <LanguageContext.Provider value={t}>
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
          <nav aria-label={t.vault} onClick={() => setMenuOpen(false)}>
            <h2>{t.vault}</h2>
            {sections.map(({ id, name, count, icon: Icon }, index) => (
              <React.Fragment key={id}>
                {index === 2 && <h2>{t.sidebar.folders}</h2>}
                <button aria-current={id === selectedFolderId ? 'page' : undefined}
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
            <label className="icon-setting" title={t.iconHint}>
              <input type="checkbox" checked={showIcons} onChange={() => setShowIcons(!showIcons)} />
              {t.icons}
            </label>
            {hasItems && <button onClick={clearVault}><Trash2 />{t.sidebar.clear}</button>}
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
            <label className="locale-picker" title={t.header.languageLabel}>
              <Languages size={19} />
              <select aria-label={t.header.languageLabel} value={locale} onChange={event => {
                const next = resolveLocale(event.target.value, navigator.languages);
                setLocale(next);
                setBannerNotice(null);
                try { localStorage.setItem('vaultotp_locale', next); } catch { /* Session only */ }
              }}>
                {LOCALE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <button className="theme" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? t.header.switchToLight : t.header.switchToDark}>
              {darkMode ? <Sun /> : <Moon />}
            </button>
          </header>
          <main className="vault">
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
                    nowMs={nowMs}
                    showIcons={showIcons}
                    showNextCode={showNextCode}
                    inlineQrExpanded={expandedQrIds.has(item.id)}
                    onToggleInlineQr={handleToggleInlineQr}
                    onOpenQrModal={handleOpenQrModalById}
                    onToggleFavorite={handleToggleFavorite}
                    onDeleteItem={handleDeleteItem}
                  />
                ))}
              </div>
            ) : (
              <TotpTableView
                items={filteredItems}
                nowMs={nowMs}
                showIcons={showIcons}
                showNextCode={showNextCode}
                onOpenQrModal={handleOpenQrModalById}
                onToggleFavorite={handleToggleFavorite}
                onDeleteItem={handleDeleteItem}
              />
            )}
          </main>
        </div>
      </div>
      {isWorkspaceDragging && <div className="drop-overlay">{t.empty.dropHint}</div>}
      {bannerNotice && !modalOpen && !menuOpen && <div className="notice animate-toast-in" role="status"><CheckCircle2 size={18} />{bannerNotice}</div>}

      {/* Modals */}
      {importModalTab !== null && (
        <ImportModal
          initialTab={importModalTab}
          initialFile={droppedFile}
          hasItems={hasItems}
          onImportResult={handleImportResult}
          onAddSingleItem={handleAddSingleItem}
          onClose={() => { setImportModalTab(null); setDroppedFile(null); }}
        />
      )}

      {qrModalIndex !== null && filteredItems.length > 0 && (
        <QrMigrationModal
          items={filteredItems}
          activeIndex={qrModalIndex}
          nowMs={nowMs}
          onSelectIndex={(idx) => setQrModalIndex(idx)}
          onClose={() => setQrModalIndex(null)}
        />
      )}
    </div>
    </LanguageContext.Provider>
  );
}
