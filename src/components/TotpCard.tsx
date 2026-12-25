import { CopyFallback } from './CopyFallback';
import { LanguageContext } from './LanguageContext';
import { useClockMs } from './ClockContext';
import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  QrCode,
  Star,
  Eye,
  EyeOff,
  Trash2,
  ArrowRight,
  Maximize2,
} from 'lucide-react';
import { VaultTotpItem } from '../utils/bitwardenParser';
import { SiteIcon } from './SiteIcon';
import { generateTotp } from '../utils/totp';
import { copyToClipboard } from '../utils/clipboard';

let qrcodeModulePromise: Promise<typeof import('qrcode')> | null = null;

function loadQrCode() {
  if (!qrcodeModulePromise) {
    qrcodeModulePromise = import('qrcode').catch((err) => {
      qrcodeModulePromise = null;
      throw err;
    });
  }
  return qrcodeModulePromise;
}

interface TotpCardProps {
  item: VaultTotpItem;
  showIcons: boolean;
  showNextCode: boolean;
  inlineQrExpanded: boolean;
  onToggleInlineQr: (id: string) => void;
  onOpenQrModal: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onView: (item: VaultTotpItem) => void;
  onDeleteItem: (id: string) => void;
}

const TotpCardImpl: React.FC<TotpCardProps> = ({
  item,
  showIcons,
  showNextCode,
  inlineQrExpanded,
  onToggleInlineQr,
  onOpenQrModal,
  onToggleFavorite,
  onView,
  onDeleteItem,
}) => {
  const t = React.useContext(LanguageContext);
  const nowMs = useClockMs();
  const [copiedOtp, setCopiedOtp] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [inlineQrUrl, setInlineQrUrl] = useState<string>('');
  const [inlineQrError, setInlineQrError] = useState(false);
  const [manualCopy, setManualCopy] = useState('');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const period = item.totp.period > 0 ? item.totp.period : 30;
  const remainingPreview = period - (Math.floor(nowMs / 1000) % period);
  const showNextBadge = showNextCode || remainingPreview <= 6;
  const otp = generateTotp(item.totp, nowMs, { includeNext: showNextBadge });
  const isExpiring = otp.remainingSeconds <= 5;
  const isWarning = otp.remainingSeconds > 5 && otp.remainingSeconds <= 10;

  // Lock initial cycle phase per counter window so the CSS linear animation
  // interpolates uniformly at 60fps without resetting on 1-second state ticks.
  const cycleSyncRef = useRef<{ counter: number; period: number; elapsedSec: number } | null>(
    null
  );
  if (
    !cycleSyncRef.current ||
    cycleSyncRef.current.counter !== otp.counter ||
    cycleSyncRef.current.period !== otp.period
  ) {
    const liveClockMs = Math.abs(Date.now() - nowMs) < 2000 ? Date.now() : nowMs;
    const elapsedSec = Math.max(
      0,
      Math.min(otp.period, (liveClockMs / 1000) % otp.period)
    );
    cycleSyncRef.current = {
      counter: otp.counter,
      period: otp.period,
      elapsedSec,
    };
  }
  const negativeDelay = `-${cycleSyncRef.current.elapsedSec.toFixed(3)}s`;

  useEffect(() => {
    setInlineQrUrl('');
    setInlineQrError(false);
  }, [item.otpauthUri]);

  useEffect(() => {
    if (!inlineQrExpanded) return;
    let cancelled = false;
    setInlineQrError(false);
    loadQrCode()
      .then((mod) => {
        const api = 'default' in mod && mod.default ? (mod.default as typeof mod) : mod;
        return api.toDataURL(item.otpauthUri, {
          width: 176,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#161c26',
            light: '#ffffff',
          },
        });
      })
      .then((url) => {
        if (!cancelled) setInlineQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setInlineQrError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [inlineQrExpanded, item.otpauthUri]);

  const handleCopyOtp = async () => {
    const ok = await copyToClipboard(otp.code);
    if (!ok) return setManualCopy(otp.code);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopiedOtp(true);
    copyTimerRef.current = setTimeout(() => {
      setCopiedOtp(false);
      copyTimerRef.current = null;
    }, 1500);
  };

  const progressColor = isExpiring
    ? 'bg-red-500 dark:bg-red-500'
    : isWarning
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-[#175DDC] dark:bg-[#3B82F6]';

  const ringStrokeColor = isExpiring
    ? 'stroke-red-500 dark:stroke-red-500'
    : isWarning
      ? 'stroke-amber-500 dark:stroke-amber-400'
      : 'stroke-[#175DDC] dark:stroke-[#3B82F6]';

  const countdownTextColor = isExpiring
    ? 'text-red-600 dark:text-red-400 font-semibold'
    : isWarning
      ? 'text-amber-600 dark:text-amber-400 font-medium'
      : 'text-slate-600 dark:text-slate-300';

  return (
    <article
      data-testid="totp-card"
      className="animate-card-enter group relative bg-white dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-xl p-4 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.03)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#175DDC]/55 dark:hover:border-[#3B82F6]/55 hover:shadow-[0_10px_24px_-8px_rgba(23,93,220,0.14)] dark:hover:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)]"
    >
      {manualCopy && <CopyFallback value={manualCopy} close={() => setManualCopy('')} />}
      {/* Top Row: Bitwarden-Style Service Identity & Utility Icon Controls */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <SiteIcon item={item} enabled={showIcons} />
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-[#161C26] dark:text-slate-100 truncate leading-tight transition-colors">
              <button className="account-link" onClick={() => onView(item)}>{item.name}</button>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {item.username || item.domain || item.totp.account}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(item.id)}
            aria-label={item.favorite ? t.card.unfavoriteAria(item.name) : t.card.favoriteAria(item.name)}
            className={`p-1.5 rounded-md transition-all duration-150 active:scale-90 cursor-pointer ${
              item.favorite
                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <Star
              className="w-4 h-4 transition-transform duration-150"
              fill={item.favorite ? 'currentColor' : 'none'}
            />
          </button>
          <button
            type="button"
            onClick={() => onDeleteItem(item.id)}
            aria-label={t.card.deleteAria(item.name)}
            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all duration-150 active:scale-90 opacity-70 group-hover:opacity-100 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle Row: OTP Code + Smooth Next-Code Transition + Circular Ring */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-[#2B3445]/80">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0 flex-wrap">
            <button
              type="button"
              onClick={handleCopyOtp}
              aria-label={t.card.copyAria(item.name, otp.code)}
              className="text-left group/code focus:outline-none active:scale-[0.98] transition-transform duration-150 cursor-pointer"
            >
              <span
                key={`code-${otp.counter}`}
                data-testid={`otp-value-${item.id}`}
                className={`inline-block animate-otp-refresh text-[28px] leading-none font-bold font-mono tracking-[0.06em] tabular-nums transition-colors duration-200 ${
                  copiedOtp
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isExpiring
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-[#161C26] dark:text-white group-hover/code:text-[#175DDC] dark:group-hover/code:text-[#60A5FA]'
                }`}
              >
                {otp.formattedCode}
              </span>
            </button>

            <span
              title={t.card.nextCodeTitle}
              aria-hidden={!showNextBadge}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F3F5F8] dark:bg-[#161C26] border border-[#DCE1E8]/70 dark:border-[#2B3445] text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums select-none transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                showNextBadge
                  ? 'opacity-100 translate-x-0 scale-100'
                  : 'opacity-0 -translate-x-1.5 scale-95 pointer-events-none w-0 px-0 border-0 overflow-hidden'
              }`}
            >
              <ArrowRight className="w-3 h-3 opacity-75 shrink-0" />
              <span className="whitespace-nowrap">{otp.formattedNextCode}</span>
            </span>
          </div>

          {/* Per-Card Circular Lifecycle Ring with Uniform Linear Drain */}
          <div
            data-testid={`totp-ring-${item.id}`}
            title={t.card.remainingTitle(otp.remainingSeconds)}
            className="relative w-10 h-10 flex items-center justify-center shrink-0 select-none"
          >
            <svg
              className="w-10 h-10 -rotate-90"
              viewBox="0 0 40 40"
              aria-hidden="true"
            >
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                strokeWidth="3"
                className="stroke-slate-100 dark:stroke-[#252E3D]"
              />
              <circle
                key={`ring-${otp.counter}`}
                cx="20"
                cy="20"
                r="16"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                pathLength={100}
                className={`transition-colors duration-300 ${ringStrokeColor}`}
                style={{
                  strokeDasharray: 100,
                  animation: `totp-ring-drain ${otp.period}s linear ${negativeDelay} 1 normal forwards`,
                }}
              />
            </svg>
            <span
              className={`absolute inset-0 flex items-center justify-center text-[11px] font-mono tabular-nums transition-colors duration-200 ${countdownTextColor}`}
            >
              {otp.remainingSeconds}
            </span>
          </div>
        </div>

        {/* Per-Card Linear Countdown Bar (Uniform Linear scaleX Interpolation) */}
        <div
          data-testid={`totp-bar-${item.id}`}
          className="mt-3 w-full h-1.5 bg-slate-100 dark:bg-[#252E3D] rounded-full overflow-hidden"
        >
          <div
            key={`bar-${otp.counter}`}
            className={`h-full w-full origin-left rounded-full transition-colors duration-300 ${progressColor}`}
            style={{
              animation: `totp-bar-drain ${otp.period}s linear ${negativeDelay} 1 normal forwards`,
            }}
          />
        </div>

        {/* Smooth Accordion: Inline Secret Preview */}
        <div
          aria-hidden={!showSecret}
          inert={!showSecret}
          className={`grid transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showSecret ? 'grid-rows-[1fr] opacity-100 mt-2.5' : 'grid-rows-[0fr] opacity-0 mt-0'
          }`}
        >
          <div className="overflow-hidden">
            {showSecret && (
              <div className="px-2.5 py-1.5 rounded-md bg-[#F3F5F8] dark:bg-[#121721] border border-[#DCE1E8] dark:border-[#2B3445] font-mono text-xs text-slate-700 dark:text-slate-300 break-all select-all">
                {item.totp.secret}
              </div>
            )}
          </div>
        </div>

        {/* Smooth Accordion: Inline QR Code Preview */}
        <div
          aria-hidden={!inlineQrExpanded}
          inert={!inlineQrExpanded}
          className={`grid transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            inlineQrExpanded ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0 mt-0'
          }`}
        >
          <div className="overflow-hidden">
            {inlineQrExpanded && (
              <div className="pt-3 border-t border-slate-100 dark:border-[#2B3445]/80 flex flex-col items-center">
                <div className="bg-white p-2.5 rounded-xl border border-[#DCE1E8] shadow-xs transition-transform duration-200 hover:scale-[1.02]">
                  {inlineQrError ? (
                    <p className="w-36 h-36 flex items-center justify-center text-xs text-red-600 text-center px-2">
                      {t.qrError}
                    </p>
                  ) : inlineQrUrl ? (
                    <img
                      src={inlineQrUrl}
                      alt={t.card.qrAlt(item.name)}
                      className="w-36 h-36 object-contain"
                    />
                  ) : (
                    <div className="w-36 h-36 bg-slate-100 animate-pulse rounded-lg" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar: Bitwarden Utility Button Controls */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#2B3445]/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleCopyOtp}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
            copiedOtp
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800/60 dark:text-emerald-300 shadow-2xs'
              : 'bg-[#F3F5F8] border-[#DCE1E8] text-[#161C26] hover:bg-[#E4E9F0] dark:bg-[#252E3D] dark:border-[#333F52] dark:text-slate-200 dark:hover:bg-[#2E394B]'
          }`}
        >
          {copiedOtp ? (
            <>
              <Check className="w-3.5 h-3.5" />
              {t.card.copied}
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              {t.card.copy}
            </>
          )}
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSecret((v) => !v)}
            aria-label={showSecret ? t.card.hideSecretAria(item.name) : t.card.showSecretAria(item.name)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
              showSecret
                ? 'bg-[#EBF2FC] text-[#175DDC] dark:bg-[#175DDC]/25 dark:text-[#60A5FA]'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#161C26] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#252E3D]'
            }`}
          >
            {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {t.card.secret}
          </button>

          <button
            type="button"
            onClick={() => onToggleInlineQr(item.id)}
            aria-expanded={inlineQrExpanded}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer ${
              inlineQrExpanded
                ? 'bg-[#EBF2FC] text-[#175DDC] dark:bg-[#175DDC]/25 dark:text-[#60A5FA]'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#161C26] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#252E3D]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            {t.card.qr}
          </button>

          <button
            type="button"
            onClick={() => onOpenQrModal(item.id)}
            aria-label={t.card.expandQrAria(item.name)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#175DDC] dark:text-[#60A5FA] hover:bg-[#EBF2FC] dark:hover:bg-[#175DDC]/20 rounded-md transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            {t.card.expandQr}
          </button>
        </div>
      </div>
    </article>
  );
};

export const TotpCard = React.memo(TotpCardImpl);
