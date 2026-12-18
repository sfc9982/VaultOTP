# VaultOTP

VaultOTP is a browser-based authenticator for people moving verification codes out of a Bitwarden export. Import an unencrypted JSON file, find an account, then copy its current code or scan its setup QR code with another authenticator. The interface is in Simplified Chinese.

![VaultOTP list view with sample accounts](docs/vaultotp.png)

## Privacy and storage

**VaultOTP saves verification secrets in plaintext in this site's browser local storage.** Anyone with access to that storage, including scripts running on the same origin, can read the secrets. Use a trusted browser profile and a dedicated origin. Clearing site data removes saved entries. Keep an independent backup before migrating accounts.

- The browser parses imports and generates codes locally. Imported entries can include usernames, website addresses and notes.
- Website icons are enabled by default. Requests to `icons.bitwarden.net` include the site hostname. Turn off **显示网站图标** in the sidebar before importing to avoid these requests.
- JSON exports and setup QR codes contain reusable secrets. Keep them out of version control, screenshots and issue reports. The exported JSON includes TOTP entries and their metadata, with login passwords set to `null`. Keep your original vault backup.

## Run locally

Use Node.js 24 LTS and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:3000](http://localhost:3000). No API key or backend is required.

## Use the authenticator

1. Choose **导入数据** to select or paste an unencrypted Bitwarden JSON export. VaultOTP reads login entries with a valid `login.totp` field. With existing entries, the default merge keeps both copies of repeated imports.
2. Alternatively, choose **添加密钥** and enter a service name and a Base32 secret, `otpauth://` URI or `steam://` URI.
3. Press **Ctrl+K** or **Cmd+K** to search. Click a code to copy it. **Esc** clears the search while the field is focused.
4. Select **二维码** for one account or **批量扫码迁移** for the filtered list. Verify that the destination app generates matching codes before removing the originals.

## Development

```sh
npm run lint
npm test
npm run build
npm run preview
```

GitHub Actions runs the TypeScript check, tests and production build on pushes and pull requests. Tests cover Base32 decoding, RFC 6238 SHA-1 vectors, URI parsing and Bitwarden JSON import and export.

Vite writes static files to `dist/` with relative asset paths. Serve that directory over HTTPS. Browser storage is scoped to the origin, so changing the hostname or port opens a separate set of entries. Paths on the same host and port share storage.

VaultOTP is an independent project unaffiliated with Bitwarden.
