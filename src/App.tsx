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
          name: item.folderName || '未分类条目',
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [vaultState.items]);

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
        item.folderName.toLowerCase().includes(q) ||
        (item.domain && item.domain.toLowerCase().includes(q)) ||
        item.totp.issuer.toLowerCase().includes(q)
      );
    });
  }, [vaultState.items, selectedFolderId, searchQuery]);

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
      showTransientNotice(`已导入 ${result.totpItemsCount} 个验证码`);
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
      showTransientNotice(`已合并 ${result.totpItemsCount} 个验证码`);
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
    showTransientNotice(`已添加「${newItem.name}」`);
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
    if (!target || !window.confirm('移除「' + target.name + '」的验证密钥？此操作无法撤销。')) return;
    if (computedFolders.some(f => f.id === selectedFolderId && f.count === 1)) resetFilters();
    setVaultState((prev) => {
      const nextItems = prev.items.filter((item) => item.id !== id);
      return {
        ...prev,
        items: nextItems,
        totpItemsCount: nextItems.length,
      };
    });
    showTransientNotice(`已移除「${target.name}」`);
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
    showTransientNotice(`已导出 ${vaultState.items.length} 个条目`);
  };

  const allInlineExpanded = filteredItems.length > 0 && filteredItems.every(item => expandedQrIds.has(item.id));
  const hasItems = vaultState.items.length > 0;
  const sections = [
    { id: 'ALL', name: '全部验证码', count: vaultState.items.length, icon: KeyRound },
    { id: 'FAVORITES', name: '收藏夹', count: favoritesCount, icon: Star },
    ...computedFolders.map(folder => ({ ...folder, icon: Folder })),
  ];
  const current = sections.find(section => section.id === selectedFolderId) ?? sections[0];

  function resetFilters() {
    setSelectedFolderId('ALL');
    setSearchQuery('');
  }

  function clearVault() {
    if (!window.confirm('清空本浏览器中的全部 ' + vaultState.items.length + ' 个验证密钥？此操作无法撤销。')) return;
    resetFilters();
    setExpandedQrIds(new Set());
    setVaultState(EMPTY_VAULT_STATE);
    showTransientNotice('已清空验证器');
  }

  return (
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
        {menuOpen && <button className="scrim mobile" aria-label="收起导航" onClick={() => setMenuOpen(false)} />}
        <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
          <div className="brand"><Shield fill="#3478ef" size={33} /><span>VaultOTP</span>
            <button className="mobile" aria-label="关闭导航" onClick={() => setMenuOpen(false)}><X /></button>
          </div>
          <nav aria-label="验证器" onClick={() => setMenuOpen(false)}>
            <h2>我的验证器</h2>
            {sections.map(({ id, name, count, icon: Icon }, index) => (
              <React.Fragment key={id}>
                {index === 2 && <h2>文件夹</h2>}
                <button aria-current={id === selectedFolderId ? 'page' : undefined}
                  onClick={() => { setSelectedFolderId(id); setSearchQuery(''); }}>
                  <Icon /><span className="truncate" title={name}>{name}</span><small>{count}</small>
                </button>
              </React.Fragment>
            ))}
            <h2>工具</h2>
            <button onClick={() => setImportModalTab('json')}><Upload />导入数据</button>
            <button disabled={!filteredItems.length} onClick={() => setQrModalIndex(0)}><QrCode />批量扫码迁移</button>
            <button disabled={!hasItems} onClick={handleExportBackupJson}><Download />导出 JSON</button>
          </nav>
          <div className="side-bottom">
            <label className="icon-setting" title="向 Bitwarden 图标服务请求网站域名对应的图标">
              <input type="checkbox" checked={showIcons} onChange={() => setShowIcons(!showIcons)} />
              显示网站图标
            </label>
            {hasItems && <button onClick={clearVault}><Trash2 />清空验证器</button>}
            <div><Monitor />密钥仅存于此浏览器</div>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="topbar">
            <button className="mobile" aria-label="打开导航" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu /></button>
            <div className="search-box">
              <Search size={19} />
              <input ref={searchRef} value={searchQuery} aria-label="搜索验证码" placeholder="搜索服务或账号"
                onChange={event => setSearchQuery(event.target.value)}
                onKeyDown={event => { if (event.key === 'Escape') setSearchQuery(''); }} />
              {searchQuery ? <button aria-label="清除搜索" onClick={() => { setSearchQuery(''); searchRef.current?.focus(); }}><X size={17} /></button> : <kbd>Ctrl K</kbd>}
            </div>
            <button className="theme" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? '切换到浅色外观' : '切换到深色外观'}>
              {darkMode ? <Sun /> : <Moon />}
            </button>
          </header>
          <main className="vault">
            <div className="heading">
              <h1 className="truncate" title={current.name}>{current.name}</h1>
              <button className="action primary" onClick={() => setImportModalTab('manual')}><Plus />添加密钥</button>
            </div>
            {hasItems && <div className="tools">
              <span role="status">{filteredItems.length} 个条目</span>
              <label><input type="checkbox" checked={showNextCode} onChange={() => setShowNextCode(!showNextCode)} />显示下一组</label>
              {viewMode === 'grid' && filteredItems.length > 0 && <button onClick={handleToggleAllInlineQr}><QrCode />{allInlineExpanded ? '收起二维码' : '展开二维码'}</button>}
              <div className="view-toggle">
                <button aria-label="列表视图" title="列表视图" aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')}><List /></button>
                <button aria-label="卡片视图" title="卡片视图" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}><LayoutGrid /></button>
              </div>
            </div>}
            {!hasItems && selectedFolderId === 'ALL' && !searchQuery.trim() ? (
              <section className="empty-panel">
                <div className="illustration" aria-hidden="true">
                  <div className="ticket"><i /><b>••• •••</b><em /></div>
                  <ShieldCheck className="seal" strokeWidth={1.6} />
                </div>
                <h2>添加第一个验证码</h2>
                <p>从 Bitwarden 导入 JSON 备份，或手动添加验证密钥。</p>
                <button className="action primary" onClick={() => setImportModalTab('json')}><Upload />导入 Bitwarden JSON</button>
                <small>也可以将 JSON 文件拖到此处</small>
              </section>
            ) : filteredItems.length === 0 ? (
              <section className="empty-panel">
                {searchQuery.trim() ? <SearchX size={44} /> : <Star size={44} />}
                <h2>{searchQuery.trim() ? '没有匹配的验证码' : '暂无收藏'}</h2>
                <p>{searchQuery.trim() ? '试试其他服务名称、账号或域名。' : '点击条目旁的星标，即可在这里快速找到它。'}</p>
                <button className="action primary" onClick={resetFilters}>查看全部验证码</button>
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
      {isWorkspaceDragging && <div className="drop-overlay">松开以导入 Bitwarden JSON</div>}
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
  );
}
