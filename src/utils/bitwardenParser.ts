import { TRANSLATIONS } from './i18n';
import { buildOtpauthUri, parseTotpField, TotpConfig } from './totp';

export interface VaultFolder {
  id: string;
  name: string;
  count: number;
}

export interface VaultUri {
  match: number | null;
  uri: string;
}

export interface VaultTotpItem {
  id: string;
  sourceId?: string;
  name: string;
  username: string;
  folderId: string | null;
  folderName: string;
  favorite: boolean;
  domain: string | null;
  uri: string | null;
  uris?: VaultUri[];
  notes: string | null;
  rawTotp: string;
  totp: TotpConfig;
  otpauthUri: string;
}

export interface SkippedItemInfo {
  id: string;
  name: string;
  reason: string;
}

export type skippedItemInfo = SkippedItemInfo;

export interface BitwardenParseResult {
  items: VaultTotpItem[];
  folders: VaultFolder[];
  totalItemsInBackup: number;
  loginItemsInBackup: number;
  totpItemsCount: number;
  skippedInvalidTotp: SkippedItemInfo[];
  sourceLabel: string;
}

interface RawBitwardenFolder {
  id?: string;
  name?: string;
}

interface RawBitwardenUri {
  match?: number | null;
  uri?: string | null;
}

interface RawBitwardenLogin {
  uris?: RawBitwardenUri[] | null;
  username?: string | null;
  password?: string | null;
  totp?: string | null;
}

interface RawBitwardenItem {
  id?: string;
  organizationId?: string | null;
  folderId?: string | null;
  collectionIds?: string[] | null;
  type?: number;
  reprompt?: number;
  name?: string;
  notes?: string | null;
  favorite?: boolean;
  login?: RawBitwardenLogin | null;
}

interface RawBitwardenExport {
  encrypted?: boolean;
  passwordProtected?: boolean;
  folders?: RawBitwardenFolder[];
  collections?: RawBitwardenFolder[];
  items?: RawBitwardenItem[];
}

function extractDomain(uri?: string | null): string | null {
  if (!uri) return null;
  try {
    const normalized = uri.includes('://') ? uri : `https://${uri}`;
    const parsed = new URL(normalized);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/**
 * Parses a Bitwarden JSON export string into structured TOTP items, folders, and statistics.
 */
export function parseBitwardenJson(
  jsonText: string,
  sourceLabel = 'Bitwarden JSON',
  t = TRANSLATIONS.en
): BitwardenParseResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    throw new Error(t.notices.parseFailed);
  }

  let data: RawBitwardenExport;
  try {
    data = JSON.parse(trimmed) as RawBitwardenExport;
  } catch {
    throw new Error(t.notices.parseFailed);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(t.notices.parseFailed);
  }

  if (data.encrypted === true) {
    throw new Error(t.encrypted);
  }

  if (!Array.isArray(data.items)) {
    throw new Error(t.missingItems);
  }

  const folderMap = new Map<string, string>();
  if (Array.isArray(data.folders)) {
    for (const f of data.folders) {
      if (f && typeof f.id === 'string' && typeof f.name === 'string') {
        folderMap.set(f.id, f.name.trim() || t.unnamedFolder);
      }
    }
  }
  const collectionMap = new Map<string, string>();
  if (Array.isArray(data.collections)) {
    for (const c of data.collections) {
      if (c && typeof c.id === 'string' && typeof c.name === 'string') {
        collectionMap.set(c.id, c.name.trim() || t.unnamedFolder);
      }
    }
  }

  const parsedItems: VaultTotpItem[] = [];
  const skippedInvalidTotp: SkippedItemInfo[] = [];
  let loginItemsInBackup = 0;

  data.items.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;

    const hasLogin = Boolean(rawItem.login && typeof rawItem.login === 'object');
    if (rawItem.type === 1 || hasLogin) {
      loginItemsInBackup++;
    }

    const id = asNonEmptyString(rawItem.id) || `bw-item-${idx + 1}`;
    const name = asTrimmedString(rawItem.name) || `${t.unnamed} #${idx + 1}`;

    const rawTotpValue = rawItem.login?.totp;
    if (rawTotpValue === null || rawTotpValue === undefined) {
      return;
    }
    if (typeof rawTotpValue !== 'string') {
      skippedInvalidTotp.push({ id, name, reason: t.invalidKey });
      return;
    }
    const rawTotp = rawTotpValue.trim();
    if (!rawTotp) {
      return;
    }

    const username = asTrimmedString(rawItem.login?.username);
    const uris: VaultUri[] = Array.isArray(rawItem.login?.uris)
      ? rawItem.login.uris
          .map((u) => {
            const uriStr = asNonEmptyString(u?.uri);
            if (!uriStr) return null;
            return {
              match: typeof u?.match === 'number' ? u.match : null,
              uri: uriStr,
            };
          })
          .filter((u): u is VaultUri => u !== null)
      : [];
    const primaryUri = uris[0]?.uri ?? null;
    const domain = extractDomain(primaryUri);

    const rawFolderId = asNonEmptyString(rawItem.folderId);
    const firstCollectionId = Array.isArray(rawItem.collectionIds)
      ? asNonEmptyString(rawItem.collectionIds[0])
      : null;

    let folderId: string | null = null;
    let folderName = t.sidebar.unassigned;
    if (rawFolderId && folderMap.has(rawFolderId)) {
      folderId = rawFolderId;
      folderName = folderMap.get(rawFolderId)!;
    } else if (firstCollectionId && collectionMap.has(firstCollectionId)) {
      folderId = `collection:${firstCollectionId}`;
      folderName = collectionMap.get(firstCollectionId)!;
    }

    const notes = asNonEmptyString(rawItem.notes);

    try {
      const totpConfig = parseTotpField(rawTotp, name, username, primaryUri);
      const otpauthUri = buildOtpauthUri(totpConfig);

      parsedItems.push({
        id,
        name,
        username,
        folderId,
        folderName,
        favorite: Boolean(rawItem.favorite),
        domain,
        uri: primaryUri,
        uris: uris.length > 0 ? uris : undefined,
        notes,
        rawTotp,
        totp: totpConfig,
        otpauthUri,
      });
    } catch {
      skippedInvalidTotp.push({
        id,
        name,
        reason: t.invalidKey,
      });
    }
  });

  // Count folders among valid TOTP items
  const folderCountMap = new Map<string, { id: string; name: string; count: number }>();
  for (const item of parsedItems) {
    const key = item.folderId || '__unassigned__';
    const existing = folderCountMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      folderCountMap.set(key, {
        id: key,
        name: item.folderName,
        count: 1,
      });
    }
  }

  const folders = Array.from(folderCountMap.values()).sort((a, b) =>
    a.id === '__unassigned__' ? 1 : b.id === '__unassigned__' ? -1 : b.count - a.count
  );

  return {
    items: uniqueItems(parsedItems),
    folders,
    totalItemsInBackup: data.items.length,
    loginItemsInBackup,
    totpItemsCount: parsedItems.length,
    skippedInvalidTotp,
    sourceLabel,
  };
}

/**
 * Generates a Bitwarden-compatible JSON export containing the current TOTP items.
 */
export function exportToBitwardenJson(items: VaultTotpItem[]): string {
  const uniqueFolders = new Map<string, string>();
  for (const item of items) {
    if (item.folderId && item.folderId !== '__unassigned__') {
      uniqueFolders.set(item.folderId, item.folderName);
    }
  }

  const payload = {
    encrypted: false,
    folders: Array.from(uniqueFolders.entries()).map(([id, name]) => ({
      id,
      name,
    })),
    items: items.map((item) => ({
      id: item.id,
      organizationId: null,
      folderId:
        item.folderId && item.folderId !== '__unassigned__' ? item.folderId : null,
      type: 1,
      reprompt: 0,
      name: item.name,
      notes: item.notes,
      favorite: item.favorite,
      login: {
        uris: item.uri
          ? item.uris && item.uris.length > 0
            ? [{ ...item.uris[0], uri: item.uri }, ...item.uris.slice(1)]
            : [{ match: null, uri: item.uri }]
          : item.uris && item.uris.length > 0
            ? item.uris.slice(1)
            : [],
        username: item.username || null,
        password: null,
        totp: item.otpauthUri,
      },
    })),
  };

  return JSON.stringify(payload, null, 2);
}

// Preserve the first occurrence of each ID and repair collisions, including those
// from older snapshots. Reserve incoming IDs before allocating any suffixes.
export function uniqueItems(items: VaultTotpItem[], existing: VaultTotpItem[] = []) {
  const used = new Set(existing.map(item => item.id));
  const reserved = new Set(items.map(item => item.id));
  let suffix = 1;
  return items.map(item => {
    if (item.id && !used.has(item.id)) {
      used.add(item.id);
      return item;
    }
    let id: string;
    do {
      id = 'vaultotp-' + suffix++;
    } while (reserved.has(id) || used.has(id));
    used.add(id);
    return { ...item, id, sourceId: item.sourceId ?? item.id };
  });
}

// The same account can have multiple names, login addresses or Bitwarden IDs.
export function previewImport(items: VaultTotpItem[], existing: VaultTotpItem[]) {
  function identity({ totp }: VaultTotpItem) {
    return JSON.stringify([totp.secret, totp.algorithm, totp.digits, totp.period, !!totp.isSteam]);
  }
  const seen = new Set(existing.map(identity));
  return items.map(item => {
    const key = identity(item);
    const duplicate = seen.has(key);
    seen.add(key);
    return { item, duplicate };
  });
}
