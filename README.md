# VaultOTP

VaultOTP is a browser-based authenticator for people moving verification codes out of a Bitwarden export. Import an unencrypted JSON file, find an account, then copy its current code or scan its setup QR code with another authenticator. The interface supports English, Simplified Chinese, Traditional Chinese and Japanese. VaultOTP follows your browser language until you select a language in Settings. Your choice is saved in this browser.

![VaultOTP list view with sample accounts](docs/vaultotp.png)

## Privacy and storage

**VaultOTP saves verification secrets in plaintext in this site's browser local storage.** Anyone with access to that storage, including scripts running on the same origin, can read the secrets. Use a trusted browser profile and a dedicated origin. Clearing site data removes saved entries. Keep an independent backup before migrating accounts.

- The browser parses imports and generates codes locally. Imported entries can include usernames, website addresses and notes.
- Website icons are enabled by default. Requests to `icons.bitwarden.net` include the site hostname. Turn off **Show website icons** in **Settings** before importing to avoid these requests.
- JSON exports and setup QR codes contain reusable secrets. Keep them out of version control, screenshots and issue reports. The exported JSON includes TOTP entries and their metadata, with login passwords set to `null`. Keep your original vault backup.

## Run locally

Use Node.js 24 LTS and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:3000](http://localhost:3000). No API key or backend is required.

## Use the authenticator

1. Choose **Import Data** to select or paste an unencrypted Bitwarden JSON export. VaultOTP reads login entries with a valid `login.totp` field. Review the preview before confirming. Matching keys with the same algorithm, digits, period and encoder are skipped by default. Choose **Keep duplicates** to include them.
2. Alternatively, choose **Add Key** and enter a service name along with a Base32 secret, `otpauth://` URI, or `steam://` URI.
3. Press **Ctrl+K** or **Cmd+K** to search. Click a code to copy it. **Esc** clears the search while the field is focused.
4. Select **QR Code** for a single entry or **Batch QR Migration** for the filtered list. Verify that the destination app generates matching codes before removing the originals.

Display names and usernames can be edited independently of the issuer and account labels used in migration QR codes and exported OTP URIs.

If saving fails, keep the tab open and use **Retry** or export your changes. If another tab saved a conflicting version, export your edits before choosing **Load saved vault**. When recovery reports unreadable data, download the original snapshot before replacing it with the readable entries. Store that file privately because it contains plaintext keys.

## Development

```sh
npm run lint
npm test
npm run build
npm run preview
```

GitHub Actions runs the TypeScript check, tests and production build on pushes and pull requests. Tests cover Base32 decoding, RFC 6238 SHA-1/SHA-256/SHA-512 vectors, Steam Guard codes, URI parsing, Bitwarden JSON import/export (including malformed inputs) and locale resolution.

Vite writes static files to `dist/` with relative asset paths. Serve that directory over HTTPS. Browser storage is scoped to the origin, so changing the hostname or port opens a separate set of entries. Paths on the same host and port share storage.

## Deploy to Cloudflare Pages

The repository includes `wrangler.jsonc`, `.node-version` (`24`), `public/_headers` (strict CSP, security headers, and asset cache rules), `public/favicon.svg`, and `public/404.html`.

- **Git integration**: Connect the repository in the Cloudflare dashboard with build command `npm run build` and output directory `dist` (`.node-version` pins Node.js 24).
- **Direct upload**: Build locally and deploy with Wrangler:

```sh
npm run build
npx wrangler pages deploy
```

VaultOTP is an independent project unaffiliated with Bitwarden.
