/** Only same-site paths are allowed as "where to go after signing in" (no open redirects). */
export function safeNext(raw: string | string[] | undefined, fallback = "/account") {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || v.startsWith("/api/")) return fallback;
  return v;
}
