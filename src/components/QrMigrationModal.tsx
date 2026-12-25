import { CopyFallback } from './CopyFallback';
import { LanguageContext } from './LanguageContext';
import { useClockMs } from './ClockContext';
import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  Smartphone,
  Download,
} from 'lucide-react';
import { VaultTotpItem } from '../utils/bitwardenParser';
import { generateTotp } from '../utils/totp';
import { copyToClipboard } from '../utils/clipboard';

interface QrMigrationModalProps {
  items: VaultTotpItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export const QrMigrationModal: React.FC<QrMigrationModalProps> = ({
  items,
  activeIndex,
  onSelectIndex,
  onClose,
}) => {
  const t = React.useContext(LanguageContext);
  const nowMs = useClockMs();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [copiedField, setCopiedField] = useState<'uri' | 'secret' | 'otp' | null>(null);
  const [manualCopy, setManualCopy] = useState('');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIndex = Math.max(0, Math.min(activeIndex, items.length - 1));
  const currentItem = items[safeIndex];

  useEffect(() => {
    setShowSecret(false);
    setCopiedField(null);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [safeIndex]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!currentItem) return;
    let cancelled = false;

    QRCode.toDataURL(currentItem.otpauthUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(t.qrError);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentItem, t.qrError]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (manualCopy) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        onSelectIndex(safeIndex - 1);
      } else if (e.key === 'ArrowRight' && safeIndex < items.length - 1) {
        onSelectIndex(safeIndex + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [safeIndex, items.length, onSelectIndex, onClose, manualCopy]);

  if (!currentItem) return null;

  const liveOtp = generateTotp(currentItem.totp, nowMs);

  const handleCopy = async (text: string, field: 'uri' | 'secret' | 'otp') => {
    const ok = await copyToClipboard(text);
    if (!ok) return setManualCopy(text);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopiedField(field);
    copyTimerRef.current = setTimeout(() => {
      setCopiedField(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl || qrError) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const safeName =
      currentItem.name.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || 'totp';
    a.download = `${safeName}-totp-qr.png`;
    a.click();
  };

  const maskedOtpauthUri = currentItem.otpauthUri.replace(
    /([?&]secret=)[^&]*/i,
    '$1••••••••••••'
  );

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      {manualCopy && <CopyFallback value={manualCopy} close={() => setManualCopy('')} />}
      <div className="animate-modal-panel w-full max-w-xl bg-white dark:bg-[#161C26] border border-[#DCE1E8] dark:border-[#2B3445] rounded-xl shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE1E8] dark:border-[#2B3445]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-4 h-4 text-[#175DDC] dark:text-[#60A5FA] shrink-0" />
            <h2
              id="qr-modal-title"
              className="text-base font-semibold text-[#161C26] dark:text-slate-100 truncate"
            >
              {t.qrModal.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.qrModal.closeAria}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1D2430] transition-all duration-150 active:scale-90 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div key={currentItem.id} className="animate-card-enter p-3 sm:p-6">
          {/* Carousel Step Indicator & Navigation */}
          <div className="flex items-center justify-between flex-wrap gap-2 sm:gap-4 mb-5">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => onSelectIndex(safeIndex - 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#161C26] dark:text-slate-200 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {t.qrModal.prev}
            </button>

            <div className="text-center min-w-0 order-first w-full sm:order-none sm:w-auto sm:flex-1">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {safeIndex + 1} / {items.length}
              </div>
              <div className="text-lg font-bold text-[#161C26] dark:text-slate-100 truncate mt-0.5">
                {currentItem.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {currentItem.username || currentItem.totp.account}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {currentItem.folderId ? currentItem.folderName : t.sidebar.unassigned}
              </div>
            </div>

            <button
              type="button"
              disabled={safeIndex >= items.length - 1}
              onClick={() => onSelectIndex(safeIndex + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#161C26] dark:text-slate-200 bg-[#F3F5F8] dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D] disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.qrModal.next}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* QR Code & Live OTP Split */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-[#F3F5F8]/70 dark:bg-[#121721]/80 border border-[#DCE1E8] dark:border-[#2B3445] rounded-xl p-3 sm:p-5">
            {/* QR Code Pad */}
            <div className="sm:col-span-6 flex flex-col items-center justify-center">
              <div
                data-testid="qr-code-container"
                className="bg-white p-3 rounded-xl border border-[#DCE1E8] shadow-sm flex items-center justify-center w-56 h-56 transition-transform duration-200 hover:scale-[1.02]"
              >
                {qrError ? (
                  <p className="text-xs text-red-600 text-center px-3">{qrError}</p>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={t.card.qrAlt(currentItem.name)}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-48 h-48 bg-slate-100 animate-pulse rounded-lg" />
                )}
              </div>
              <button
                type="button"
                disabled={!qrDataUrl || Boolean(qrError)}
                onClick={handleDownloadQr}
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-[#175DDC] dark:hover:text-[#60A5FA] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t.qrModal.downloadQr}
              </button>
            </div>

            {/* Live Verification & Metadata */}
            <div className="sm:col-span-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.qrModal.currentCode}
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    key={`modal-code-${liveOtp.counter}`}
                    className="animate-otp-refresh text-2xl font-bold font-mono tracking-wider text-[#161C26] dark:text-slate-100 tabular-nums"
                  >
                    {liveOtp.formattedCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(liveOtp.code, 'otp')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#175DDC] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedField === 'otp' ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> {t.card.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> {t.card.copy}
                      </>
                    )}
                  </button>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {t.qrModal.remaining(liveOtp.remainingSeconds)} · {t.nextCodeLabel} {liveOtp.formattedNextCode}
                </div>
              </div>

              <div className="border-t border-[#DCE1E8] dark:border-[#2B3445] pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                  <span>{t.qrModal.params}</span>
                  <span className="font-mono text-[#161C26] dark:text-slate-200 tabular-nums">
                    {currentItem.totp.algorithm} · {t.digits(currentItem.totp.digits)} ·{' '}
                    {t.seconds(currentItem.totp.period)}
                  </span>
                </div>

                {/* Base32 Secret */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{t.qrModal.secretLabel}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSecret((v) => !v)}
                        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-[#161C26] dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showSecret ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> {t.qrModal.hide}
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> {t.qrModal.show}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(currentItem.totp.secret, 'secret')}
                        className="inline-flex items-center gap-1 text-[#175DDC] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {copiedField === 'secret' ? t.card.copied : t.qrModal.copySecret}
                      </button>
                    </div>
                  </div>
                  <div className="font-mono text-xs bg-white dark:bg-[#161C26] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-2.5 py-1.5 text-[#161C26] dark:text-slate-200 break-all select-all">
                    {showSecret ? currentItem.totp.secret : '••••••••••••'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Standard otpauth:// URI bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span>{t.qrModal.uriLabel}</span>
              <button
                type="button"
                onClick={() => handleCopy(currentItem.otpauthUri, 'uri')}
                className="inline-flex items-center gap-1 font-medium text-[#175DDC] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                {copiedField === 'uri' ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> {t.card.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> {t.qrModal.copyUri}
                  </>
                )}
              </button>
            </div>
            <div className="font-mono text-xs bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] rounded-lg px-3 py-2 text-slate-600 dark:text-slate-400 truncate select-all">
              {showSecret ? currentItem.otpauthUri : maskedOtpauthUri}
            </div>
          </div>
        </div>

        {/* Quick Account Dots / Jump Bar */}
        {items.length > 1 && (
          <div className="px-6 py-3 bg-[#F3F5F8]/70 dark:bg-[#121721]/80 border-t border-[#DCE1E8] dark:border-[#2B3445] flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {t.qrModal.quickJump}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto py-1">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
                    idx === safeIndex
                      ? 'bg-[#175DDC] text-white shadow-2xs'
                      : 'bg-white dark:bg-[#1D2430] text-slate-600 dark:text-slate-300 border border-[#DCE1E8] dark:border-[#2B3445] hover:bg-[#E4E9F0] dark:hover:bg-[#252E3D]'
                  }`}
                >
                  {idx + 1}. {item.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
