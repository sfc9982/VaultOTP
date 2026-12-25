import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pencil, X } from 'lucide-react';
import { LanguageContext } from './LanguageContext';
import { SiteIcon } from './SiteIcon';
import { buildOtpauthUri } from '../utils/totp';
import type { VaultTotpItem } from '../utils/bitwardenParser';

interface DialogProps {
  title: string;
  close: () => void;
  children: ReactNode;
}

export function VaultDialog({ title, close, children }: DialogProps) {
  const t = useContext(LanguageContext);
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="vault-dialog"
      ref={ref}
      onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      aria-labelledby={titleId}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" aria-label={t.notices.close} onClick={close}><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}

interface AccountProps {
  item: VaultTotpItem;
  folders: { id: string; name: string }[];
  showIcons: boolean;
  close: () => void;
  save: (item: VaultTotpItem) => void;
}

export function AccountDialog({ item, folders, showIcons, close, save }: AccountProps) {
  const t = useContext(LanguageContext);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [username, setUsername] = useState(item.username);
  const [website, setWebsite] = useState(item.uri ?? '');
  const [folder, setFolder] = useState(item.folderId ? item.folderName : '');
  const [favorite, setFavorite] = useState(item.favorite);
  const [error, setError] = useState('');
  const config = item.totp;
  const [issuer, setIssuer] = useState(config.issuer);
  const [otpAccount, setOtpAccount] = useState(config.account);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError(t.importModal.errEmptyName);
    let uri = item.uri;
    let domain = item.domain;
    const address = website.trim();
    if (address !== (item.uri ?? '')) {
      uri = null;
      domain = null;
      if (address) {
        try {
          const url = new URL(address.includes('://') ? address : 'https://' + address);
          if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error();
          uri = url.href;
          domain = url.hostname.replace(/^www\./i, '');
        } catch {
          return setError(t.urlError);
        }
      }
    }
    const folderName = folder.trim();
    let folderId = item.folderId;
    if (folderName !== (item.folderId ? item.folderName : '')) {
      const existing = folders.find(f => f.id !== '__unassigned__' && f.name === folderName);
      folderId = folderName ? existing?.id ?? 'manual:' + folderName : null;
    }
    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const totp = { ...config, issuer: issuer.trim(), account: otpAccount.trim() };
    const changed = totp.issuer !== config.issuer || totp.account !== config.account;
    if (changed && (!totp.issuer || !totp.account || /:/.test(totp.issuer + totp.account))) {
      return setError(t.labelError);
    }
    save({
      ...item,
      name: trimmedName,
      username: trimmedUsername,
      uri,
      domain,
      favorite,
      folderId,
      folderName: folderName || t.sidebar.unassigned,
      totp,
      otpauthUri: changed ? buildOtpauthUri(totp) : item.otpauthUri,
    });
  }

  return (
    <VaultDialog title={editing ? t.edit : t.details} close={close}>
      {editing ? (
        <form onSubmit={submit} noValidate>
          <div className="panel-body">
            <label>{t.name}<input autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
            <label>{t.username}<input value={username} onChange={e => setUsername(e.target.value)} /></label>
            <label>{t.website}<input inputMode="url" placeholder="https://example.com" value={website} onChange={e => setWebsite(e.target.value)} /></label>
            <label>{t.table.folder}<input list="folder-list" placeholder={t.sidebar.unassigned} value={folder} onChange={e => setFolder(e.target.value)} /></label>
            <datalist id="folder-list">
              {folders.filter(f => f.id !== '__unassigned__').map(f => <option key={f.id} value={f.name} />)}
            </datalist>
            <label className="check-field"><input type="checkbox" checked={favorite} onChange={e => setFavorite(e.target.checked)} />{t.favorite}</label>
            <h3>{t.provisioning}</h3>
            <p>{t.labelHint}</p>
            <label>{t.issuer}<input value={issuer} onChange={e => setIssuer(e.target.value)} /></label>
            <label>{t.otpAccount}<input value={otpAccount} onChange={e => setOtpAccount(e.target.value)} /></label>
            {error && <p role="alert">{error}</p>}
          </div>
          <footer>
            <button className="action primary" type="submit">{t.save}</button>
            <button className="action secondary" type="button" onClick={close}>{t.importModal.cancel}</button>
          </footer>
        </form>
      ) : (
        <>
          <div className="panel-body">
            <h3><SiteIcon item={item} enabled={showIcons} />{item.name}</h3>
            <dl>
              <dt>{t.username}</dt><dd>{item.username || config.account || '—'}</dd>
              <dt>{t.website}</dt><dd>{item.uri || '—'}</dd>
              <dt>{t.table.folder}</dt><dd>{item.folderId ? item.folderName : t.sidebar.unassigned}</dd>
              <dt>{t.issuer}</dt><dd>{config.issuer}</dd>
              <dt>{t.otpAccount}</dt><dd>{config.account}</dd>
              <dt>{t.qrModal.params}</dt><dd>{config.algorithm} · {t.digits(config.digits)} · {t.seconds(config.period)}</dd>
            </dl>
          </div>
          <footer><button className="action primary" onClick={() => setEditing(true)}><Pencil size={16} />{t.edit}</button></footer>
        </>
      )}
    </VaultDialog>
  );
}