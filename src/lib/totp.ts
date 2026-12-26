export type TotpAlgorithm = 'SHA1' | 'SHA256' | 'SHA512';

export interface TotpConfig {
  secret: string; // Clean uppercase Base32 secret
  issuer: string;
  account: string;
  algorithm: TotpAlgorithm;
  digits: number;
  period: number;
  isSteam?: boolean;
}

export interface TotpResult {
  code: string;
  formattedCode: string;
  nextCode: string;
  formattedNextCode: string;
  remainingSeconds: number;
  period: number;
  progress: number; // 1.0 full -> 0.0 empty
  counter: number;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEAM_ALPHABET = '23456789BCDFGHJKMNPQRTVWXY';
const MAX_CACHE_ENTRIES = 4096;

const secretBytesCache = new Map<string, Uint8Array>();
const hotpCodeCache = new Map<string, string>();

function setBounded<K, V>(map: Map<K, V>, key: K, value: V, limit: number): void {
  if (map.size >= limit) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

// Reusable hash message-schedule buffers (safe because all hash functions are synchronous)
const SHA1_W = new Uint32Array(80);
const SHA256_W = new Uint32Array(64);
const SHA512_W_HI = new Uint32Array(80);
const SHA512_W_LO = new Uint32Array(80);

export interface GenerateTotpOptions {
  /** Compute the next period's OTP code. Defaults to true for backward compatibility. */
  includeNext?: boolean;
}

/**
 * Cleans and validates a Base32 secret string, returning uppercase Base32 characters.
 */
export function cleanBase32Secret(raw: string): string {
  return raw
    .trim()
    .replace(/[\s-]+/g, '')
    .replace(/=+$/g, '')
    .toUpperCase();
}

/**
 * Decodes a Base32 string into a Uint8Array according to RFC 4648.
 */
export function decodeBase32(input: string): Uint8Array {
  const cleaned = cleanBase32Secret(input);
  if (!cleaned) {
    throw new Error('Base32 secret is empty');
  }

  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: "${char}"`);
    }
    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  if (output.length === 0) {
    throw new Error('Base32 secret is too short');
  }

  return new Uint8Array(output);
}

/**
 * Encodes raw bytes into unpadded uppercase Base32 (RFC 4648).
 */
export function encodeBase32(bytes: Uint8Array): string {
  if (bytes.length === 0) {
    throw new Error('Cannot encode empty byte array as Base32');
  }
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function getCachedSecretBytes(secret: string): Uint8Array {
  const cached = secretBytesCache.get(secret);
  if (cached) return cached;
  const decoded = decodeBase32(secret);
  setBounded(secretBytesCache, secret, decoded, MAX_CACHE_ENTRIES);
  return decoded;
}

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function rotl32(x: number, n: number): number {
  return (x << n) | (x >>> (32 - n));
}

export function sha1(message: Uint8Array): Uint8Array {
  const ml = message.length;
  const bitLength = ml * 8;
  const padLen = ((ml + 8) >>> 6 << 6) + 64;
  const padded = new Uint8Array(padLen);
  padded.set(message);
  padded[ml] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(padLen - 4, bitLength >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = SHA1_W;

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i++) {
      w[i] = rotl32(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f = 0;
      let k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl32(a, 5) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = rotl32(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }

  const out = new Uint8Array(20);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  return out;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(message: Uint8Array): Uint8Array {
  const ml = message.length;
  const bitLength = ml * 8;
  const padLen = ((ml + 8) >>> 6 << 6) + 64;
  const padded = new Uint8Array(padLen);
  padded.set(message);
  padded[ml] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(padLen - 4, bitLength >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = SHA256_W;

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

const SHA512_K_HI = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  0xca273ece, 0xd186b8c7, 0xeada7dd6, 0xf57d4f7f, 0x06f067aa, 0x0a637dc5, 0x113f9804, 0x1b710b35,
  0x28db77f5, 0x32caab7b, 0x3c9ebe0a, 0x431d67c4, 0x4cc5d4be, 0x597f299c, 0x5fcb6fab, 0x6c44198c,
]);

const SHA512_K_LO = new Uint32Array([
  0xd728ae22, 0x23ef65cd, 0xec4d3b2f, 0x8189dbbc, 0xf348b538, 0xb605d019, 0xaf194f9b, 0xda6d8118,
  0xa3030242, 0x45706fbe, 0x4ee4b28c, 0xd5ffb4e2, 0xf27b896f, 0x3b1696b1, 0x25c71235, 0xcf692694,
  0x9ef14ad2, 0x384f25e3, 0x8b8cd5b5, 0x77ac9c65, 0x592b0275, 0x6ea6e483, 0xbd41fbd4, 0x831153b5,
  0xee66dfab, 0x2db43210, 0x98fb213f, 0xbeef0ee4, 0x3da88fc2, 0x930aa725, 0xe003826f, 0x0a0e6e70,
  0x46d22ffc, 0x5c26c926, 0x5ac42aed, 0x9d95b3df, 0x8baf63de, 0x3c77b2a8, 0x47edaee6, 0x1482353b,
  0x4cf10364, 0xbc423001, 0xd0f89791, 0x0654be30, 0xd6ef5218, 0x5565a910, 0x5771202a, 0x32bbd1b8,
  0xb8d2d0c8, 0x5141ab53, 0xdf8eeb99, 0xe19b48a8, 0xc5c95a63, 0xe3418acb, 0x7763e373, 0xd6b2b8a3,
  0x5defb2fc, 0x43172f60, 0xa1f0ab72, 0x1a6439ec, 0x23631e28, 0xde82bde9, 0xb2c67915, 0xe372532b,
  0xea26619c, 0x21c0c207, 0xcde0eb1e, 0xee6ed178, 0x72176fba, 0xa2c898a6, 0xbef90dae, 0x131c471b,
  0x23047d84, 0x40c72493, 0x15c9bebc, 0x9c100d4c, 0xcb3e42b6, 0xfc657e2a, 0x3ad6faec, 0x4a475817,
]);

export function sha512(message: Uint8Array): Uint8Array {
  const ml = message.length;
  const bitLength = ml * 8;
  const padLen = Math.ceil((ml + 17) / 128) * 128;
  const padded = new Uint8Array(padLen);
  padded.set(message);
  padded[ml] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(padLen - 4, bitLength >>> 0, false);

  let h0h = 0x6a09e667, h0l = 0xf3bcc908;
  let h1h = 0xbb67ae85, h1l = 0x84caa73b;
  let h2h = 0x3c6ef372, h2l = 0xfe94f82b;
  let h3h = 0xa54ff53a, h3l = 0x5f1d36f1;
  let h4h = 0x510e527f, h4l = 0xade682d1;
  let h5h = 0x9b05688c, h5l = 0x2b3e6c1f;
  let h6h = 0x1f83d9ab, h6l = 0xfb41bd6b;
  let h7h = 0x5be0cd19, h7l = 0x137e2179;

  const wH = SHA512_W_HI;
  const wL = SHA512_W_LO;

  for (let offset = 0; offset < padLen; offset += 128) {
    for (let i = 0; i < 16; i++) {
      wH[i] = view.getUint32(offset + i * 8, false);
      wL[i] = view.getUint32(offset + i * 8 + 4, false);
    }
    for (let i = 16; i < 80; i++) {
      const xh = wH[i - 15], xl = wL[i - 15];
      // s0 = rotr(1) ^ rotr(8) ^ shr(7)
      const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7);
      const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));

      const yh = wH[i - 2], yl = wL[i - 2];
      // s1 = rotr(19) ^ rotr(61) ^ shr(6)
      // rotr(61): hi = (yl >>> 29) | (yh << 3), lo = (yh >>> 29) | (yl << 3)
      const s1h = ((yh >>> 19) | (yl << 13)) ^ ((yl >>> 29) | (yh << 3)) ^ (yh >>> 6);
      const s1l = ((yl >>> 19) | (yh << 13)) ^ ((yh >>> 29) | (yl << 3)) ^ ((yl >>> 6) | (yh << 26));

      const lo = (wL[i - 16] >>> 0) + (s0l >>> 0) + (wL[i - 7] >>> 0) + (s1l >>> 0);
      wL[i] = lo | 0;
      wH[i] = (wH[i - 16] + s0h + wH[i - 7] + s1h + Math.floor(lo / 0x100000000)) | 0;
    }

    let ah = h0h, al = h0l;
    let bh = h1h, bl = h1l;
    let ch = h2h, cl = h2l;
    let dh = h3h, dl = h3l;
    let eh = h4h, el = h4l;
    let fh = h5h, fl = h5l;
    let gh = h6h, gl = h6l;
    let hh = h7h, hl = h7l;

    for (let i = 0; i < 80; i++) {
      // S1 = rotr(14) ^ rotr(18) ^ rotr(41)
      const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
      const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));

      const chh = (eh & fh) ^ (~eh & gh);
      const chl = (el & fl) ^ (~el & gl);

      const t1l = (hl >>> 0) + (S1l >>> 0) + (chl >>> 0) + (SHA512_K_LO[i] >>> 0) + (wL[i] >>> 0);
      const t1h = (hh + S1h + chh + SHA512_K_HI[i] + wH[i] + Math.floor(t1l / 0x100000000)) | 0;

      // S0 = rotr(28) ^ rotr(34) ^ rotr(39)
      const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
      const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));

      const majh = (ah & bh) ^ (ah & ch) ^ (bh & ch);
      const majl = (al & bl) ^ (al & cl) ^ (bl & cl);

      const t2l = (S0l >>> 0) + (majl >>> 0);
      const t2h = (S0h + majh + Math.floor(t2l / 0x100000000)) | 0;

      hh = gh; hl = gl;
      gh = fh; gl = fl;
      fh = eh; fl = el;
      const newEl = (dl >>> 0) + (t1l >>> 0);
      el = newEl | 0;
      eh = (dh + t1h + Math.floor(newEl / 0x100000000)) | 0;
      dh = ch; dl = cl;
      ch = bh; cl = bl;
      bh = ah; bl = al;
      const newAl = (t1l >>> 0) + (t2l >>> 0);
      al = newAl | 0;
      ah = (t1h + t2h + Math.floor(newAl / 0x100000000)) | 0;
    }

    let sumL = (h0l >>> 0) + (al >>> 0); h0l = sumL | 0; h0h = (h0h + ah + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h1l >>> 0) + (bl >>> 0); h1l = sumL | 0; h1h = (h1h + bh + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h2l >>> 0) + (cl >>> 0); h2l = sumL | 0; h2h = (h2h + ch + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h3l >>> 0) + (dl >>> 0); h3l = sumL | 0; h3h = (h3h + dh + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h4l >>> 0) + (el >>> 0); h4l = sumL | 0; h4h = (h4h + eh + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h5l >>> 0) + (fl >>> 0); h5l = sumL | 0; h5h = (h5h + fh + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h6l >>> 0) + (gl >>> 0); h6l = sumL | 0; h6h = (h6h + gh + Math.floor(sumL / 0x100000000)) | 0;
    sumL = (h7l >>> 0) + (hl >>> 0); h7l = sumL | 0; h7h = (h7h + hh + Math.floor(sumL / 0x100000000)) | 0;
  }

  const out = new Uint8Array(64);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0h, false); outView.setUint32(4, h0l, false);
  outView.setUint32(8, h1h, false); outView.setUint32(12, h1l, false);
  outView.setUint32(16, h2h, false); outView.setUint32(20, h2l, false);
  outView.setUint32(24, h3h, false); outView.setUint32(28, h3l, false);
  outView.setUint32(32, h4h, false); outView.setUint32(36, h4l, false);
  outView.setUint32(40, h5h, false); outView.setUint32(44, h5l, false);
  outView.setUint32(48, h6h, false); outView.setUint32(52, h6l, false);
  outView.setUint32(56, h7h, false); outView.setUint32(60, h7l, false);
  return out;
}

export function hmac(
  algorithm: TotpAlgorithm,
  key: Uint8Array,
  message: Uint8Array
): Uint8Array {
  const blockSize = algorithm === 'SHA512' ? 128 : 64;
  const hashFn =
    algorithm === 'SHA512' ? sha512 : algorithm === 'SHA256' ? sha256 : sha1;

  let normalizedKey = key;
  if (normalizedKey.length > blockSize) {
    normalizedKey = hashFn(normalizedKey);
  }

  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(normalizedKey);

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = paddedKey[i] ^ 0x5c;
    iKeyPad[i] = paddedKey[i] ^ 0x36;
  }

  const innerInput = new Uint8Array(blockSize + message.length);
  innerInput.set(iKeyPad, 0);
  innerInput.set(message, blockSize);
  const innerHash = hashFn(innerInput);

  const outerInput = new Uint8Array(blockSize + innerHash.length);
  outerInput.set(oKeyPad, 0);
  outerInput.set(innerHash, blockSize);
  return hashFn(outerInput);
}

/**
 * Generates an HOTP/TOTP code for a given counter (RFC 4226 / RFC 6238).
 */
export function computeHotpForCounter(
  secretBytes: Uint8Array,
  counter: number,
  digits: number,
  algorithm: TotpAlgorithm,
  isSteam = false
): string {
  const counterBytes = new Uint8Array(8);
  const view = new DataView(counterBytes.buffer);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const digest = hmac(algorithm, secretBytes, counterBytes);
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  if (isSteam) {
    let fullToken = binary;
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += STEAM_ALPHABET[fullToken % STEAM_ALPHABET.length];
      fullToken = Math.floor(fullToken / STEAM_ALPHABET.length);
    }
    return code;
  }

  if (!Number.isInteger(digits) || digits < 1 || digits > 10) {
    throw new Error(`Unsupported OTP digits: ${digits}`);
  }
  const mod = Math.pow(10, digits);
  const otp = binary % mod;
  return otp.toString().padStart(digits, '0');
}

export function formatOtpDisplay(code: string, isSteam = false): string {
  if (isSteam || code.length <= 5) {
    return code;
  }
  if (code.length === 6) {
    return `${code.slice(0, 3)} ${code.slice(3)}`;
  }
  if (code.length === 8) {
    return `${code.slice(0, 4)} ${code.slice(4)}`;
  }
  const mid = Math.ceil(code.length / 2);
  return `${code.slice(0, mid)} ${code.slice(mid)}`;
}

function getCachedHotpCode(config: TotpConfig, counter: number): string {
  const key = `${config.secret}|${config.algorithm}|${config.digits}|${config.isSteam ? 1 : 0}|${counter}`;
  const cached = hotpCodeCache.get(key);
  if (cached !== undefined) return cached;
  const secretBytes = getCachedSecretBytes(config.secret);
  const code = computeHotpForCounter(
    secretBytes,
    counter,
    config.digits,
    config.algorithm,
    config.isSteam
  );
  setBounded(hotpCodeCache, key, code, MAX_CACHE_ENTRIES);
  return code;
}

/**
 * Generates current and optionally next TOTP codes and countdown metadata for a given timestamp.
 */
export function generateTotp(
  config: TotpConfig,
  timestampMs: number = Date.now(),
  options?: GenerateTotpOptions
): TotpResult {
  const includeNext = options?.includeNext ?? true;
  const period = config.period > 0 ? config.period : 30;
  const nowSec = Math.floor(timestampMs / 1000);
  const counter = Math.floor(nowSec / period);
  const elapsedInWindow = (timestampMs / 1000) % period;
  const remainingSeconds = period - (nowSec % period);
  const progress = Math.max(0, Math.min(1, (period - elapsedInWindow) / period));

  const code = getCachedHotpCode(config, counter);
  const nextCode = includeNext ? getCachedHotpCode(config, counter + 1) : '';

  return {
    code,
    formattedCode: formatOtpDisplay(code, config.isSteam),
    nextCode,
    formattedNextCode: includeNext ? formatOtpDisplay(nextCode, config.isSteam) : '',
    remainingSeconds,
    period,
    progress,
    counter,
  };
}

/**
 * Infers a clean service/issuer name from an item name or login URL.
 */
function inferIssuerFromUri(uri?: string | null): string | null {
  if (!uri) return null;
  try {
    const parsed = new URL(uri.includes('://') ? uri : `https://${uri}`);
    const host = parsed.hostname.replace(/^www\./i, '');
    const parts = host.split('.');
    if (parts.length >= 2) {
      const main = parts[parts.length - 2];
      return main.charAt(0).toUpperCase() + main.slice(1);
    }
    return host;
  } catch {
    return null;
  }
}

/**
 * Parses a Bitwarden `login.totp` string (raw Base32, `otpauth://totp/...`, or `steam://...`)
 * into a structured TotpConfig.
 */
export function parseTotpField(
  rawTotp: string,
  fallbackItemName: string,
  fallbackUsername?: string | null,
  fallbackUri?: string | null
): TotpConfig {
  const trimmed = rawTotp.trim();
  if (!trimmed) {
    throw new Error('TOTP field is empty');
  }

  const defaultIssuer =
    fallbackItemName.trim() || inferIssuerFromUri(fallbackUri) || 'Account';
  const defaultAccount = fallbackUsername?.trim() || fallbackItemName.trim() || 'user';

  // Case 1: steam://SECRET
  if (trimmed.toLowerCase().startsWith('steam://')) {
    const rawSecret = trimmed.slice('steam://'.length).split(/[?#]/)[0].trim();
    const secret = cleanBase32Secret(rawSecret);
    decodeBase32(secret); // validate
    return {
      secret,
      issuer: fallbackItemName.trim() || 'Steam',
      account: defaultAccount,
      algorithm: 'SHA1',
      digits: 5,
      period: 30,
      isSteam: true,
    };
  }

  // Case 2: otpauth://totp/...
  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      throw new Error('Could not parse otpauth:// URI');
    }

    const otpType = (url.host || url.pathname.replace(/^\/+/, '').split('/')[0] || '').toLowerCase();
    if (otpType === 'hotp') {
      throw new Error('HOTP URIs are not supported');
    }
    if (otpType !== 'totp') {
      throw new Error(`Unsupported otpauth type: ${otpType || 'unknown'}`);
    }

    const rawSecret = url.searchParams.get('secret') || '';
    const secret = cleanBase32Secret(rawSecret);
    decodeBase32(secret); // validate

    // Parse label: otpauth://totp/Issuer:Account or /Account
    const rawEncodedPath = url.host
      ? url.pathname.replace(/^\//, '')
      : url.pathname.replace(/^\/+totp(?:\/|$)/i, '');
    let rawPath: string;
    try {
      rawPath = decodeURIComponent(rawEncodedPath);
    } catch {
      throw new Error('Malformed percent-encoding in otpauth:// URI label');
    }

    let labelIssuer = '';
    let labelAccount = '';
    if (rawPath.includes(':')) {
      const colonIdx = rawPath.indexOf(':');
      labelIssuer = rawPath.slice(0, colonIdx).trim();
      labelAccount = rawPath.slice(colonIdx + 1).trim();
    } else {
      labelAccount = rawPath.trim();
    }

    const paramIssuer = url.searchParams.get('issuer')?.trim() || '';
    const issuer = paramIssuer || labelIssuer || defaultIssuer;
    const account = labelAccount || defaultAccount;

    const rawAlgoParam = url.searchParams.get('algorithm');
    let algorithm: TotpAlgorithm = 'SHA1';
    if (rawAlgoParam !== null && rawAlgoParam.trim() !== '') {
      const rawAlgo = rawAlgoParam.trim().toUpperCase().replace(/-/g, '');
      if (rawAlgo === 'SHA1' || rawAlgo === 'SHA256' || rawAlgo === 'SHA512') {
        algorithm = rawAlgo;
      } else {
        throw new Error(`Unsupported TOTP algorithm: ${rawAlgoParam}`);
      }
    }

    const digitsParamRaw = url.searchParams.get('digits');
    let digits = 6;
    if (digitsParamRaw !== null && digitsParamRaw.trim() !== '') {
      const digitsParam = Number(digitsParamRaw);
      if (!Number.isInteger(digitsParam) || ![5, 6, 7, 8].includes(digitsParam)) {
        throw new Error(`Unsupported TOTP digits: ${digitsParamRaw}`);
      }
      digits = digitsParam;
    }

    const periodParamRaw = url.searchParams.get('period');
    let period = 30;
    if (periodParamRaw !== null && periodParamRaw.trim() !== '') {
      const periodParam = Number(periodParamRaw);
      if (!Number.isInteger(periodParam) || periodParam <= 0 || periodParam > 300) {
        throw new Error(`Unsupported TOTP period: ${periodParamRaw}`);
      }
      period = periodParam;
    }

    const encoderParam = url.searchParams.get('encoder')?.trim().toLowerCase();
    const isSteam =
      encoderParam === 'steam' ||
      (issuer.toLowerCase() === 'steam' && digits === 5);

    return {
      secret,
      issuer,
      account,
      algorithm,
      digits: isSteam ? 5 : digits,
      period,
      isSteam,
    };
  }

  // Case 3: Raw Base32 string (or bare query fragment like secret=XXXX)
  let rawSecretCandidate = trimmed;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && /(?:^|&)secret=/i.test(trimmed)) {
    const match = trimmed.match(/(?:^|&)secret=([A-Za-z2-7=\s-]+)(?:&|$)/i);
    if (match?.[1]) {
      rawSecretCandidate = match[1];
    }
  }

  const secret = cleanBase32Secret(rawSecretCandidate);
  decodeBase32(secret); // Validate Base32 characters

  return {
    secret,
    issuer: defaultIssuer,
    account: defaultAccount,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    isSteam: false,
  };
}

/**
 * Builds a standard `otpauth://totp/...` URI for QR code generation and device migration.
 */
export function buildOtpauthUri(config: TotpConfig): string {
  const cleanIssuer = (config.issuer || 'VaultOTP').trim().replace(/:/g, ' - ');
  const cleanAccount = (config.account || 'account').trim().replace(/:/g, '_');
  const label =
    cleanAccount === cleanIssuer
      ? encodeURIComponent(cleanIssuer)
      : `${encodeURIComponent(cleanIssuer)}:${encodeURIComponent(cleanAccount)}`;

  const queryParts = [
    `secret=${encodeURIComponent(config.secret)}`,
    `issuer=${encodeURIComponent(cleanIssuer)}`,
    `algorithm=${encodeURIComponent(config.algorithm)}`,
    `digits=${encodeURIComponent(String(config.digits))}`,
    `period=${encodeURIComponent(String(config.period))}`,
  ];
  if (config.isSteam) {
    queryParts.push('encoder=steam');
  }

  return `otpauth://totp/${label}?${queryParts.join('&')}`;
}
