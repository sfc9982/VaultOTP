import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let filePath = path.join(DIST_DIR, reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname);
      if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, '404.html');
        res.statusCode = 404;
      }
      const ext = path.extname(filePath);
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function run() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html not found. Run npm run build first.');
  }
  const { server, url } = await startStaticServer();
  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({ executablePath, headless: true });
  const errors = [];

  try {
    const context = await browser.newContext({ locale: 'en-US' });
    const page = await context.newPage();
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('icons.bitwarden.net')) errors.push(`console.error: ${text}`);
      }
    });

    // 1. Load empty state
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Add your first code' }).waitFor();

    // 2. Import Bitwarden JSON with a duplicate to verify preview & native <dialog>
    await page.getByRole('button', { name: 'Import Data' }).first().click();
    const importDialog = page.locator('dialog.vault-dialog');
    await importDialog.waitFor({ state: 'visible' });
    const sample = JSON.stringify({
      encrypted: false,
      folders: [{ id: 'f1', name: 'Work' }],
      items: [
        {
          id: 'bw-1',
          folderId: 'f1',
          type: 1,
          name: 'GitHub',
          login: { username: 'alice@example.com', totp: 'JBSWY3DPEHPK3PXP' },
        },
        {
          id: 'bw-2',
          folderId: 'f1',
          type: 1,
          name: 'GitHub Duplicate',
          login: { username: 'alice@example.com', totp: 'JBSWY3DPEHPK3PXP' },
        },
        {
          id: 'bw-3',
          folderId: 'f1',
          type: 1,
          name: 'Cloudflare',
          login: { username: 'ops@example.com', totp: 'MFRGGZDFMZTWQ2LK' },
        },
      ],
    });
    await importDialog.locator('textarea').fill(sample);
    await importDialog.getByRole('button', { name: 'Preview' }).click();
    await importDialog.locator('.import-preview').waitFor();
    await importDialog.getByRole('button', { name: 'Import JSON' }).click();
    await importDialog.waitFor({ state: 'hidden' });

    assert.equal(await page.locator('tbody tr').count(), 2);

    // 3. Edit account via AccountDialog
    await page.getByRole('button', { name: 'GitHub', exact: true }).click();
    const accountDialog = page.locator('dialog.vault-dialog');
    await accountDialog.waitFor({ state: 'visible' });
    await accountDialog.getByRole('button', { name: 'Edit account' }).click();
    await accountDialog.getByLabel('Name', { exact: true }).fill('GitHub Prod');
    await accountDialog.getByRole('button', { name: 'Save' }).click();
    await accountDialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'GitHub Prod', exact: true }).waitFor();

    // 4. QR Migration Modal renders QR image and masks secret/URI
    await page.locator('tbody tr').first().getByRole('button', { name: 'QR Code' }).click();
    const qrDialog = page.locator('dialog.vault-dialog');
    await qrDialog.waitFor({ state: 'visible' });
    const qrImg = qrDialog.locator('img');
    await qrImg.waitFor({ state: 'visible' });
    const qrSrc = await qrImg.getAttribute('src');
    assert.ok(qrSrc?.startsWith('data:image/png;base64,'));
    const maskedText = await qrDialog.textContent();
    assert.ok(!maskedText?.includes('JBSWY3DPEHPK3PXP'), 'Secret must stay masked before reveal');
    await qrDialog.getByRole('button', { name: 'Show' }).click();
    const revealedText = await qrDialog.textContent();
    assert.ok(revealedText?.includes('JBSWY3DPEHPK3PXP'), 'Secret must appear after reveal');
    await page.keyboard.press('Escape');
    await qrDialog.waitFor({ state: 'hidden' });

    // 5. Enable AES-GCM passphrase lock, verify encrypted localStorage, lock & unlock
    await page.getByRole('button', { name: 'Settings' }).first().click();
    const settingsDialog = page.locator('dialog.vault-dialog');
    await settingsDialog.waitFor({ state: 'visible' });
    await settingsDialog.getByLabel('Passphrase', { exact: true }).fill('hunter2-pass');
    await settingsDialog.getByLabel('Confirm passphrase', { exact: true }).fill('hunter2-pass');
    await settingsDialog.getByRole('button', { name: 'Enable passphrase lock' }).click();
    await settingsDialog.getByRole('button', { name: 'Remove passphrase lock' }).waitFor();

    const storedRaw = await page.evaluate(() => localStorage.getItem('vaultotp_bitwarden_state_v2'));
    assert.ok(storedRaw && !storedRaw.includes('JBSWY3DPEHPK3PXP'), 'Encrypted storage must not leak plaintext secret');
    assert.ok(storedRaw?.includes('"vaultotpEncrypted":true'));

    await settingsDialog.getByRole('button', { name: 'Lock now' }).click();
    await page.getByRole('heading', { name: 'Vault is locked' }).waitFor();
    await page.locator('#vault-unlock-passphrase').fill('wrong-pass');
    await page.getByRole('button', { name: 'Unlock' }).click();
    await page.getByRole('alert').waitFor();
    await page.locator('#vault-unlock-passphrase').fill('hunter2-pass');
    await page.getByRole('button', { name: 'Unlock' }).click();
    await page.getByRole('button', { name: 'GitHub Prod', exact: true }).waitFor();

    assert.deepEqual(errors, [], `Unexpected browser errors:\n${errors.join('\n')}`);
    console.log('E2E checks PASSED (import preview, edit, QR masking, AES-GCM lock/unlock)');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
