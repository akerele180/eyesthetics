/**
 * Prescription file encryption: AES-256-GCM (authenticated: any tampering is
 * detected on decrypt). Server only.
 *
 * Keys come from env as PRESCRIPTION_KEY_<ID> (32 bytes, base64); new files use
 * PRESCRIPTION_KEY_CURRENT. Each file records its key id, so keys can be
 * rotated: add PRESCRIPTION_KEY_V2, point CURRENT at v2, keep V1 to read old files.
 *
 * Stored format: [12-byte IV][16-byte auth tag][ciphertext].
 */

import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function key(id: string) {
  const raw = process.env[`PRESCRIPTION_KEY_${id.toUpperCase()}`];
  if (!raw) throw new Error(`Prescription key "${id}" is not configured.`);
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error(`Prescription key "${id}" must be 32 bytes (base64).`);
  return buf;
}

export const currentKeyId = () => {
  const id = process.env.PRESCRIPTION_KEY_CURRENT;
  if (!id) throw new Error("PRESCRIPTION_KEY_CURRENT is not set.");
  return id;
};

export function encrypt(plain: Buffer, keyId = currentKeyId()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(keyId), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return { keyId, data: Buffer.concat([iv, cipher.getAuthTag(), body]) };
}

export function decrypt(data: Buffer, keyId: string) {
  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const decipher = createDecipheriv("aes-256-gcm", key(keyId), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
}
