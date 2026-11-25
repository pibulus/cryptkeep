# cryptkeep 🪦

**Encrypt anything, zero-knowledge.** Drop a file on the mascot → it's encrypted in
your browser with AES-256, you get a secure link + a memorable passphrase. Share the
link; only someone with the key can open it. **Lose the key and it's gone forever.**

## How it works

- **AES-GCM-256** symmetric encryption, **PBKDF2-HMAC-SHA256** key derivation (100k iters),
  unique salt + IV per file — all via the Web Crypto API, client-side.
- The encryption key lives **only in the URL hash** (`#key=…`) and is never sent to the
  server — true zero-knowledge. The server only ever stores ciphertext.
- Memorable word passphrases (4/6/8 words) instead of random gibberish.
- Stored files **auto-expire after 14 days** (configurable) — keeps the vault tidy and
  fits the "gone forever" promise.

## Storage

Encrypted blobs are streamed to disk on the self-hosted server (the Pi — own hardware),
with a size cap (default 250 MB) and TTL sweep. See `src/routes/api/files/+server.js`.
Roadmap: swap to the Pi's resumable chunked-upload pattern for very large files.

## Stack

SvelteKit · Svelte 5 · Tailwind + DaisyUI · `@sveltejs/adapter-node`.
Core: `src/lib/services/encryptionService.js` (Web Crypto, zero deps).
Living mascot via the [softstack-mascot](https://github.com/pibulus/softstack-mascot) kit.

## Dev

```bash
npm install
npm run dev      # http://localhost:3005
npm run build
npm run check
```

Env: `CRYPTKEEP_MAX_BYTES` (default 250 MB), `CRYPTKEEP_TTL_DAYS` (default 14).

## Themes

Four themes (gothic / moss / crypt / cyberpunk) via `html[data-theme]` + CSS vars.

## Deploy

UI currently hosted on **Netlify** at **https://cryptkeep.app** (`DEPLOY_TARGET=netlify`), with `@sveltejs/adapter-node` for **CHONK** (`pibulus.local`). **Note:** `./data/uploads` requires writable persistent disk on CHONK (serverless Netlify FS is read-only) — slated to either re-home onto CHONK or merge client-side `#key` AES-GCM encryption into QRBuddy's 500 MB drops.

---

Part of the drag-into-mascot micro-app family (DrShrink · metaflush · cryptkeep · iconmakeit).
