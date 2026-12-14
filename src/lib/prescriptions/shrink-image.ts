/**
 * Makes a large prescription photo smaller in the browser before upload, so it
 * goes up in seconds on mobile data instead of a minute. Browser only.
 *
 * - Only JPEG, PNG and WebP photos over 1.5 MB. PDFs and HEIC go as they are
 *   (most browsers can't redraw HEIC).
 * - Longest side 2,400 px, JPEG quality 0.9: far more than the numbers on a
 *   prescription need to stay sharp.
 * - Redrawing drops the photo's hidden data (EXIF), including GPS location.
 *   Rotation from the camera is applied first, so the result is upright.
 * - If anything fails, or the result isn't smaller, the original is sent.
 */

const SHRINK_OVER_BYTES = 1.5 * 1024 * 1024;
const MAX_EDGE = 2400;
const QUALITY = 0.9;
const RESIZABLE = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function shrinkPhoto(file: File): Promise<File> {
  if (!RESIZABLE.has(file.type) || file.size <= SHRINK_OVER_BYTES || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // PNG transparency becomes white, not black
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", QUALITY));
    canvas.width = canvas.height = 0; // free the pixels
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[a-z0-9]+$/i, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
