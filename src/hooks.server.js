import { checkPerimeter } from "$lib/server/perimeter.js";

// FALLBACK Content-Security-Policy for CryptKeep.
//
// The real page policy now lives in svelte.config.js under kit.csp, which is
// what allows script-src to drop 'unsafe-inline' (SvelteKit hashes its own
// hydration bootstrap). Read that file first — it is the primary.
//
// This exists because kit.csp covers PAGE RENDERS ONLY. Anything returned by
// a +server.js route gets no CSP from it, so without this fallback the JSON
// endpoints would go bare. The applySecurityHeaders guard below only sets a
// policy when the response doesn't already carry one, which gives a clean
// division with no two-sources conflict:
//
//   page render          -> kit.csp set it        -> skipped here
//   api/files success    -> route set its own     -> skipped here
//                           ("default-src 'none'; sandbox", the strictest,
//                            and the one most worth not clobbering)
//   any other +server.js -> nothing set it        -> this fills in
//
// Because nothing this fallback covers is an HTML page, it needs no inline
// script allowance either — 'unsafe-inline' is gone from here too.
//
// - connect-src is 'self' only: the client makes no external calls (checked,
//   no cross-origin fetch targets anywhere in src/).
// - blob: appears in img-src/media-src because +page.svelte builds object
//   URLs for local file previews and downloads.
// - No external fonts or CDNs are referenced anywhere, so nothing else needs
//   naming. Keep it that way; every origin added here is attack surface.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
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
  // Set only when nothing upstream already did. Two things rely on this:
  // kit.csp, which owns the page-render policy and would be overwritten by a
  // blanket set here; and the file routes, whose own "default-src 'none';
  // sandbox" is the strictest policy in the app and the one most worth not
  // clobbering. Everything else falls through to the CSP above.
  if (!response.headers.has("Content-Security-Policy")) {
    response.headers.set("Content-Security-Policy", CSP);
  }
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains",
  );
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
  const blocked = checkPerimeter(event, applySecurityHeaders);
  if (blocked) return blocked;

  const response = await resolve(event);

  applySecurityHeaders(response);

  const pathname = event.url.pathname;
  if (pathname.startsWith("/api/") || pathname === "/version.json") {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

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
