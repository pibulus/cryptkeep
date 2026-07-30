// Content-Security-Policy for CryptKeep.
//
// Added 2026-07-31. CryptKeep was serving no document-level CSP at all in
// production — verified against the live cryptkeep.app, which returned HSTS
// and nosniff but no Content-Security-Policy header. That matters more here
// than in the rest of the fleet: this app takes uploaded files, so a CSP is
// the main thing standing between a stored-content bug and script execution
// on the origin.
//
// The download route in src/routes/api/files/+server.js already sets its own
// far stricter "default-src 'none'; sandbox" per-response, and that is left
// exactly as it is — this policy governs the app's own pages, not the bytes
// it hands back.
//
// - script-src keeps 'unsafe-inline' because SvelteKit injects an inline
//   hydration bootstrap; tighten to nonces only if we move to kit.csp.
// - connect-src is 'self' only: the client makes no external calls (checked,
//   no cross-origin fetch targets anywhere in src/).
// - blob: appears in img-src/media-src because +page.svelte builds object
//   URLs for local file previews and downloads.
// - No external fonts or CDNs are referenced anywhere, so nothing else needs
//   naming. Keep it that way; every origin added here is attack surface.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");

/**
 * Apply baseline security headers to a response. Shared so that both the normal
 * resolve() chain and out-of-chain error responses get the same protection.
 * @param {Response} response
 */
function applySecurityHeaders(response) {
  // The file routes set their own hardened CSP (default-src 'none'; sandbox).
  // Never clobber it — a blanket overwrite here would quietly relax the one
  // response class that most needs locking down.
  if (!response.headers.has("Content-Security-Policy")) {
    response.headers.set("Content-Security-Policy", CSP);
  }
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set(
    "Permissions-Policy",
    "microphone=(), camera=(), geolocation=(), payment=()",
  );
}

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
  const response = await resolve(event);

  applySecurityHeaders(response);

  return response;
}

/** @type {import('@sveltejs/kit').HandleServerError} */
export function handleError({ error, event }) {
  const details =
    error instanceof Error
      ? `${error.name}: ${error.message}\n${error.stack ?? ""}`
      : String(error);

  process.stderr.write(
    `Server-side error on ${event.url.pathname}\n${details}\n`,
  );

  return {
    message: "Internal Server Error",
  };
}
