import test from 'node:test';
import { readSnapshot, saveSnapshot } from '../lib/vaultStorage';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  cleanBase32Secret,
  decodeBase32,
  encodeBase32,
  generateTotp,
  parseTotpField,
  buildOtpauthUri,
} from '../lib/totp';
import {
  buildOtpMigrationUris,
  exportOtpauthUriList,
  parseOtpauthUriList,
  parseOtpMigrationUri,
} from '../lib/otpMigration';
import {
  decryptVaultJson,
  encryptVaultJson,
  parseEncryptedEnvelope,
} from '../lib/vaultCrypto';
import {
  parseBitwardenJson,
  exportToBitwardenJson,
  previewImport,
  uniqueItems,
} from '../lib/bitwardenParser';
import { resolveLocale, TRANSLATIONS } from '../lib/i18n';

test('Base32 cleaning and decoding handles spaces, hyphens, and lowercase', () => {
  const raw = 'jbsw y3dp-ehpk 3pxp===';
  const cleaned = cleanBase32Secret(raw);
  assert.equal(cleaned, 'JBSWY3DPEHPK3PXP');

  const decoded = decodeBase32(raw);
  assert.equal(decoded.length, 10);
  // JBSWY3DPEHPK3PXP is "Hello!" + 0xDE, 0xAD, 0xBE, 0xEF
  assert.equal(decoded[0], 0x48); // 'H'
  assert.equal(decoded[1], 0x65); // 'e'
});

test('RFC 6238 SHA1 test vectors match official specification', () => {
  // RFC 6238 ASCII secret "12345678901234567890" -> Base32: GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ
  const config = {
    secret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
    issuer: 'RFC6238',
    account: 'test@ietf.org',
    algorithm: 'SHA1' as const,
    digits: 8,
    period: 30,
  };

  // T = 59 sec -> 94287082
  const res59 = generateTotp(config, 59 * 1000);
  assert.equal(res59.code, '94287082');
  assert.equal(res59.remainingSeconds, 1);

  // T = 1111111109 sec -> 07081804
  const res111 = generateTotp(config, 1111111109 * 1000);
  assert.equal(res111.code, '07081804');
});

test('parseTotpField supports otpauth://, steam://, and raw Base32 secrets', () => {
  const otpauthParsed = parseTotpField(
    'otpauth://totp/Cloudflare:secops@infra.io?secret=MFRGGZDFMZTWQ2LK&issuer=Cloudflare&algorithm=SHA256&digits=6&period=30',
    'Cloudflare'
  );
  assert.equal(otpauthParsed.issuer, 'Cloudflare');
  assert.equal(otpauthParsed.account, 'secops@infra.io');
  assert.equal(otpauthParsed.algorithm, 'SHA256');
  assert.equal(otpauthParsed.digits, 6);
  assert.equal(otpauthParsed.secret, 'MFRGGZDFMZTWQ2LK');

  const steamParsed = parseTotpField('steam://JBSWY3DPEHPK3PXP', 'Steam Account', 'gamer');
  assert.equal(steamParsed.isSteam, true);
  assert.equal(steamParsed.digits, 5);
  const steamCode = generateTotp(steamParsed, 1700000000000);
  assert.equal(steamCode.code.length, 5);

  const builtUri = buildOtpauthUri(otpauthParsed);
  assert.ok(builtUri.startsWith('otpauth://totp/Cloudflare:secops%40infra.io?'));
  assert.ok(builtUri.includes('secret=MFRGGZDFMZTWQ2LK'));
  assert.ok(builtUri.includes('algorithm=SHA256'));

  const roundTrip = parseTotpField(builtUri, 'Fallback');
  assert.equal(roundTrip.issuer, 'Cloudflare');
  assert.equal(roundTrip.account, 'secops@infra.io');
  assert.equal(roundTrip.algorithm, 'SHA256');
});

test('parseBitwardenJson parses folders, extracts TOTP items, and rejects encrypted exports', () => {
  const fixtureJson = JSON.stringify({
    encrypted: false,
    folders: [
      { id: 'folder-cloud', name: '云服务' },
      { id: 'folder-work', name: '工作' },
    ],
    items: [
      {
        id: 'bw-1',
        folderId: 'folder-cloud',
        type: 1,
        name: 'GitHub',
        favorite: true,
        login: {
          uris: [{ uri: 'https://github.com' }],
          username: 'dev@kernel.org',
          totp: 'otpauth://totp/GitHub:dev@kernel.org?secret=JBSWY3DPEHPK3PXP&issuer=GitHub',
        },
      },
      {
        id: 'bw-2',
        folderId: 'folder-work',
        type: 1,
        name: 'AWS Console',
        favorite: false,
        login: {
          uris: [{ uri: 'https://aws.amazon.com' }],
          username: 'admin@infra.io',
          totp: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
        },
      },
      {
        id: 'bw-3',
        folderId: 'folder-work',
        type: 1,
        name: 'No TOTP Login',
        favorite: false,
        login: {
          username: 'user@example.com',
          totp: null,
        },
      },
    ],
  });

  const parsed = parseBitwardenJson(fixtureJson, '测试备份');
  assert.equal(parsed.totalItemsInBackup, 3);
  assert.equal(parsed.totpItemsCount, 2);
  assert.equal(parsed.folders.length, 2);

  const githubItem = parsed.items.find((i) => i.name === 'GitHub');
  assert.ok(githubItem);
  assert.equal(githubItem.folderName, '云服务');
  assert.equal(githubItem.totp.secret, 'JBSWY3DPEHPK3PXP');

  // Round-trip export test
  const exportedJson = exportToBitwardenJson(parsed.items);
  const reParsed = parseBitwardenJson(exportedJson, '重新导入');
  assert.equal(reParsed.totpItemsCount, 2);

  // Encrypted Bitwarden export must throw helpful error
  assert.throws(
    () =>
      parseBitwardenJson(
        JSON.stringify({ encrypted: true, passwordProtected: true, data: 'abc' }),
        'encrypted.json',
        TRANSLATIONS['zh-CN']
      ),
    /加密导出/
  );
  assert.throws(
    () =>
      parseBitwardenJson(
        JSON.stringify({ encrypted: true, passwordProtected: true, data: 'abc' })
      ),
    /unencrypted/i
  );
});

test('RFC 6238 SHA-256 and SHA-512 test vectors match official specification', () => {
  const vectors: Array<['SHA256' | 'SHA512', string, number, string]> = [
    ['SHA256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', 59, '46119246'],
    ['SHA256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', 1111111109, '68084774'],
    ['SHA256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', 1234567890, '91819424'],
    ['SHA256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', 20000000000, '77737706'],
    ['SHA512', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA', 59, '90693936'],
    ['SHA512', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA', 1111111109, '25091201'],
    ['SHA512', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA', 1234567890, '93441116'],
    ['SHA512', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA', 20000000000, '47863826'],
  ];

  for (const [algorithm, secret, timeSec, expected] of vectors) {
    const res = generateTotp(
      { secret, issuer: 'RFC6238', account: 'test@ietf.org', algorithm, digits: 8, period: 30 },
      timeSec * 1000
    );
    assert.equal(res.code, expected);
  }
});

test('Steam Guard code matches reference HMAC-SHA1 calculation', () => {
  const secret = 'JBSWY3DPEHPK3PXP';
  const ts = 1700000000000;
  const counter = Math.floor(Math.floor(ts / 1000) / 30);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac('sha1', Buffer.from(decodeBase32(secret))).update(counterBuf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  let full =
    ((digest[offset] & 0x7f) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];
  const alphabet = '23456789BCDFGHJKMNPQRTVWXY';
  let expected = '';
  for (let i = 0; i < 5; i++) {
    expected += alphabet[full % alphabet.length];
    full = Math.floor(full / alphabet.length);
  }

  const parsed = parseTotpField(`steam://${secret}?extra=1`, 'Steam', 'gamer');
  assert.equal(parsed.isSteam, true);
  assert.equal(generateTotp(parsed, ts).code, expected);

  const encoderSteam = parseTotpField(
    `otpauth://totp/Game:alice?secret=${secret}&issuer=MyGame&digits=5&encoder=steam`,
    'Game'
  );
  assert.equal(encoderSteam.isSteam, true);
  assert.equal(encoderSteam.digits, 5);
});

test('decodeBase32 and parseTotpField reject invalid secrets and unsupported URIs', () => {
  assert.throws(() => decodeBase32(''), /empty/i);
  assert.throws(() => decodeBase32('A'), /too short/i);
  assert.throws(() => parseTotpField('otpauth://hotp/GitHub:alice?secret=JBSWY3DPEHPK3PXP&counter=1', 'GitHub'), /HOTP/i);
  assert.throws(() => parseTotpField('otpauth://totp/Bad:a%ZZ?secret=JBSWY3DPEHPK3PXP', 'Bad'), /percent-encoding/i);
  assert.throws(() => parseTotpField('otpauth://totp/GitHub:alice?secret=JBSWY3DPEHPK3PXP&algorithm=MD5', 'GitHub'), /algorithm/i);
  assert.throws(() => parseTotpField('otpauth://totp/GitHub:alice?secret=JBSWY3DPEHPK3PXP&digits=10', 'GitHub'), /digits/i);
  assert.throws(() => parseTotpField('otpauth://totp/GitHub:alice?secret=JBSWY3DPEHPK3PXP&period=0', 'GitHub'), /period/i);
  assert.throws(() => parseTotpField('https://example.com?secret=JBSWY3DPEHPK3PXP', 'Site'), /Base32/i);

  const spaceUri = buildOtpauthUri({
    secret: 'JBSWY3DPEHPK3PXP',
    issuer: 'My Service',
    account: 'alice smith@example.com',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });
  assert.ok(spaceUri.includes('issuer=My%20Service'));
  assert.ok(!spaceUri.includes('issuer=My+Service'));

  const noNext = generateTotp(
    {
      secret: 'JBSWY3DPEHPK3PXP',
      issuer: 'GitHub',
      account: 'alice',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
    },
    1700000000000,
    { includeNext: false }
  );
  assert.equal(noNext.code.length, 6);
  assert.equal(noNext.nextCode, '');
  assert.equal(noNext.formattedNextCode, '');
});

test('parseBitwardenJson handles malformed fields, orphan folders, and colliding collection IDs', () => {
  const parsed = parseBitwardenJson(
    JSON.stringify({
      encrypted: false,
      folders: [{ id: 'shared-id', name: 'Work Folder' }],
      collections: [{ id: 'shared-id', name: 'Org Collection' }],
      items: [
        { id: 123, name: 456, folderId: 'shared-id', notes: 789, login: { username: 101, uris: [{ uri: 202 }], totp: 'JBSWY3DPEHPK3PXP' } },
        { id: 'bad-totp', name: 'Bad Type', login: { totp: 12345 } },
        { id: 'orphan', name: 'Orphan', folderId: 'missing-folder', login: { totp: 'JBSWY3DPEHPK3PXP' } },
        { id: 'col-item', name: 'Col Item', collectionIds: ['shared-id'], login: { totp: 'JBSWY3DPEHPK3PXP' } },
      ],
    })
  );

  assert.equal(parsed.totpItemsCount, 3);
  assert.equal(parsed.skippedInvalidTotp.length, 1);
  assert.equal(parsed.items[0].folderName, 'Work Folder');
  assert.equal(parsed.items[0].notes, null);
  assert.equal(parsed.items[1].folderId, null);
  assert.equal(parsed.items[2].folderName, 'Org Collection');
  assert.notEqual(parsed.items[0].folderId, parsed.items[2].folderId);

  const exported = JSON.parse(exportToBitwardenJson(parsed.items)) as { folders: Array<{ id: string; name: string }> };
  assert.equal(exported.folders.some((f) => f.id === 'missing-folder'), false);
});

test('resolveLocale selects saved or browser locale with English fallback', () => {
  assert.equal(resolveLocale('ja', ['en-US']), 'ja');
  assert.equal(resolveLocale(null, ['zh-TW']), 'zh-TW');
  assert.equal(resolveLocale(null, ['zh-Hant-HK']), 'zh-TW');
  assert.equal(resolveLocale(null, ['zh-Hans']), 'zh-CN');
  assert.equal(resolveLocale(null, ['fr-FR']), 'en');
});

test('Bitwarden JSON round-trip preserves secondary URIs and match modes', () => {
  const parsed = parseBitwardenJson(
    JSON.stringify({
      encrypted: false,
      items: [
        {
          id: 'multi-uri',
          name: 'Multi',
          login: {
            uris: [
              { match: 1, uri: 'https://primary.example.com' },
              { match: 3, uri: 'https://secondary.example.com/login' },
            ],
            totp: 'JBSWY3DPEHPK3PXP',
          },
        },
      ],
    })
  );

  const exported = JSON.parse(exportToBitwardenJson(parsed.items)) as {
    items: Array<{ login: { uris: Array<{ match: number | null; uri: string }> } }>;
  };
  assert.deepEqual(exported.items[0].login.uris, [
    { match: 1, uri: 'https://primary.example.com' },
    { match: 3, uri: 'https://secondary.example.com/login' },
  ]);
});

function sampleVault() {
  return parseBitwardenJson(JSON.stringify({
    items: ['Example', 'Alias', 'Another'].map((name, index) => ({
      id: index === 2 ? 'vaultotp-1' : 'repeated', name,
      login: { totp: index === 2 ? 'MFRGGZDFMZTWQ2LK' : 'JBSWY3DPEHPK3PXP' },
    })),
  }));
}

test('IDs are isolated within a file, across merges, and in existing snapshots', () => {
  const { items } = sampleVault();
  assert.equal(new Set(items.map(item => item.id)).size, 3);
  assert.equal(items[2].id, 'vaultotp-1');
  const merged = [...items, ...uniqueItems(items, items)];
  assert.equal(new Set(merged.map(item => item.id)).size, 6);
  const legacy = JSON.stringify({ items: [items[0], items[0]] });
  const { vault } = readSnapshot(legacy);
  assert.equal(vault.items.filter(item => item.id !== vault.items[0].id).length, 1);
});

test('preview distinguishes duplicates from accounts with different OTP settings', () => {
  const { items } = sampleVault();
  assert.deepEqual(previewImport(items, []).map(row => row.duplicate), [false, true, false]);
  assert.ok(previewImport(items, items).every(row => row.duplicate));
  const variant = { ...items[0], totp: { ...items[0].totp, period: 60 } };
  assert.equal(previewImport([variant], items)[0].duplicate, false);
});

test('stale edits cannot overwrite an import saved in another tab', () => {
  let raw: string | null = null;
  const storage = { getItem: () => raw, setItem: (_: string, value: string) => { raw = value; } };
  const stale = readSnapshot(null);
  const first = { ...readSnapshot(null), vault: sampleVault() };
  assert.equal(saveSnapshot(storage, first), 'saved');
  assert.equal(saveSnapshot(storage, stale), 'conflict');
  assert.equal(readSnapshot(raw).vault.items.length, 3);
});

test('invalid JSON and incomplete entries preserve the original until explicit recovery', () => {
  const item = sampleVault().items[0];
  for (const raw of ['{', '{}', JSON.stringify({ items: [item, { ...item, totp: null }] })]) {
    const snapshot = readSnapshot(raw);
    assert.equal(snapshot.damaged, true);
    assert.equal(snapshot.raw, raw);
    assert.equal(snapshot.vault.items.length, raw.includes('items') ? 1 : 0);
    let writes = 0;
    assert.equal(saveSnapshot({ getItem: () => raw, setItem: () => { writes++; } }, snapshot), 'recovery');
    assert.equal(writes, 0);
  }
});

test('repeated storage failures can retry the latest draft against the original snapshot', () => {
  const snapshot = { ...readSnapshot(null), vault: sampleVault() };
  let raw: string | null = null;
  let blocked = true;
  const storage = {
    getItem: () => raw,
    setItem: (_: string, next: string) => {
      if (blocked) throw new Error('Quota exceeded');
      raw = next;
    },
  };
  assert.equal(saveSnapshot(storage, snapshot), 'failed');
  snapshot.vault.items[0].name = 'Updated';
  assert.equal(saveSnapshot(storage, snapshot), 'failed');
  assert.equal(snapshot.raw, null);
  blocked = false;
  assert.equal(saveSnapshot(storage, snapshot), 'saved');
  assert.equal(readSnapshot(raw).vault.items[0].name, 'Updated');
});

test('provisioning labels differing only by case survive QR round trips', () => {
  const config = { ...sampleVault().items[0].totp, issuer: 'Example', account: 'example' };
  const parsed = parseTotpField(buildOtpauthUri(config), 'Alias');
  assert.equal(parsed.account, 'example');
  assert.equal(parsed.issuer, 'Example');
});

test('literal TOTP service names survive migration independently of display aliases', () => {
  const config = { ...sampleVault().items[0].totp, issuer: 'TOTP', account: 'TOTP' };
  assert.equal(parseTotpField(buildOtpauthUri(config), 'Alias').account, 'TOTP');
});

test('encodeBase32 round-trips with decodeBase32', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(encodeBase32(decodeBase32(secret)), secret);
  assert.equal(encodeBase32(decodeBase32('JBSWY3DPEHPK3PXP')), 'JBSWY3DPEHPK3PXP');
  assert.throws(() => encodeBase32(new Uint8Array(0)), /empty/i);
});

test('otpauth-migration:// encodes and decodes TOTP batches and skips incompatible items', () => {
  const items = [
    {
      id: 'm1',
      name: 'GitHub',
      username: 'alice@example.com',
      folderId: null,
      folderName: 'No Folder',
      favorite: false,
      domain: null,
      uri: null,
      notes: null,
      rawTotp: 'JBSWY3DPEHPK3PXP',
      totp: { secret: 'JBSWY3DPEHPK3PXP', issuer: 'GitHub', account: 'alice@example.com', algorithm: 'SHA1' as const, digits: 6, period: 30 },
      otpauthUri: '',
    },
    {
      id: 'm2',
      name: 'Cloudflare',
      username: 'ops@example.com',
      folderId: null,
      folderName: 'No Folder',
      favorite: false,
      domain: null,
      uri: null,
      notes: null,
      rawTotp: 'MFRGGZDFMZTWQ2LK',
      totp: { secret: 'MFRGGZDFMZTWQ2LK', issuer: 'Cloudflare', account: 'ops@example.com', algorithm: 'SHA256' as const, digits: 8, period: 30 },
      otpauthUri: '',
    },
    {
      id: 'm3',
      name: 'Steam',
      username: 'gamer',
      folderId: null,
      folderName: 'No Folder',
      favorite: false,
      domain: null,
      uri: null,
      notes: null,
      rawTotp: 'steam://JBSWY3DPEHPK3PXP',
      totp: { secret: 'JBSWY3DPEHPK3PXP', issuer: 'Steam', account: 'gamer', algorithm: 'SHA1' as const, digits: 5, period: 30, isSteam: true },
      otpauthUri: '',
    },
  ];
  items.forEach((item) => { item.otpauthUri = buildOtpauthUri(item.totp); });

  const { uris, skipped } = buildOtpMigrationUris(items, 1);
  assert.equal(skipped, 1);
  assert.equal(uris.length, 2);

  const parsed = parseOtpMigrationUri(uris.join('\n'));
  assert.equal(parsed.totpItemsCount, 2);
  assert.equal(parsed.items[0].totp.secret, 'JBSWY3DPEHPK3PXP');
  assert.equal(parsed.items[0].totp.algorithm, 'SHA1');
  assert.equal(parsed.items[1].totp.secret, 'MFRGGZDFMZTWQ2LK');
  assert.equal(parsed.items[1].totp.algorithm, 'SHA256');
  assert.equal(parsed.items[1].totp.digits, 8);
});

test('otpauth:// URI list export and import round-trip', () => {
  const items = sampleVault().items.map((item) => ({ ...item, otpauthUri: buildOtpauthUri(item.totp) }));
  const exported = exportOtpauthUriList(items);
  const reimported = parseOtpauthUriList(exported);
  assert.equal(reimported.totpItemsCount, items.length);
  assert.equal(reimported.items[0].totp.secret, items[0].totp.secret);
});

test('AES-GCM vault encryption round-trips and rejects wrong passphrase or tampering', async () => {
  const plaintext = JSON.stringify({ encrypted: false, items: sampleVault().items });
  const encrypted = await encryptVaultJson(plaintext, 'correct horse battery staple');
  const envelope = parseEncryptedEnvelope(encrypted);
  assert.ok(envelope);
  assert.equal(envelope.kdf, 'PBKDF2-SHA256');
  assert.ok(!encrypted.includes(sampleVault().items[0].totp.secret));

  const decrypted = await decryptVaultJson(encrypted, 'correct horse battery staple');
  assert.equal(decrypted, plaintext);

  await assert.rejects(() => decryptVaultJson(encrypted, 'wrong passphrase'));

  const tampered = JSON.stringify({ ...envelope, data: envelope.data.slice(0, -4) + 'AAAA' });
  await assert.rejects(() => decryptVaultJson(tampered, 'correct horse battery staple'));
});
