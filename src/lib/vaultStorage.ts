import { uniqueItems, type BitwardenParseResult, type VaultTotpItem } from './bitwardenParser';
import { buildOtpauthUri, decodeBase32 } from './totp';

export const STORAGE_KEY = 'vaultotp_bitwarden_state_v2';

export const EMPTY_VAULT_STATE: BitwardenParseResult = {
  items: [],
  folders: [],
  totalItemsInBackup: 0,
  loginItemsInBackup: 0,
  totpItemsCount: 0,
  skippedInvalidTotp: [],
  sourceLabel: '',
};

function isValidVaultItem(value: unknown): value is VaultTotpItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<VaultTotpItem>;
  if (
    typeof item.id !== 'string' ||
    typeof item.name !== 'string' ||
    typeof item.username !== 'string' ||
    typeof item.folderName !== 'string' ||
    !item.totp ||
    typeof item.totp !== 'object' ||
    typeof item.totp.issuer !== 'string' ||
    typeof item.totp.account !== 'string' ||
    (item.uri != null && typeof item.uri !== 'string') ||
    (item.domain != null && typeof item.domain !== 'string') ||
    (item.folderId != null && typeof item.folderId !== 'string') ||
    typeof item.totp.secret !== 'string' ||
    !['SHA1', 'SHA256', 'SHA512'].includes(item.totp.algorithm) ||
    !Number.isInteger(item.totp.digits) ||
    item.totp.digits < 1 ||
    item.totp.digits > 10 ||
    typeof item.totp.period !== 'number' ||
    !Number.isFinite(item.totp.period) ||
    item.totp.period <= 0
  ) {
    return false;
  }
  try {
    decodeBase32(item.totp.secret);
    return true;
  } catch {
    return false;
  }
}

function hydrateVaultItem(item: VaultTotpItem): VaultTotpItem {
  return {
    ...item,
    folderId: item.folderId === 'folder-manual' ? 'manual:' + item.folderName : item.folderId,
    rawTotp: typeof item.rawTotp === 'string' ? item.rawTotp : '',
    otpauthUri:
      typeof item.otpauthUri === 'string' && item.otpauthUri
        ? item.otpauthUri
        : buildOtpauthUri(item.totp),
  };
}

export function serializeVaultState(state: BitwardenParseResult): string {
  return JSON.stringify({
    totalItemsInBackup: state.totalItemsInBackup,
    loginItemsInBackup: state.loginItemsInBackup,
    totpItemsCount: state.totpItemsCount,
    sourceLabel: state.sourceLabel,
    items: state.items.map(({ otpauthUri: _otpauthUri, rawTotp: _rawTotp, ...rest }) => rest),
  });
}

export interface Snapshot {
  raw: string | null;
  vault: BitwardenParseResult;
  damaged: boolean;
}

export function readSnapshot(raw: string | null): Snapshot {
  if (raw === null) return { raw, vault: EMPTY_VAULT_STATE, damaged: false };
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.items)) {
      const valid: VaultTotpItem[] = [];
      for (const item of parsed.items) {
        if (!isValidVaultItem(item)) continue;
        try {
          valid.push(hydrateVaultItem(item));
        } catch {
          // A malformed label must not prevent recovery of the other accounts.
        }
      }
      return {
        raw,
        damaged: valid.length !== parsed.items.length,
        vault: {
          ...EMPTY_VAULT_STATE,
          sourceLabel: typeof parsed.sourceLabel === 'string' ? parsed.sourceLabel : '',
          loginItemsInBackup: parsed.loginItemsInBackup ?? 0,
          totalItemsInBackup: parsed.totalItemsInBackup ?? 0,
          items: uniqueItems(valid),
          totpItemsCount: valid.length,
        },
      };
    }
  } catch {
    // Keep the original bytes available even if the entire JSON is unreadable.
  }
  return { raw, vault: EMPTY_VAULT_STATE, damaged: true };
}

export type SaveStatus = 'saved' | 'pending' | 'conflict' | 'failed' | 'recovery' | 'locked';

export function saveSnapshot(storage: Pick<Storage, 'getItem' | 'setItem'>, snapshot: Snapshot): SaveStatus {
  if (snapshot.damaged) return 'recovery';
  try {
    if (storage.getItem(STORAGE_KEY) !== snapshot.raw) return 'conflict';
    const raw = serializeVaultState(snapshot.vault);
    storage.setItem(STORAGE_KEY, raw);
    snapshot.raw = raw;
    return 'saved';
  } catch {
    return 'failed';
  }
}
