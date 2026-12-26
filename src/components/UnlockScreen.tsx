import { useContext, useState } from 'react';
import { Lock, Shield } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

interface UnlockScreenProps {
  onUnlock: (passphrase: string) => Promise<boolean>;
  onReset: () => void;
}

export function UnlockScreen({ onUnlock, onReset }: UnlockScreenProps) {
  const t = useContext(LanguageContext);
  const [passphrase, setPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!passphrase) return;
    setBusy(true);
    setError('');
    const ok = await onUnlock(passphrase);
    setBusy(false);
    if (!ok) {
      setError(t.wrongPassphrase);
      setPassphrase('');
    }
  }

  return (
    <main className="empty-panel unlock-screen">
      <div className="brand unlock-brand">
        <Shield fill="#3478ef" size={36} />
        <span>VaultOTP</span>
      </div>
      <h2>{t.vaultLocked}</h2>
      <p>{t.unlockPrompt}</p>
      <form onSubmit={submit} className="unlock-form">
        <label className="sr-only" htmlFor="vault-unlock-passphrase">{t.passphrase}</label>
        <input
          id="vault-unlock-passphrase"
          type="password"
          autoFocus
          autoComplete="current-password"
          placeholder={t.passphrase}
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
        />
        <button type="submit" className="action primary" disabled={busy || !passphrase}>
          <Lock size={16} />
          {t.unlock}
        </button>
      </form>
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400 mt-2">{error}</p>}
      <button type="button" className="action danger mt-4" onClick={onReset}>
        {t.resetData}
      </button>
    </main>
  );
}
