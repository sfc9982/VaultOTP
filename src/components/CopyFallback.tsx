import { useContext, useEffect, useRef } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import { VaultDialog } from './VaultDialog';

export function CopyFallback({ value, close }: { value: string; close: () => void }) {
  const t = useContext(LanguageContext);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.select(); }, []);
  return (
    <VaultDialog title={t.copyFailed} close={close}>
      <div className="panel-body">
        <label>{t.manualCopy}
          <input ref={input} readOnly value={value} onFocus={e => e.currentTarget.select()} />
        </label>
      </div>
    </VaultDialog>
  );
}
