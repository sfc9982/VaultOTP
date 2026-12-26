const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface EncryptedVaultEnvelope {
  vaultotpEncrypted: true;
  version: 1;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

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

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  const binary = atob(base64);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function isEncryptedVaultEnvelope(value: unknown): value is EncryptedVaultEnvelope {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<EncryptedVaultEnvelope>;
  return (
    obj.vaultotpEncrypted === true &&
    obj.version === 1 &&
    obj.kdf === 'PBKDF2-SHA256' &&
    typeof obj.iterations === 'number' &&
    obj.iterations >= 10_000 &&
    obj.iterations <= 5_000_000 &&
    typeof obj.salt === 'string' &&
    typeof obj.iv === 'string' &&
    typeof obj.data === 'string'
  );
}

export function parseEncryptedEnvelope(raw: string | null): EncryptedVaultEnvelope | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isEncryptedVaultEnvelope(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export interface VaultCryptoSession {
  key: CryptoKey;
  salt: string;
  iterations: number;
}

export async function deriveVaultSession(
  passphrase: string,
  saltBase64?: string,
  iterations = PBKDF2_ITERATIONS
): Promise<VaultCryptoSession> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this environment');
  }
  if (!passphrase) {
    throw new Error('Passphrase cannot be empty');
  }
  const saltBytes = saltBase64
    ? base64ToBytes(saltBase64)
    : globalThis.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(SALT_BYTES)));

  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  return {
    key,
    salt: saltBase64 ?? bytesToBase64(saltBytes),
    iterations,
  };
}

export async function encryptWithSession(
  session: VaultCryptoSession,
  plaintext: string
): Promise<string> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(IV_BYTES)));
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    session.key,
    textEncoder.encode(plaintext)
  );
  const envelope: EncryptedVaultEnvelope = {
    vaultotpEncrypted: true,
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iterations: session.iterations,
    salt: session.salt,
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(ciphertext)),
  };
  return JSON.stringify(envelope);
}

export async function decryptEnvelope(
  envelope: EncryptedVaultEnvelope,
  passphrase: string
): Promise<{ plaintext: string; session: VaultCryptoSession }> {
  const session = await deriveVaultSession(passphrase, envelope.salt, envelope.iterations);
  const plaintextBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(envelope.iv) },
    session.key,
    base64ToBytes(envelope.data)
  );
  return {
    plaintext: textDecoder.decode(plaintextBuffer),
    session,
  };
}

export async function encryptVaultJson(plaintext: string, passphrase: string): Promise<string> {
  const session = await deriveVaultSession(passphrase);
  return encryptWithSession(session, plaintext);
}

export async function decryptVaultJson(encryptedJson: string, passphrase: string): Promise<string> {
  const envelope = parseEncryptedEnvelope(encryptedJson);
  if (!envelope) {
    throw new Error('Invalid encrypted VaultOTP backup');
  }
  const { plaintext } = await decryptEnvelope(envelope, passphrase);
  return plaintext;
}
