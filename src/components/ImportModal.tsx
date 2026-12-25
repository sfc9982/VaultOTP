import { LanguageContext } from './LanguageContext';
import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  FileJson,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  BitwardenParseResult,
  parseBitwardenJson,
  previewImport,
  VaultTotpItem,
} from '../utils/bitwardenParser';
import { buildOtpauthUri, parseTotpField, TotpAlgorithm } from '../utils/totp';

interface ImportModalProps {
  initialFile: File | null;
  existing: VaultTotpItem[];
  initialTab?: 'json' | 'manual';
  onImportResult: (result: BitwardenParseResult, merge: boolean) => void;
  onAddSingleItem: (item: VaultTotpItem) => void;
  onClose: () => void;
}

const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024;

export const ImportModal: React.FC<ImportModalProps> = ({
  initialFile,
  existing,
  initialTab = 'json',
  onImportResult,
  onAddSingleItem,
  onClose,
}) => {
  const t = React.useContext(LanguageContext);
  const [activeTab, setActiveTab] = useState<'json' | 'manual'>(initialTab);
  const [jsonInput, setJsonInput] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const hasItems = existing.length > 0;
  const [preview, setPreview] = useState<BitwardenParseResult | null>(null);
  const [keepDuplicates, setKeepDuplicates] = useState(false);
  const [mergeMode, setMergeMode] = useState(hasItems);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Manual entry state
  const [manualName, setManualName] = useState('');
  const [manualUsername, setManualUsername] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [manualFolder, setManualFolder] = useState(t.sidebar.manualFolder);
  const [manualAlgo, setManualAlgo] = useState<TotpAlgorithm>('SHA1');
  const [manualDigits, setManualDigits] = useState<number>(6);
  const [manualPeriod, setManualPeriod] = useState<number>(30);

  const previewTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (activeTab === 'json' && preview) previewTitle.current?.focus();
  }, [preview, activeTab]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const [file, setFile] = useState(initialFile);

  useEffect(() => {
    if (!file) return;
    setErrorMsg(null);
    setFileName(file.name);
    setJsonInput('');
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setErrorMsg(t.fileTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setJsonInput(String(reader.result));
    reader.onerror = () => setErrorMsg(t.importModal.errReadFailed);
    reader.readAsText(file, 'utf-8');
    return () => reader.abort();
  }, [file, t.fileTooLarge, t.importModal.errReadFailed]);

  const rows = React.useMemo(() => previewImport(preview?.items ?? [], mergeMode ? existing : []),
    [preview, existing, mergeMode]);
  const duplicates = rows.filter(row => row.duplicate).length;
  const selected = rows.filter(row => keepDuplicates || !row.duplicate).map(row => row.item);

  const handleParseTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (preview) {
      if (!selected.length) return;
      if (hasItems && !mergeMode && !window.confirm(t.replace(selected.length))) return;
      onImportResult({ ...preview, items: selected, totpItemsCount: selected.length }, mergeMode);
      onClose();
      return;
    }
    try {
      const parsed = parseBitwardenJson(jsonInput, fileName || t.importModal.pastedSource, t);
      if (parsed.totpItemsCount === 0) {
        setErrorMsg(
          t.importModal.errNoTotpFound(parsed.totalItemsInBackup)
        );
        return;
      }
      setKeepDuplicates(false);
      setPreview(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.notices.parseFailed);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = manualName.trim();
    const trimmedSecret = manualSecret.trim();
    if (!trimmedName) {
      setErrorMsg(t.importModal.errEmptyName);
      return;
    }
    if (!trimmedSecret) {
      setErrorMsg(t.importModal.errEmptySecret);
      return;
    }

    try {
      const parsedTotp = parseTotpField(
        trimmedSecret,
        trimmedName,
        manualUsername.trim() || undefined
      );

      const trimmedSecretLower = trimmedSecret.toLowerCase();
      if (
        !trimmedSecretLower.startsWith('otpauth://') &&
        !trimmedSecretLower.startsWith('steam://')
      ) {
        parsedTotp.algorithm = manualAlgo;
        parsedTotp.digits = manualDigits;
        parsedTotp.period = manualPeriod;
      }

      const otpauthUri = buildOtpauthUri(parsedTotp);
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `manual-${crypto.randomUUID()}`
          : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const newItem: VaultTotpItem = {
        id,
        name: trimmedName,
        username: manualUsername.trim() || parsedTotp.account,
        folderId: 'manual:' + (manualFolder.trim() || t.sidebar.manualFolder),
        folderName: manualFolder.trim() || t.sidebar.manualFolder,
        favorite: false,
        domain: null,
        uri: null,
        notes: null,
        rawTotp: trimmedSecret,
        totp: parsedTotp,
        otpauthUri,
      };

      onAddSingleItem(newItem);
      onClose();
    } catch {
      setErrorMsg(t.invalidKey);
    }
  };

  const secretIsUri = /^(otpauth|steam):\/\//i.test(manualSecret.trim());

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="animate-modal-panel w-full max-w-2xl bg-white dark:bg-[#161C26] border border-[#DCE1E8] dark:border-[#2B3445] rounded-xl shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE1E8] dark:border-[#2B3445]">
          <h2
            id="import-modal-title"
            className="text-base font-semibold text-[#161C26] dark:text-slate-100"
          >
            {t.importModal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.importModal.closeAria}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1D2430] transition-all duration-150 active:scale-90 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-6 pt-3.5 border-b border-[#DCE1E8] dark:border-[#2B3445] flex items-center justify-between gap-4 bg-[#F3F5F8]/50 dark:bg-[#121721]/40">
          <div className="flex items-center gap-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'json'}
              onClick={() => {
                setActiveTab('json');
                setErrorMsg(null);
              }}
              className={`pb-3 text-sm font-medium border-b-2 transition-all duration-150 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'json'
                  ? 'border-[#175DDC] text-[#175DDC] dark:border-[#3B82F6] dark:text-[#60A5FA]'
                  : 'border-transparent text-slate-500 hover:text-[#161C26] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <FileJson className="w-4 h-4" />
              Bitwarden JSON
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manual'}
              onClick={() => {
                setActiveTab('manual');
                setErrorMsg(null);
              }}
              className={`pb-3 text-sm font-medium border-b-2 transition-all duration-150 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'manual'
                  ? 'border-[#175DDC] text-[#175DDC] dark:border-[#3B82F6] dark:text-[#60A5FA]'
                  : 'border-transparent text-slate-500 hover:text-[#161C26] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              {t.importModal.tabManual}
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div
            role="alert"
            className="animate-toast-in mx-6 mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{errorMsg}</div>
          </div>
        )}

        {/* Tab 1: Bitwarden JSON Upload / Paste */}
        {activeTab === 'json' ? (
          <form onSubmit={handleParseTextSubmit} className="animate-card-enter p-6 space-y-4">
            {preview ? (
              <section className="import-preview">
                <h3 ref={previewTitle} tabIndex={-1}>{t.preview} · {t.count(selected.length)}</h3>
                <ul>
                  {rows.map(({ item, duplicate }) => (
                    <li key={item.id}>
                      <span>{item.name} {item.username || item.totp.account}</span>
                      {duplicate && <strong>{t.duplicate}</strong>}
                    </li>
                  ))}
                </ul>
                {preview.skippedInvalidTotp.length > 0 && <p>{t.skippedNotice(preview.skippedInvalidTotp.length)}</p>}
                {duplicates > 0 && <label>
                  <input type="checkbox" checked={keepDuplicates} onChange={e => setKeepDuplicates(e.target.checked)} />
                  {t.keepDuplicates} ({duplicates})
                </label>}
              </section>
            ) : <>
              {/* File Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) {
                    setFile(droppedFile);
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-5 text-center transition-all duration-200 ${
                  isDragging
                    ? 'border-[#175DDC] bg-[#EBF2FC]/60 dark:bg-[#175DDC]/15 scale-[1.01]'
                    : 'border-[#DCE1E8] dark:border-[#2B3445] bg-[#F3F5F8]/60 dark:bg-[#121721]/60 hover:border-[#175DDC]/50 dark:hover:border-[#3B82F6]/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  aria-label={t.importModal.fileInputAria}
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) setFile(selected);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <Upload className="w-6 h-6 text-[#175DDC] dark:text-[#60A5FA] mx-auto mb-2" />
                <div className="text-sm font-medium text-[#161C26] dark:text-slate-200">
                  {t.importModal.dropText}{' '}
                  <button
                    type="button"
                    autoFocus
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#175DDC] dark:text-[#60A5FA] font-semibold hover:underline cursor-pointer"
                  >
                    {t.importModal.chooseFile}
                  </button>
                </div>
              </div>

              {/* Raw JSON Paste Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="bitwarden-json-textarea"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {fileName || t.importModal.pasteLabel}
                  </label>
                </div>
                <textarea
                  id="bitwarden-json-textarea"
                  rows={6}
                  value={jsonInput}
                  onChange={(e) => {
                    setFile(null);
                    setFileName(null);
                    setJsonInput(e.target.value);
                  }}
                  placeholder={'{\n  "encrypted": false,\n  "folders": [...],\n  "items": [\n    {\n      "name": "GitHub",\n      "login": { "username": "user@example.com", "totp": "JBSWY3DPEHPK3PXP" }\n    }\n  ]\n}'}
                  className="w-full font-mono text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg p-3 text-[#161C26] dark:text-slate-200 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
                />
              </div>

            </>}
            {/* Merge Option & Submit */}
            <div className="flex flex-wrap items-center justify-end gap-4 pt-2">
              {hasItems && <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={mergeMode}
                  onChange={e => { setMergeMode(e.target.checked); setKeepDuplicates(false); }}
                  className="rounded border-slate-300 text-[#175DDC] focus:ring-[#175DDC]"
                />
                {mergeMode ? t.importModal.mergeLabel : t.overwrite}
              </label>}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={preview ? () => setPreview(null) : onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  {preview ? t.back : t.importModal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={preview ? !selected.length : !jsonInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#175DDC] hover:bg-[#124BB3] rounded-lg shadow-xs transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {preview ? t.importModal.submitJson : t.preview}
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* Tab 2: Manual Single TOTP Entry */
          <form onSubmit={handleManualSubmit} className="animate-card-enter p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="manual-service-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.importModal.serviceName}
                </label>
                <input
                  autoFocus
                  id="manual-service-name"
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder={t.importModal.servicePlaceholder}
                  className="w-full text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
                />
              </div>
              <div>
                <label
                  htmlFor="manual-username"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.importModal.accountName}
                </label>
                <input
                  id="manual-username"
                  type="text"
                  value={manualUsername}
                  onChange={(e) => setManualUsername(e.target.value)}
                  placeholder={t.importModal.accountPlaceholder}
                  className="w-full text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="manual-totp-secret"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                {t.importModal.secretLabel}
              </label>
              <input
                id="manual-totp-secret"
                type="text"
                value={manualSecret}
                onChange={(e) => setManualSecret(e.target.value)}
                placeholder={t.importModal.secretPlaceholder}
                className="w-full font-mono text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label
                  htmlFor="manual-folder"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.table.folder}
                </label>
                <input
                  id="manual-folder"
                  type="text"
                  value={manualFolder}
                  onChange={(e) => setManualFolder(e.target.value)}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC]"
                />
              </div>
              <div>
                <label
                  htmlFor="manual-algo"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.importModal.algoLabel}
                </label>
                <select
                  id="manual-algo"
                  value={manualAlgo}
                  disabled={secretIsUri}
                  onChange={(e) => setManualAlgo(e.target.value as TotpAlgorithm)}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] disabled:opacity-50"
                >
                  <option value="SHA1">SHA-1</option>
                  <option value="SHA256">SHA-256</option>
                  <option value="SHA512">SHA-512</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="manual-digits"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.importModal.digitsLabel}
                </label>
                <select
                  id="manual-digits"
                  value={manualDigits}
                  disabled={secretIsUri}
                  onChange={(e) => setManualDigits(Number(e.target.value))}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] disabled:opacity-50"
                >
                  <option value={6}>{t.digits(6)}</option>
                  <option value={8}>{t.digits(8)}</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="manual-period"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.importModal.periodLabel}
                </label>
                <select
                  id="manual-period"
                  value={manualPeriod}
                  disabled={secretIsUri}
                  onChange={(e) => setManualPeriod(Number(e.target.value))}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] disabled:opacity-50"
                >
                  <option value={30}>{t.seconds(30)}</option>
                  <option value={60}>{t.seconds(60)}</option>
                </select>
              </div>
            </div>
            {secretIsUri && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.uriOverridesParams}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] transition-all duration-150 active:scale-[0.97] cursor-pointer"
              >
                {t.importModal.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#175DDC] hover:bg-[#124BB3] rounded-lg shadow-xs transition-all duration-150 active:scale-[0.97] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                {t.importModal.submitManual}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
