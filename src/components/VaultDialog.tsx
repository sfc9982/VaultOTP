import { useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

interface VaultDialogProps {
  title: string;
  close: () => void;
  size?: 'default' | 'wide' | 'medium';
  icon?: ReactNode;
  children: ReactNode;
}

export function VaultDialog({ title, close, size = 'default', icon, children }: VaultDialogProps) {
  const t = useContext(LanguageContext);
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const sizeClass = size === 'wide' ? ' vault-dialog-wide' : size === 'medium' ? ' vault-dialog-medium' : '';
  return (
    <dialog
      className={`vault-dialog${sizeClass}`}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      aria-labelledby={titleId}
    >
      <header>
        <h2 id={titleId} className="dialog-title">{icon}{title}</h2>
        <button type="button" aria-label={t.notices.close} onClick={close}><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}
