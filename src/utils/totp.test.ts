import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanBase32Secret,
  decodeBase32,
  generateTotp,
  parseTotpField,
  buildOtpauthUri,
} from './totp';
import {
  parseBitwardenJson,
  exportToBitwardenJson,
} from './bitwardenParser';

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
        JSON.stringify({ encrypted: true, passwordProtected: true, data: 'abc' })
      ),
    /加密导出/
  );
});
