import { LanguageContext } from './LanguageContext';
import React, { useState } from 'react';
import { Copy, Check, QrCode, Star, Trash2, ArrowRight } from 'lucide-react';
import { VaultTotpItem } from '../utils/bitwardenParser';
import { SiteIcon } from './SiteIcon';
import { generateTotp } from '../utils/totp';

interface TotpTableViewProps {
  items: VaultTotpItem[];
  nowMs: number;
  showIcons: boolean;
  showNextCode: boolean;
  onOpenQrModal: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

export const TotpTableView: React.FC<TotpTableViewProps> = ({
  items,
  nowMs,
  showIcons,
  showNextCode,
  onOpenQrModal,
  onToggleFavorite,
  onDeleteItem,
}) => {
  const t = React.useContext(LanguageContext);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="animate-card-enter bg-white dark:bg-[#1D2430] border border-[#DCE1E8] dark:border-[#2B3445] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.03)] overflow-hidden">
      <div className="code-list overflow-x-auto" tabIndex={0} role="region" aria-label={t.sidebar.allItems}>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE1E8] dark:border-[#2B3445] text-xs font-medium text-slate-500 dark:text-slate-400 bg-[#F3F5F8]/70 dark:bg-[#161C26]/70">
              <th scope="col" className="py-2.5 pl-4 pr-2 w-10">{t.table.fav}</th>
              <th scope="col" className="py-2.5 px-3">{t.table.itemAndAccount}</th>
              <th scope="col" className="py-2.5 px-3 hidden md:table-cell">{t.table.folder}</th>
              <th scope="col" className="py-2.5 px-3 text-right">{t.table.code}</th>
              <th scope="col" className="py-2.5 px-3 text-right w-20">{t.table.remaining}</th>
              <th scope="col" className="py-2.5 pl-3 pr-4 text-right">{t.table.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1E8] dark:divide-[#2B3445] text-sm">
            {items.map((item) => {
              const otp = generateTotp(item.totp, nowMs);
              const isExpiring = otp.remainingSeconds <= 5;
              const isWarning = otp.remainingSeconds > 5 && otp.remainingSeconds <= 10;
              const isCopied = copiedId === item.id;

              return (
                <tr
                  key={item.id}
                  className="hover:bg-[#F3F5F8]/60 dark:hover:bg-[#252E3D]/60 transition-colors duration-150"
                >
                  <td className="py-2.5 pl-4 pr-2">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      aria-label={item.favorite ? t.card.unfavoriteAria(item.name) : t.card.favoriteAria(item.name)}
                      className={`p-1 rounded-md transition-all duration-150 active:scale-90 cursor-pointer ${
                        item.favorite
                          ? 'text-amber-500'
                          : 'text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <Star className="w-4 h-4" fill={item.favorite ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5">
                      <SiteIcon item={item} enabled={showIcons} />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#161C26] dark:text-slate-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.username || item.domain || item.totp.account}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 hidden md:table-cell">
                    {item.folderId ? item.folderName : t.sidebar.unassigned}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex flex-col items-end gap-0.5 whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={t.card.copyAria(item.name, otp.code)}
                        onClick={() => handleCopy(item.id, otp.code)}
                        className={`font-mono text-lg font-bold tracking-wider tabular-nums transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                          isCopied
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isExpiring
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[#161C26] dark:text-slate-100 hover:text-[#175DDC] dark:hover:text-[#60A5FA]'
                        }`}
                      >
                        <span key={`row-code-${otp.counter}`} className="inline-block animate-otp-refresh">
                          {otp.formattedCode}
                        </span>
                      </button>
                      {showNextCode && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F3F5F8] dark:bg-[#161C26] border border-[#DCE1E8]/70 dark:border-[#2B3445] font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          <ArrowRight className="w-3 h-3 opacity-70" />
                          {otp.formattedNextCode}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                    <span
                      className={
                        isExpiring
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : isWarning
                            ? 'text-amber-600 dark:text-amber-400 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {t.seconds(otp.remainingSeconds)}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, otp.code)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#161C26] dark:text-slate-200 bg-[#F3F5F8] dark:bg-[#252E3D] border border-[#DCE1E8] dark:border-[#333F52] rounded-md hover:bg-[#E4E9F0] dark:hover:bg-[#2E394B] transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            {t.card.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            {t.card.copy}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenQrModal(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#175DDC] dark:text-[#60A5FA] bg-[#EBF2FC] dark:bg-[#175DDC]/20 rounded-md hover:bg-[#DCE8FA] dark:hover:bg-[#175DDC]/30 transition-all duration-150 active:scale-[0.96] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {t.card.qr}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={t.card.deleteAria(item.name)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-all duration-150 active:scale-90 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
