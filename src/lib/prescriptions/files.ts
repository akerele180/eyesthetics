/** Accepted prescription file types, checked by their first bytes, not the name. Safe anywhere. */

export const MAX_PRESCRIPTION_BYTES = 10 * 1024 * 1024;

export const ACCEPT_ATTR = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

export function sniffType(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "image/png";
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return "application/pdf";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|mif1|msf1)$/.test(ascii(8, 12))) return "image/heic";
  return null;
}

/** Browsers can't show HEIC (iPhone photos) inline; admins download those. */
export const canPreviewInline = (mime: string) => mime !== "image/heic";
