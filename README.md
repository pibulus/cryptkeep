# cryptkeep

Private browser dead-drop. Drop a file in, lock it in your browser, and share a link whose unlock key never touches a server.

No accounts, no tracking, and if the key gets lost the file is gone for good.

**[Try it live at cryptkeep.app](https://cryptkeep.app)**

## What it does
- **Browser-side encryption:** Files are locked locally with Web Crypto (AES-GCM-256 + PBKDF2-HMAC-SHA256) before anything leaves your device.
- **Key stays in the link:** The unlock key lives only in the `#` URL fragment, which browsers never send to the server.
- **Memorable passphrases & auto-expiry:** Pick a 4, 6, or 8 word passphrase, and encrypted drops expire automatically after 14 days.

## Run it locally
```bash
git clone https://github.com/pibulus/cryptkeep.git
cd cryptkeep
npm install
npm run dev
```

Runs at `http://localhost:3005`. Optional env vars: `CRYPTKEEP_MAX_BYTES` (default 250 MB) and `CRYPTKEEP_TTL_DAYS` (default 14).

## Architecture notes
- Core crypto lives in `src/lib/services/encryptionService.js` (standard Web Crypto API, zero crypto dependencies).
- Built with SvelteKit, Svelte 5, Tailwind CSS, and `@sveltejs/adapter-node`.

## License
[MIT](LICENSE). Built by [Pablo](https://madebypablo.app) in Melbourne and Bangkok.
