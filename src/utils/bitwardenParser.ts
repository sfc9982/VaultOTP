import { buildOtpauthUri, parseTotpField, TotpConfig } from './totp';

export interface VaultFolder {
  id: string;
  name: string;
  count: number;
}

export interface VaultTotpItem {
  id: string;
  name: string;
  username: string;
  folderId: string | null;
  folderName: string;
  favorite: boolean;
  domain: string | null;
  uri: string | null;
  notes: string | null;
  rawTotp: string;
  totp: TotpConfig;
  otpauthUri: string;
}

export interface skippedItemInfo {
  id: string;
  name: string;
  reason: string;
}

export interface BitwardenParseResult {
  items: VaultTotpItem[];
  folders: VaultFolder[];
  totalItemsInBackup: number;
  loginItemsInBackup: number;
  totpItemsCount: number;
  skippedInvalidTotp: skippedItemInfo[];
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

/**
 * Parses a Bitwarden JSON export string into structured TOTP items, folders, and statistics.
 */
export function parseBitwardenJson(
  jsonText: string,
  sourceLabel = 'Bitwarden 备份文件'
): BitwardenParseResult {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    throw new Error('JSON 内容为空，请上传或粘贴有效的 Bitwarden 导出文件。');
  }

  let data: RawBitwardenExport;
  try {
    data = JSON.parse(trimmed) as RawBitwardenExport;
  } catch {
    throw new Error('JSON 格式解析失败，请确认文件是合法的 JSON 格式。');
  }

  if (!data || typeof data !== 'object') {
    throw new Error('无效的 JSON 结构：根节点必须是一个对象。');
  }

  if (data.encrypted === true) {
    throw new Error(
      '检测到该 Bitwarden 备份为加密导出（encrypted: true）。由于密钥已被主密码或账户密钥加密，请在 Bitwarden 中选择「.json（未加密）」格式重新导出后再读取，或在本地离线环境使用后及时清理文件。'
    );
  }

  if (!Array.isArray(data.items)) {
    throw new Error(
      '未在 JSON 中找到 "items" 数组，请确认这是标准的 Bitwarden 密码库导出文件。'
    );
  }

  const folderMap = new Map<string, string>();
  if (Array.isArray(data.folders)) {
    for (const f of data.folders) {
      if (f && typeof f.id === 'string' && typeof f.name === 'string') {
        folderMap.set(f.id, f.name.trim() || '未命名文件夹');
      }
    }
  }
  if (Array.isArray(data.collections)) {
    for (const c of data.collections) {
      if (c && typeof c.id === 'string' && typeof c.name === 'string') {
        folderMap.set(c.id, c.name.trim() || '未命名集合');
      }
    }
  }

  const parsedItems: VaultTotpItem[] = [];
  const skippedInvalidTotp: skippedItemInfo[] = [];
  let loginItemsInBackup = 0;

  data.items.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;

    const hasLogin = Boolean(rawItem.login && typeof rawItem.login === 'object');
    if (rawItem.type === 1 || hasLogin) {
      loginItemsInBackup++;
    }

    const rawTotp = rawItem.login?.totp?.trim();
    if (!rawTotp) {
      return;
    }

    const id = rawItem.id || `bw-item-${idx + 1}`;
    const name = rawItem.name?.trim() || `未命名条目 #${idx + 1}`;
    const username = rawItem.login?.username?.trim() || '';
    const primaryUri = rawItem.login?.uris?.[0]?.uri?.trim() || null;
    const domain = extractDomain(primaryUri);

    const folderId =
      rawItem.folderId ||
      (Array.isArray(rawItem.collectionIds) && rawItem.collectionIds[0]) ||
      null;
    const folderName =
      (folderId && folderMap.get(folderId)) || '未分类条目';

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
        notes: rawItem.notes?.trim() || null,
        rawTotp,
        totp: totpConfig,
        otpauthUri,
      });
    } catch (err) {
      skippedInvalidTotp.push({
        id,
        name,
        reason: err instanceof Error ? err.message : '无效的 TOTP 密钥',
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
    items: parsedItems,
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
        uris: item.uri ? [{ match: null, uri: item.uri }] : [],
        username: item.username || null,
        password: null,
        totp: item.otpauthUri,
      },
    })),
  };

  return JSON.stringify(payload, null, 2);
}
