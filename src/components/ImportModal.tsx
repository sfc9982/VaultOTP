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
  VaultTotpItem,
} from '../utils/bitwardenParser';
import { buildOtpauthUri, parseTotpField, TotpAlgorithm } from '../utils/totp';

interface ImportModalProps {
  initialFile: File | null;
  hasItems: boolean;
  initialTab?: 'json' | 'manual';
  onImportResult: (result: BitwardenParseResult, merge: boolean) => void;
  onAddSingleItem: (item: VaultTotpItem) => void;
  onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  initialFile,
  hasItems,
  initialTab = 'json',
  onImportResult,
  onAddSingleItem,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'json' | 'manual'>(initialTab);
  const [jsonInput, setJsonInput] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [mergeMode, setMergeMode] = useState(hasItems);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Manual entry state
  const [manualName, setManualName] = useState('');
  const [manualUsername, setManualUsername] = useState('');
  const [manualSecret, setManualSecret] = useState('');
  const [manualFolder, setManualFolder] = useState('手动添加');
  const [manualAlgo, setManualAlgo] = useState<TotpAlgorithm>('SHA1');
  const [manualDigits, setManualDigits] = useState<number>(6);
  const [manualPeriod, setManualPeriod] = useState<number>(30);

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
    const reader = new FileReader();
    reader.onload = () => setJsonInput(String(reader.result));
    reader.onerror = () => setErrorMsg('读取本地文件失败，请重试。');
    reader.readAsText(file, 'utf-8');
    return () => reader.abort();
  }, [file]);

  const handleParseTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const parsed = parseBitwardenJson(jsonInput, fileName || '粘贴的 JSON 备份');
      if (parsed.totpItemsCount === 0) {
        setErrorMsg(
          `JSON 解析成功（共 ${parsed.totalItemsInBackup} 个条目），但其中没有任何包含 TOTP 密钥 (login.totp) 的项目。`
        );
        return;
      }
      if (hasItems && !mergeMode && !window.confirm('用导入的 ' + parsed.totpItemsCount + ' 个条目替换所有现有密钥？此操作无法撤销。')) return;
      onImportResult(parsed, mergeMode);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'JSON 解析失败');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedName = manualName.trim();
    const trimmedSecret = manualSecret.trim();
    if (!trimmedName) {
      setErrorMsg('请输入服务或平台名称（例如 GitHub、Google）。');
      return;
    }
    if (!trimmedSecret) {
      setErrorMsg('请输入 Base32 格式的 TOTP 密钥或 otpauth:// 链接。');
      return;
    }

    try {
      const parsedTotp = parseTotpField(
        trimmedSecret,
        trimmedName,
        manualUsername.trim() || undefined
      );

      if (
        !trimmedSecret.toLowerCase().startsWith('otpauth://') &&
        !trimmedSecret.toLowerCase().startsWith('steam://')
      ) {
        parsedTotp.algorithm = manualAlgo;
        parsedTotp.digits = manualDigits;
        parsedTotp.period = manualPeriod;
      }

      const otpauthUri = buildOtpauthUri(parsedTotp);
      const newItem: VaultTotpItem = {
        id: `manual-${Date.now()}`,
        name: trimmedName,
        username: manualUsername.trim() || parsedTotp.account,
        folderId: 'manual:' + (manualFolder.trim() || '手动添加'),
        folderName: manualFolder.trim() || '手动添加',
        favorite: false,
        domain: null,
        uri: null,
        notes: '手动添加的 TOTP 令牌',
        rawTotp: trimmedSecret,
        totp: parsedTotp,
        otpauthUri,
      };

      onAddSingleItem(newItem);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '无效的 TOTP 密钥');
    }
  };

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
            导入与添加
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导入弹窗"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1D2430] transition-all duration-150 active:scale-90 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-6 pt-3.5 border-b border-[#DCE1E8] dark:border-[#2B3445] flex items-center justify-between gap-4 bg-[#F3F5F8]/50 dark:bg-[#121721]/40">
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-pressed={activeTab === 'json'}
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
              aria-pressed={activeTab === 'manual'}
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
              手动输入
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
                aria-label="选择 Bitwarden JSON 备份文件"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) setFile(selected);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-[#175DDC] dark:text-[#60A5FA] mx-auto mb-2" />
              <div className="text-sm font-medium text-[#161C26] dark:text-slate-200">
                拖拽 <code className="font-mono text-xs">.json</code> 文件到此处，或{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[#175DDC] dark:text-[#60A5FA] font-semibold hover:underline cursor-pointer"
                >
                  选择文件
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
                  {fileName || '粘贴 Bitwarden JSON 文本'}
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

            {/* Merge Option & Submit */}
            <div className="flex flex-wrap items-center justify-end gap-4 pt-2">
              {hasItems && <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={mergeMode}
                  onChange={(e) => setMergeMode(e.target.checked)}
                  className="rounded border-slate-300 text-[#175DDC] focus:ring-[#175DDC]"
                />
                {mergeMode ? '合并并保留已有条目' : '已关闭合并，将替换全部条目'}
              </label>}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!jsonInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#175DDC] hover:bg-[#124BB3] rounded-lg shadow-xs transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  确认导入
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
                  服务 / 平台名称 *
                </label>
                <input
                  id="manual-service-name"
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="例如: GitHub / AWS / 阿里云"
                  className="w-full text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
                />
              </div>
              <div>
                <label
                  htmlFor="manual-username"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  账户名 / 邮箱
                </label>
                <input
                  id="manual-username"
                  type="text"
                  value={manualUsername}
                  onChange={(e) => setManualUsername(e.target.value)}
                  placeholder="例如: dev@example.com"
                  className="w-full text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="manual-totp-secret"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                TOTP 密钥 (Base32) 或 otpauth:// / steam:// 链接 *
              </label>
              <input
                id="manual-totp-secret"
                type="text"
                value={manualSecret}
                onChange={(e) => setManualSecret(e.target.value)}
                placeholder="例如: JBSWY3DPEHPK3PXP 或 otpauth://totp/..."
                className="w-full font-mono text-sm bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC] dark:focus:border-[#3B82F6] transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label
                  htmlFor="manual-folder"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  所属文件夹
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
                  哈希算法
                </label>
                <select
                  id="manual-algo"
                  value={manualAlgo}
                  onChange={(e) => setManualAlgo(e.target.value as TotpAlgorithm)}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC]"
                >
                  <option value="SHA1">SHA1 (默认)</option>
                  <option value="SHA256">SHA256</option>
                  <option value="SHA512">SHA512</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="manual-digits"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  验证码位数
                </label>
                <select
                  id="manual-digits"
                  value={manualDigits}
                  onChange={(e) => setManualDigits(Number(e.target.value))}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC]"
                >
                  <option value={6}>6 位数字</option>
                  <option value={8}>8 位数字</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="manual-period"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  刷新周期
                </label>
                <select
                  id="manual-period"
                  value={manualPeriod}
                  onChange={(e) => setManualPeriod(Number(e.target.value))}
                  className="w-full text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-2 text-[#161C26] dark:text-slate-100 focus:outline-none focus:border-[#175DDC]"
                >
                  <option value={30}>30 秒</option>
                  <option value={60}>60 秒</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] transition-all duration-150 active:scale-[0.97] cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#175DDC] hover:bg-[#124BB3] rounded-lg shadow-xs transition-all duration-150 active:scale-[0.97] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                添加到验证器
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
