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

## Pi deploy notes (2026-07-10 session)

**Before this runs on the Pi, one env var is load-bearing:**

- `BODY_SIZE_LIMIT=260M` in the service env (adapter-node defaults to
  512KB and kills every upload bigger than that BEFORE route code runs).
  Set via the fleet system: `CRYPTKEEP_EXTRA_ENV` in `~/.config/fleet/keys.env`
  → `keys-sync cryptkeep`. Pair with `CRYPTKEEP_MAX_BYTES` if changing the
  250MB default.

**Resource profile (verified in code, 2026-07-10):**

- Server RAM: flat — uploads are raw octet-stream piped straight to disk
  with a mid-stream byte-count guard (no multipart buffering; the legacy
  multipart branch remains for old clients but the shipped client never
  uses it).
- Disk: `data/uploads`, 250MB/file cap, 14-day TTL. Sweep is opportunistic
  (hourly, on request) and GET honours expiry independently, so idle
  leftovers are cosmetic. 5.5TB drive = years of headroom.
- Browser RAM is the real ceiling: encryption holds ~3x the file in memory
  (original + ciphertext + verify cache). Fine on desktop to 250MB;
  phones get uncomfortable past ~100MB. WebCrypto AES-GCM can't stream —
  chunked encryption is the v2 fix if bigger files ever matter.

**Multi-file: not supported (single file per link, by design for now).**
The honest v2 path is client-side zip (fflate) → one archive, one link,
one key — keeps the one-link-one-key mental model instead of spraying
links. Sequential per-file uploads would work but multiply key ceremony
fatigue.

**Done this session:** on-device QR (key never leaves the browser — was
leaking via qrbuddy render URL), key-file download (link+passphrase+
fingerprint as .txt), Save QR button, streaming uploads, warden eye
archetype, 90% icons, family-check registration.

## Contributor ($9/yr) — the knobs, when checkout gets wired

Same family standard as ZipList's contributor. What it should unlock —
all server-config tiers, no new architecture (precedent: ziplist's
room TTL tiers, 24h free / 1yr supporter):

- **Longer keeps** — 14 days free → 90 days contributor.
- **Bigger locks** — 250MB → 1GB (desktop browsers handle it; the
  ~3x-RAM encrypt ceiling is the real limit, phones stay happier small).
- **Choose-your-expiry** — the v2 features as contributor controls:
  burn-after-reading (1 view), 1 day, 14, 90. The free tier keeps the
  one honest default.

NOT gated: encryption strength, key files, QR, multi-file zip — the
trust core stays free or the promise rings hollow.

Note: the About FAQ deliberately doesn't mention contributor yet —
nothing gets promised in-product before checkout exists (voice law:
no fake authority).

## Payment port plan (emulate ZipList, connect holopass)

The family already solved payments — ZipList's implementation is the
donor (post-audit, hardened):

1. **Copy the plumbing** from ziplist: `src/routes/api/contributor/*`
   (checkout create + status poll), `src/routes/api/square/webhook`
   (signature-gated, idempotent, fail-open-to-processing after capture),
   `src/lib/server/contributor/licenseStore.js` + the atomic/locked
   storage adapters, and the ContributorModal redeem flow.
2. **Env via fleet only**: `CRYPTKEEP_EXTRA_ENV` in keys.env → Square
   access token, location id, webhook signature key, plus
   `CONTRIBUTOR_LICENSE_SECRET` (32+ chars — the 16-char placeholder
   trap is documented in ziplist's audit). Square dashboard needs a
   per-app payment link + webhook (Pablo-hands, not agent-hands).
3. **Tier enforcement is already cheap**: TTL_DAYS / MAX_BYTES are env
   knobs — make them license-aware per request (free: 14d/250MB,
   contributor: 90d/1GB + expiry choices incl. burn-after-reading).
4. **The holopass stamp**: contributor card seed = license-token hash
   (TalkType's passportAvatar precedent). Cryptkeep's stamp on the
   passport = the gravestone mascot with warden eyes. HoloCard's `badge`
   slot takes the stamp; empty slots are the marketing.

Sequencing: after the Pi redeploy + a few weeks of real usage. Payments
before product-proof is backwards.
