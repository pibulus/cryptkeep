// ===================================================================
// ENCRYPTION SERVICE — Client-Side Zero-Trust Web Crypto Engine
// ===================================================================
//
// Key features:
// - AES-GCM-256 for symmetric file encryption.
// - PBKDF2-HMAC-SHA256 for key derivation (100,000 iterations).
// - Unique 16-byte Salt + 12-byte IV per file.
// - Memorable 4, 6, or 8-word passphrases generated offline.
// - Keys remain in-browser (stored only in the URL hash, never sent to the server).

const ADJECTIVES = [
  "neon",
  "funky",
  "silent",
  "sneaky",
  "cosmic",
  "retro",
  "atomic",
  "chunky",
  "dapper",
  "spry",
  "loopy",
  "vibrant",
  "fuzzy",
  "gloomy",
  "slick",
  "brave",
  "wild",
  "gentle",
  "frosty",
  "golden",
  "jolly",
  "nimble",
  "clever",
  "candid",
];

const NOUNS = [
  "ghost",
  "panda",
  "vault",
  "castle",
  "shield",
  "rocket",
  "pirate",
  "badger",
  "wizard",
  "cypher",
  "matrix",
  "arcade",
  "planet",
  "laser",
  "beacon",
  "anchor",
  "compass",
  "bridge",
  "goblin",
  "cypher",
  "tome",
  "mirror",
  "fossil",
  "comet",
];

const VERBS = [
  "locks",
  "hides",
  "saves",
  "guards",
  "keeps",
  "holds",
  "seals",
  "cloaks",
  "masks",
  "shields",
  "defends",
  "wraps",
  "binds",
  "blocks",
  "saves",
  "bolts",
];

const SECRETS = [
  "keys",
  "files",
  "secrets",
  "vaults",
  "data",
  "tokens",
  "codes",
  "notes",
  "memory",
  "pixels",
  "sound",
  "glyphs",
  "bytes",
  "bits",
  "logs",
  "scripts",
];

function getRandomElement(arr) {
  const cryptoArray = new Uint32Array(1);
  if (typeof window !== "undefined" && window.crypto) {
    window.crypto.getRandomValues(cryptoArray);
  } else {
    cryptoArray[0] = Math.floor(Math.random() * 1000000);
  }
  const index = cryptoArray[0] % arr.length;
  return arr[index];
}

/** Generates a fun, readable, and random passphrase with adjustable word length. */
export function generatePassphrase(wordCount = 4) {
  if (wordCount === 6) {
    return `${getRandomElement(ADJECTIVES)}-${getRandomElement(NOUNS)}-${getRandomElement(VERBS)}-${getRandomElement(NOUNS)}-${getRandomElement(VERBS)}-${getRandomElement(SECRETS)}`;
  }
  if (wordCount === 8) {
    return `${getRandomElement(ADJECTIVES)}-${getRandomElement(NOUNS)}-${getRandomElement(VERBS)}-${getRandomElement(SECRETS)}-${getRandomElement(ADJECTIVES)}-${getRandomElement(NOUNS)}-${getRandomElement(VERBS)}-${getRandomElement(SECRETS)}`;
  }
  // default: 4 words
  return `${getRandomElement(ADJECTIVES)}-${getRandomElement(NOUNS)}-${getRandomElement(VERBS)}-${getRandomElement(SECRETS)}`;
}

/** Derive a CryptoKey from a passphrase and a salt using PBKDF2. */
async function deriveKey(passphrase, salt) {
  const enc = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts a File client-side.
 * Returns: { encryptedBlob, passphrase }
 */
export async function encryptFile(
  file,
  wordCount = 4,
  customPassphrase = null,
) {
  const passphrase = customPassphrase || generatePassphrase(wordCount);

  // Generate random Salt (16 bytes) and IV (12 bytes)
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  // Derive AES key
  const key = await deriveKey(passphrase, salt);

  // Read file data
  const fileBytes = new Uint8Array(await file.arrayBuffer());

  // Package metadata: encrypt the original filename and mime-type
  const metadata = JSON.stringify({
    name: file.name,
    type: file.type || "application/octet-stream",
  });
  const enc = new TextEncoder();
  const metadataBytes = enc.encode(metadata);

  // Prep metadata length (4 bytes) + metadata + file bytes
  const metaLen = new Uint8Array(4);
  new DataView(metaLen.buffer).setUint32(0, metadataBytes.length);

  const payload = new Uint8Array(4 + metadataBytes.length + fileBytes.length);
  payload.set(metaLen, 0);
  payload.set(metadataBytes, 4);
  payload.set(fileBytes, 4 + metadataBytes.length);

  // Encrypt the full payload
  const ciphertext = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    payload,
  );

  // Output format: SALT (16b) + IV (12b) + CIPHERTEXT
  const combined = new Uint8Array(
    salt.length + iv.length + ciphertext.byteLength,
  );
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(ciphertext), salt.length + iv.length);

  const encryptedBlob = new Blob([combined], {
    type: "application/octet-stream",
  });

  return {
    encryptedBlob,
    passphrase,
  };
}

/**
 * Decrypts an encrypted ArrayBuffer using the passphrase.
 * Returns: { fileBlob, name, type }
 */
export async function decryptFile(arrayBuffer, passphrase) {
  const view = new DataView(arrayBuffer);
  if (arrayBuffer.byteLength < 28) {
    throw new Error("Invalid encrypted file: too short");
  }

  // Extract Salt (first 16 bytes) and IV (next 12 bytes)
  const salt = new Uint8Array(arrayBuffer, 0, 16);
  const iv = new Uint8Array(arrayBuffer, 16, 12);
  const ciphertext = arrayBuffer.slice(28);

  // Derive key from passphrase and salt
  const key = await deriveKey(passphrase, salt);

  // Decrypt payload
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    ciphertext,
  );

  // Extract metadata length, metadata, and file bytes
  const decView = new DataView(decryptedBuffer);
  const metaLen = decView.getUint32(0);

  const dec = new TextDecoder();
  const metadataBytes = new Uint8Array(decryptedBuffer, 4, metaLen);
  const metadata = JSON.parse(dec.decode(metadataBytes));

  const fileBytes = decryptedBuffer.slice(4 + metaLen);
  const fileBlob = new Blob([fileBytes], { type: metadata.type });

  return {
    fileBlob,
    name: metadata.name,
    type: metadata.type,
  };
}
