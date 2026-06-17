# cryptkeep — Roadmap 🪦

Living candidate list. North star: **encrypt in your browser, share a link, the key
never touches the server. Lose it and it's gone forever.**

## ✅ v1 (built, not deployed yet)

- AES-GCM-256 + PBKDF2 (100k), per-file salt+IV, all client-side
- Memorable word passphrases; key lives only in the URL hash (zero-knowledge)
- Storage hardened: stream-to-disk, 250MB cap, 14-day auto-expiry (+ "gone forever" UI)
- Verified full round-trip: encrypt → store → passphrase → decrypt → byte-identical
- 4 gothic themes, gravestone mascot, shell parity, supporter stub

## 🎯 v2 candidates

- **Deploy to cryptkeep.app** (Porkbun → Cloudflare → Pi)
- **Icons** from the gravestone mascot
- **Rewire storage to the Pi chunked-upload pattern** (`dropzone.py` style) for big/
  resumable uploads — see memory `pi-dropzone-reference`. Current naive single-POST is
  fine for normal sizes; chunking only if people hit the wall.
- **Burn-after-reading** — optional one-time download then auto-delete (very on-brand)
- **Custom expiry** — let the sender pick 1 day / 7 / 30 (contributor: longer)
- **Drag-to-decrypt** — drop an encrypted file back in to unlock locally (no link needed)
- **QR for the secure link** (easy phone handoff)
- Real checkout (shared family supporter system)

## ✋ Not doing

Holding plaintext server-side, accounts, "recover my lost key" (there's no backdoor —
that's the promise).

---

_Part of the drag-into-mascot family — see `apps/_ideas/`._
