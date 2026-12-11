/**
 * Lightweight checks that run before any try-on code loads.
 * Keep this file free of three.js and MediaPipe imports.
 */

// In-app browsers often block or break getUserMedia, so they fall back to photo upload.
const IN_APP_BROWSER =
  /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|TikTok|musical_ly|BytedanceWebview|Line\/|Twitter|LinkedInApp/i;

export function isInAppBrowser(userAgent: string) {
  return IN_APP_BROWSER.test(userAgent);
}

export type CameraSupport = "ok" | "in-app" | "insecure" | "unsupported";

export function getCameraSupport(): CameraSupport {
  if (typeof window === "undefined") return "ok";
  if (isInAppBrowser(navigator.userAgent)) return "in-app";
  // Camera access needs HTTPS (localhost is exempt).
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "unsupported";
  return "ok";
}

export type CameraErrorKind = "denied" | "no-camera" | "in-use" | "load-failed" | "unknown";

export function classifyCameraError(error: unknown): CameraErrorKind {
  if (error instanceof Error && error.name === "TryOnLoadError") return "load-failed";
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "no-camera";
    case "NotReadableError":
    case "AbortError":
      return "in-use";
    case "ChunkLoadError":
      return "load-failed";
    default:
      return "unknown";
  }
}
