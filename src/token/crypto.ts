import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

/**
 * Derive a 128-bit AES key from the API key using HMAC-SHA256.
 * Takes the first 32 hex characters (16 bytes) of the HMAC digest.
 */
export const deriveKey = (apiKey: string): string =>
  createHmac("sha256", apiKey).digest("hex").slice(0, 32);

/**
 * Strip PKCS7 padding from raw decrypted bytes.
 * Uses constant-time comparison to prevent timing side-channel attacks.
 */
const stripPkcs7 = (raw: Buffer): Buffer => {
  const padLen = raw.at(-1);
  if (padLen === undefined || padLen < 1 || padLen > 16) {
    throw new Error(`Invalid PKCS7 padding byte: ${padLen}`);
  }

  // Always check every padding byte (no early exit) to avoid timing side-channels
  let mismatches = 0;
  for (let i = raw.length - padLen; i < raw.length; i += 1) {
    if (raw[i] !== padLen) {
      mismatches += 1;
    }
  }

  if (mismatches > 0) {
    throw new Error("Invalid PKCS7 padding");
  }

  return raw.subarray(0, raw.length - padLen);
};

interface CipherParts {
  keyBuffer: Buffer;
  iv: Buffer;
  ciphertext: Buffer;
}

/** Parse the hex-encoded token into key buffer, IV, and ciphertext. */
const parseEncryptedToken = ({
  apiKey,
  encryptedToken,
}: {
  apiKey: string;
  encryptedToken: string;
}): CipherParts => {
  const keyBuffer = Buffer.from(deriveKey(apiKey), "hex");
  const blob = Buffer.from(encryptedToken, "hex");
  return { ciphertext: blob.subarray(16), iv: blob.subarray(0, 16), keyBuffer };
};

/** Decrypt with native autoPadding (works on Node 18/22 and most Bun versions). */
const decryptNative = ({ ciphertext, iv, keyBuffer }: CipherParts): string => {
  const decipher = createDecipheriv("aes-128-cbc", keyBuffer, iv);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
};

/**
 * Decrypt with manual PKCS7 strip (handles Node 24 OpenSSL 3.4/3.5 edge case).
 * If the runtime ignores setAutoPadding(false) and strips padding anyway
 * (some Bun versions), the result won't be block-aligned — return it as-is.
 */
const decryptManual = ({ ciphertext, iv, keyBuffer }: CipherParts): string => {
  const decipher = createDecipheriv("aes-128-cbc", keyBuffer, iv);
  decipher.setAutoPadding(false);
  const raw = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

  // If length isn't a multiple of 16, the runtime already stripped padding
  if (raw.length % 16 !== 0) {
    return raw.toString("utf8");
  }

  return stripPkcs7(raw).toString("utf8");
};

const V2_PREFIX = "v2.";
const V2_KEY_LABEL = "assembly-session-token-v2";
const GCM_NONCE_BYTES = 12;
const GCM_TAG_BYTES = 16;

const deriveV2Key = (apiKey: string): Buffer =>
  createHmac("sha256", apiKey).update(V2_KEY_LABEL).digest();

/**
 * Decrypt a `v2.` session token: unpadded base64url of
 * nonce (12 bytes) || ciphertext || GCM tag (16 bytes), AES-256-GCM with
 * `"v2."` as additional authenticated data.
 */
const decryptV2 = ({
  apiKey,
  encryptedToken,
}: {
  apiKey: string;
  encryptedToken: string;
}): string => {
  const body = encryptedToken.slice(V2_PREFIX.length);
  if (!/^[\w-]*$/.test(body)) throw new Error("Invalid v2 token encoding");

  const raw = Buffer.from(body, "base64url");
  if (raw.length < GCM_NONCE_BYTES + GCM_TAG_BYTES) throw new Error("v2 token too short");

  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveV2Key(apiKey),
    raw.subarray(0, GCM_NONCE_BYTES),
  );
  decipher.setAAD(Buffer.from(V2_PREFIX));
  decipher.setAuthTag(raw.subarray(raw.length - GCM_TAG_BYTES));
  return Buffer.concat([
    decipher.update(raw.subarray(GCM_NONCE_BYTES, raw.length - GCM_TAG_BYTES)),
    decipher.final(),
  ]).toString("utf8");
};

/**
 * Decrypt a session token string using the API key.
 *
 * Tokens prefixed with `v2.` are AES-256-GCM (see `decryptV2`). Anything else
 * is the legacy AES-128-CBC format below.
 *
 * The encrypted token is a hex-encoded binary blob where:
 * - First 16 bytes = IV (initialization vector)
 * - Remaining bytes = ciphertext
 *
 * Strategy: try native autoPadding first (works on most runtimes), then
 * fall back to manual PKCS7 strip with autoPadding disabled. This handles:
 * - Node 24 (OpenSSL 3.4/3.5) where autoPadding fails on block-aligned payloads
 * - Bun versions where setAutoPadding(false) may be silently ignored
 *
 * @throws {Error} If decryption fails on both paths
 */
export const decryptTokenString = ({
  apiKey,
  encryptedToken,
}: {
  apiKey: string;
  encryptedToken: string;
}): string => {
  if (encryptedToken.startsWith(V2_PREFIX)) return decryptV2({ apiKey, encryptedToken });

  const parts = parseEncryptedToken({ apiKey, encryptedToken });

  try {
    return decryptNative(parts);
  } catch (nativeError: unknown) {
    try {
      return decryptManual(parts);
    } catch {
      // Both paths failed — throw the native error as it's more informative
      throw nativeError;
    }
  }
};

/**
 * Encrypt a plaintext string into a hex-encoded AES-128-CBC token.
 *
 * Produces a hex blob where the first 16 bytes are a random IV followed
 * by the PKCS7-padded ciphertext — the exact format that `decryptTokenString`
 * expects.
 *
 * @param {object} options - Encryption options.
 * @param {string} options.apiKey - The workspace/app API key used to derive the encryption key.
 * @param {string} options.plaintext - The plaintext string to encrypt (typically JSON).
 * @returns {string} The hex-encoded encrypted token.
 */
export const encryptTokenString = ({
  apiKey,
  plaintext,
}: {
  apiKey: string;
  plaintext: string;
}): string => {
  const keyBuffer = Buffer.from(deriveKey(apiKey), "hex");
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-128-cbc", keyBuffer, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, encrypted]).toString("hex");
};
