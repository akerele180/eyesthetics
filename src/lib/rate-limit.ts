/**
 * Tiny fixed-window rate limiter, in memory. Enough for one server; if the
 * shop ever runs on several, move this to Postgres or Redis. Server only.
 */

import "server-only";

const hits = new Map<string, { count: number; resetAt: number }>();

/** Returns true if the action is allowed for this key right now. */
export function allow(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}
