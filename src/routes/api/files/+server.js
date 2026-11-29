import { dev } from "$app/environment";
import { error, json } from "@sveltejs/kit";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import { Readable } from "stream";
import { pipeline } from "stream/promises";

// ── storage config (Pi-friendly: own disk, sane limits) ──
const UPLOAD_DIR = path.resolve("./data/uploads");
const MAX_BYTES = Number(process.env.CRYPTKEEP_MAX_BYTES || 250 * 1024 * 1024); // 250 MB default
const TTL_DAYS = Number(process.env.CRYPTKEEP_TTL_DAYS || 14); // auto-expire ("gone forever")
const TTL_MS = TTL_DAYS * 24 * 60 * 60 * 1000;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── rate limiting (bounded in-memory Map — caps memory under IP floods) ──
const RATE_WINDOW_MS = 60_000; // 1 minute window
const RATE_MAX_UPLOADS = 10; // max uploads per IP per window
const RATE_MAX_DOWNLOADS = 30; // max downloads per IP per window
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map(); // scope:IP → { count, windowStart }

function normalizeOrigin(value) {
  return typeof value === "string" ? value.trim().replace(/\/+$/, "") : "";
}

function getAllowedOrigins(eventOrigin) {
  const configured = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => normalizeOrigin(origin))
    .filter(Boolean);
  if (configured.length > 0) return configured;
  if (dev) return [];

  const defaults = new Set(["https://cryptkeep.app"]);
  const normalizedEventOrigin = normalizeOrigin(eventOrigin);
  if (normalizedEventOrigin) defaults.add(normalizedEventOrigin);
  return [...defaults];
}

function isOriginAllowed(request, eventOrigin) {
  const allowedOrigins = getAllowedOrigins(eventOrigin);
  if (!allowedOrigins.length) return true;

  const origin = normalizeOrigin(request.headers.get("origin"));
  if (origin) {
    return allowedOrigins.includes(origin);
  }

  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  return fetchSite === "same-origin";
}

function getClientIp(event) {
  const headers = event.request.headers;
  const nfIp = headers.get("x-nf-client-connection-ip")?.trim();
  if (nfIp) return nfIp;

  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    // Prefer the rightmost proxy-written entry over spoofable leftmost entries.
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  if (typeof event.getClientAddress === "function") {
    try {
      const addr = event.getClientAddress();
      if (addr) return addr;
    } catch {
      // socket may already be closed
    }
  }

  return "127.0.0.1";
}

function evictRateBuckets(now) {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [key, entry] of rateBuckets.entries()) {
    if (now - entry.windowStart > RATE_WINDOW_MS) {
      rateBuckets.delete(key);
    }
  }
  while (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateBuckets.delete(oldestKey);
  }
}

function checkRateLimit(event, maxRequests, scope) {
  const key = `${scope}:${getClientIp(event)}`;
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.windowStart > RATE_WINDOW_MS) {
    evictRateBuckets(now);
    bucket = { count: 1, windowStart: now };
    rateBuckets.set(key, bucket);
    return true;
  }
  bucket.count++;
  return bucket.count <= maxRequests;
}

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const blobPath = (id) => path.join(UPLOAD_DIR, id);
const metaPath = (id) => path.join(UPLOAD_DIR, `${id}.json`);

// Best-effort sweep of expired files (runs opportunistically on each request).
let lastSweep = 0;
async function sweepExpired() {
  const now = Date.now();
  if (now - lastSweep < 60 * 60 * 1000) return; // at most hourly
  lastSweep = now;
  try {
    const entries = await fsp.readdir(UPLOAD_DIR);
    for (const name of entries) {
      if (!name.endsWith(".json")) continue;
      const id = name.slice(0, -5);
      try {
        const meta = JSON.parse(await fsp.readFile(metaPath(id), "utf8"));
        if (meta.expiresAt && meta.expiresAt < now) {
          await fsp.rm(blobPath(id), { force: true });
          await fsp.rm(metaPath(id), { force: true });
        }
      } catch {
        /* ignore malformed/partial */
      }
    }
  } catch {
    /* ignore */
  }
}

export async function POST(event) {
  const { request, url } = event;
  sweepExpired();

  if (!isOriginAllowed(request, url?.origin)) {
    return error(403, "Request origin is not allowed");
  }

  if (!checkRateLimit(event, RATE_MAX_UPLOADS, "upload")) {
    return error(429, "Too many uploads — slow down");
  }

  const contentType = request.headers.get("content-type") || "";

  // Reject oversized uploads early when the client declares a length.
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared && declared > MAX_BYTES + 1024 * 1024) {
    return error(
      413,
      `File too large (max ${Math.round(MAX_BYTES / 1024 / 1024)} MB)`,
    );
  }

  // Two upload shapes:
  // - application/octet-stream (current client): the raw encrypted blob,
  //   streamed straight to disk — the Pi never holds the file in RAM.
  // - multipart/form-data (legacy clients): parsed via formData(), which
  //   buffers in memory — kept for compatibility, bounded by MAX_BYTES.
  let sourceStream;
  let knownSize = null;

  if (contentType.includes("application/octet-stream")) {
    if (!request.body) return error(400, "No file uploaded");
    sourceStream = Readable.fromWeb(request.body);
  } else if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file.stream !== "function") {
      return error(400, "No file uploaded");
    }
    if (file.size > MAX_BYTES) {
      return error(
        413,
        `File too large (max ${Math.round(MAX_BYTES / 1024 / 1024)} MB)`,
      );
    }
    knownSize = file.size;
    sourceStream = Readable.fromWeb(file.stream());
  } else {
    return error(400, "Expected an encrypted blob upload");
  }

  const id = crypto.randomUUID();
  const dest = blobPath(id);

  try {
    // Stream to disk with a running byte count — a client that lies about
    // (or omits) content-length still can't exceed MAX_BYTES.
    let written = 0;
    const counter = new (await import("stream")).Transform({
      transform(chunk, _enc, cb) {
        written += chunk.length;
        if (written > MAX_BYTES) {
          cb(Object.assign(new Error("too_large"), { code: "CK_TOO_LARGE" }));
          return;
        }
        cb(null, chunk);
      },
    });
    await pipeline(sourceStream, counter, fs.createWriteStream(dest));

    const now = Date.now();
    await fsp.writeFile(
      metaPath(id),
      JSON.stringify({
        id,
        size: knownSize ?? written,
        createdAt: now,
        expiresAt: now + TTL_MS,
      }),
    );
    return json(
      { id, expiresAt: now + TTL_MS, ttlDays: TTL_DAYS },
      {
        headers: {
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'",
        },
      },
    );
  } catch (err) {
    await fsp.rm(dest, { force: true }).catch(() => {});
    if (err?.code === "CK_TOO_LARGE") {
      return error(
        413,
        `File too large (max ${Math.round(MAX_BYTES / 1024 / 1024)} MB)`,
      );
    }
    console.error("Upload error:", err);
    return error(500, "Failed to store encrypted file");
  }
}

export async function GET(event) {
  const { url } = event;
  sweepExpired();

  if (!checkRateLimit(event, RATE_MAX_DOWNLOADS, "download")) {
    return error(429, "Too many downloads — slow down");
  }

  const id = url.searchParams.get("id");
  if (!id || !UUID_RE.test(id)) return error(400, "Invalid file ID");

  const dest = blobPath(id);
  if (!fs.existsSync(dest)) return error(404, "File not found or expired");

  // Honour expiry on read too (in case the sweep hasn't run).
  try {
    const meta = JSON.parse(await fsp.readFile(metaPath(id), "utf8"));
    if (meta.expiresAt && meta.expiresAt < Date.now()) {
      await fsp.rm(dest, { force: true }).catch(() => {});
      await fsp.rm(metaPath(id), { force: true }).catch(() => {});
      return error(404, "File expired — gone forever");
    }
  } catch {
    /* no meta → serve anyway */
  }

  return new Response(Readable.toWeb(fs.createReadStream(dest)), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
