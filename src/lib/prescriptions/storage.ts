/**
 * Where encrypted prescription files live. Server only.
 * Local disk for now (PRESCRIPTION_STORAGE_DIR, default ./storage/prescriptions,
 * outside /public and git-ignored). Swappable for Cloudflare R2 later: only
 * already-encrypted bytes ever reach storage, so the provider never sees a
 * prescription.
 */

import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// turbopackIgnore: runtime data paths, not code, so the build mustn't trace them.
const root = resolve(/* turbopackIgnore: true */ process.env.PRESCRIPTION_STORAGE_DIR ?? "storage/prescriptions");

const pathFor = (key: string) => {
  if (!/^[a-f0-9]{32}\.bin$/.test(key)) throw new Error("Invalid storage key.");
  return join(/* turbopackIgnore: true */ root, key);
};

export async function putEncrypted(data: Buffer) {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const key = `${randomBytes(16).toString("hex")}.bin`;
  await writeFile(pathFor(key), data, { mode: 0o600, flag: "wx" });
  return key;
}

export const getEncrypted = (key: string) => readFile(pathFor(key));
