import type { BitwardenParseResult, SkippedItemInfo, VaultTotpItem } from './bitwardenParser';
import { TRANSLATIONS } from './i18n';
import { buildOtpauthUri, decodeBase32, encodeBase32, parseTotpField, type TotpAlgorithm } from './totp';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const normalized = base64.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(normalized, 'base64'));
  }
  const binary = atob(normalized);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function readVarint(bytes: Uint8Array, offset: number): { value: number; next: number } {
  let result = 0;
  let shift = 0;
  let pos = offset;
  while (pos < bytes.length) {
    const byte = bytes[pos++];
    result |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) {
      return { value: result >>> 0, next: pos };
    }
    shift += 7;
    if (shift >= 35) {
      throw new Error('Invalid protobuf varint');
    }
  }
  throw new Error('Truncated protobuf varint');
}

function writeVarint(out: number[], value: number): void {
  let v = value >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
}

function writeBytesField(out: number[], fieldNumber: number, payload: Uint8Array): void {
  writeVarint(out, (fieldNumber << 3) | 2);
  writeVarint(out, payload.length);
  for (let i = 0; i < payload.length; i++) {
    out.push(payload[i]);
  }
}

function writeStringField(out: number[], fieldNumber: number, value: string): void {
  if (!value) return;
  writeBytesField(out, fieldNumber, textEncoder.encode(value));
}

function writeVarintField(out: number[], fieldNumber: number, value: number): void {
  if (!value) return;
  writeVarint(out, (fieldNumber << 3) | 0);
  writeVarint(out, value);
}

interface RawOtpParam {
  secret: Uint8Array;
  name: string;
  issuer: string;
  algorithm: number;
  digits: number;
  type: number;
}

function decodeOtpParameters(data: Uint8Array): RawOtpParam {
  let pos = 0;
  const param: RawOtpParam = {
    secret: new Uint8Array(0),
    name: '',
    issuer: '',
    algorithm: 1,
    digits: 1,
    type: 2,
  };

  while (pos < data.length) {
    const tag = readVarint(data, pos);
    pos = tag.next;
    const fieldNumber = tag.value >>> 3;
    const wireType = tag.value & 7;

    if (wireType === 2) {
      const len = readVarint(data, pos);
      pos = len.next;
      const end = pos + len.value;
      if (end > data.length) throw new Error('Truncated protobuf length-delimited field');
      const slice = data.subarray(pos, end);
      pos = end;
      if (fieldNumber === 1) param.secret = slice;
      else if (fieldNumber === 2) param.name = textDecoder.decode(slice);
      else if (fieldNumber === 3) param.issuer = textDecoder.decode(slice);
    } else if (wireType === 0) {
      const val = readVarint(data, pos);
      pos = val.next;
      if (fieldNumber === 4) param.algorithm = val.value;
      else if (fieldNumber === 5) param.digits = val.value;
      else if (fieldNumber === 6) param.type = val.value;
    } else if (wireType === 1) {
      pos += 8;
    } else if (wireType === 5) {
      pos += 4;
    } else {
      throw new Error(`Unsupported protobuf wire type: ${wireType}`);
    }
  }

  return param;
}

function mapMigrationAlgo(code: number): TotpAlgorithm {
  if (code === 0 || code === 1) return 'SHA1';
  if (code === 2) return 'SHA256';
  if (code === 3) return 'SHA512';
  throw new Error(`Unsupported migration algorithm code: ${code}`);
}

function mapMigrationDigits(code: number): number {
  if (code === 0 || code === 1) return 6;
  if (code === 2) return 8;
  throw new Error(`Unsupported migration digits code: ${code}`);
}

function encodeAlgorithm(algo: TotpAlgorithm): number {
  if (algo === 'SHA256') return 2;
  if (algo === 'SHA512') return 3;
  return 1;
}

function encodeDigits(digits: number): number {
  return digits === 8 ? 2 : 1;
}

/**
 * Parses one or more newline-separated Google Authenticator `otpauth-migration://offline?data=...` URIs.
 */
export function parseOtpMigrationUri(
  rawInput: string,
  t = TRANSLATIONS.en
): BitwardenParseResult {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    throw new Error(t.notices.parseFailed);
  }

  const items: VaultTotpItem[] = [];
  const skippedInvalidTotp: SkippedItemInfo[] = [];
  let totalFound = 0;

  for (const line of lines) {
    let url: URL;
    try {
      url = new URL(line);
    } catch {
      throw new Error(t.notices.parseFailed);
    }
    if (url.protocol !== 'otpauth-migration:') {
      throw new Error(t.notices.parseFailed);
    }
    const dataParam = url.searchParams.get('data');
    if (!dataParam) {
      throw new Error(t.notices.parseFailed);
    }
    let payload: Uint8Array;
    try {
      payload = base64ToBytes(dataParam);
    } catch {
      throw new Error(t.notices.parseFailed);
    }

    let pos = 0;
    while (pos < payload.length) {
      const tag = readVarint(payload, pos);
      pos = tag.next;
      const fieldNumber = tag.value >>> 3;
      const wireType = tag.value & 7;

      if (wireType === 2) {
        const len = readVarint(payload, pos);
        pos = len.next;
        const end = pos + len.value;
        if (end > payload.length) throw new Error('Truncated migration payload');
        const slice = payload.subarray(pos, end);
        pos = end;

        if (fieldNumber !== 1) continue;
        totalFound++;
        const id = `mig-${totalFound}`;
        try {
          const raw = decodeOtpParameters(slice);
          if (raw.type === 1) {
            throw new Error('HOTP entries are not supported');
          }
          if (raw.secret.length === 0) {
            throw new Error('Empty secret');
          }
          const secret = encodeBase32(raw.secret);
          const algorithm = mapMigrationAlgo(raw.algorithm);
          const digits = mapMigrationDigits(raw.digits);

          let labelIssuer = '';
          let labelAccount = raw.name.trim();
          if (labelAccount.includes(':')) {
            const idx = labelAccount.indexOf(':');
            labelIssuer = labelAccount.slice(0, idx).trim();
            labelAccount = labelAccount.slice(idx + 1).trim();
          }

          const issuer = raw.issuer.trim() || labelIssuer || labelAccount || 'Account';
          const account = labelAccount || issuer;
          const displayName = raw.issuer.trim() || labelIssuer || account;

          const totp = {
            secret,
            issuer,
            account,
            algorithm,
            digits,
            period: 30,
            isSteam: false,
          };
          const otpauthUri = buildOtpauthUri(totp);
          items.push({
            id,
            name: displayName,
            username: account === displayName ? '' : account,
            folderId: null,
            folderName: t.sidebar.unassigned,
            favorite: false,
            domain: null,
            uri: null,
            notes: null,
            rawTotp: otpauthUri,
            totp,
            otpauthUri,
          });
        } catch {
          skippedInvalidTotp.push({ id, name: `${t.unnamed} #${totalFound}`, reason: t.invalidKey });
        }
      } else if (wireType === 0) {
        pos = readVarint(payload, pos).next;
      } else if (wireType === 1) {
        pos += 8;
      } else if (wireType === 5) {
        pos += 4;
      } else {
        throw new Error('Unsupported protobuf wire type');
      }
    }
  }

  return {
    items,
    folders: [],
    totalItemsInBackup: totalFound,
    loginItemsInBackup: totalFound,
    totpItemsCount: items.length,
    skippedInvalidTotp,
    sourceLabel: 'Google Authenticator Migration',
  };
}

/**
 * Encodes VaultOTP items into Google Authenticator `otpauth-migration://offline?data=...` URIs.
 * Splits into batches of `batchSize` (default 10) so QR codes remain scannable.
 * Only standard 6/8-digit 30s non-Steam TOTP entries can be represented in the format.
 */
export function buildOtpMigrationUris(
  items: VaultTotpItem[],
  batchSize = 10
): { uris: string[]; skipped: number } {
  const compatible = items.filter(
    (item) =>
      !item.totp.isSteam &&
      item.totp.period === 30 &&
      (item.totp.digits === 6 || item.totp.digits === 8)
  );
  const skipped = items.length - compatible.length;
  if (compatible.length === 0) return { uris: [], skipped };

  const size = Math.max(1, batchSize);
  const batchCount = Math.ceil(compatible.length / size);
  const batchId = Math.floor(Math.random() * 0x7fffffff);
  const uris: string[] = [];

  for (let b = 0; b < batchCount; b++) {
    const chunk = compatible.slice(b * size, (b + 1) * size);
    const out: number[] = [];
    for (const item of chunk) {
      const secretBytes = decodeBase32(item.totp.secret);
      const paramBytes: number[] = [];
      writeBytesField(paramBytes, 1, secretBytes);
      const label =
        item.totp.account && item.totp.account.toLowerCase() !== item.totp.issuer.toLowerCase()
          ? `${item.totp.issuer}:${item.totp.account}`
          : item.totp.issuer;
      writeStringField(paramBytes, 2, label);
      writeStringField(paramBytes, 3, item.totp.issuer);
      writeVarintField(paramBytes, 4, encodeAlgorithm(item.totp.algorithm));
      writeVarintField(paramBytes, 5, encodeDigits(item.totp.digits));
      writeVarintField(paramBytes, 6, 2); // TOTP
      writeBytesField(out, 1, new Uint8Array(paramBytes));
    }
    writeVarintField(out, 2, 1); // version
    writeVarintField(out, 3, batchCount);
    writeVarintField(out, 4, b);
    writeVarintField(out, 5, batchId);

    const data = encodeURIComponent(bytesToBase64(new Uint8Array(out)));
    uris.push(`otpauth-migration://offline?data=${data}`);
  }

  return { uris, skipped };
}

/**
 * Parses a plain-text list of `otpauth://` and/or `steam://` URIs (one per line).
 */
export function parseOtpauthUriList(rawInput: string, t = TRANSLATIONS.en): BitwardenParseResult {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const items: VaultTotpItem[] = [];
  const skippedInvalidTotp: SkippedItemInfo[] = [];

  lines.forEach((line, idx) => {
    const id = `uri-${idx + 1}`;
    try {
      const totp = parseTotpField(line, `${t.unnamed} #${idx + 1}`);
      const otpauthUri = buildOtpauthUri(totp);
      items.push({
        id,
        name: totp.issuer,
        username: totp.account === totp.issuer ? '' : totp.account,
        folderId: null,
        folderName: t.sidebar.unassigned,
        favorite: false,
        domain: null,
        uri: null,
        notes: null,
        rawTotp: line,
        totp,
        otpauthUri,
      });
    } catch {
      skippedInvalidTotp.push({ id, name: `${t.unnamed} #${idx + 1}`, reason: t.invalidKey });
    }
  });

  return {
    items,
    folders: [],
    totalItemsInBackup: lines.length,
    loginItemsInBackup: lines.length,
    totpItemsCount: items.length,
    skippedInvalidTotp,
    sourceLabel: 'otpauth:// URI list',
  };
}

/**
 * Exports VaultOTP items as a newline-separated list of standard `otpauth://` URIs.
 */
export function exportOtpauthUriList(items: VaultTotpItem[]): string {
  return items.map((item) => item.otpauthUri).join('\n') + (items.length ? '\n' : '');
}
