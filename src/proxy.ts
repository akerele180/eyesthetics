/**
 * 1. Admin pages: no session cookie, straight to sign-in (a real redirect before
 *    anything renders). Only a quick cookie check; every admin page and action
 *    still verifies the session itself.
 * 2. Shopper account pages: same quick cookie check (the shopper cookie, not
 *    admin's), sending guests to sign-in and back afterwards.
 * 3. Real 404s for product URLs that don't exist (e.g. /eyeglasses/nope).
 *
 * Why: with Cache Components, a product page that wasn't prerendered streams
 * its shell first, so notFound() inside the page can only add a noindex tag to
 * a 200 response ("soft 404"). Checking here, before rendering starts, lets us
 * send a true 404, which is cleaner for search engines and analytics.
 *
 * Kept small and self-contained (Proxy may run apart from the app):
 * - one indexed lookup per product, remembered for a minute;
 * - if the database is unreachable, let the request through so the cached
 *   page still serves (a shop that stays up beats a perfect status code).
 */

import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import postgres from "postgres";

export const config = {
  matcher: ["/eyeglasses/:slug", "/sunglasses/:slug", "/admin/:path*", "/account/:path*"],
};

const TTL_MS = 60_000;
const MAX_ENTRIES = 2_000;
const known = new Map<string, { exists: boolean; expires: number }>();
/** After a failed check, skip checks for a while so an outage doesn't add a connect timeout to every page. */
const BACKOFF_MS = 30_000;
let skipChecksUntil = 0;

let sql: ReturnType<typeof postgres> | null = null;
const client = () =>
  (sql ??= postgres(process.env.DATABASE_URL!, { max: 2, idle_timeout: 30, connect_timeout: 3 }));

async function productExists(category: string, slug: string): Promise<boolean> {
  const key = `${category}/${slug}`;
  const hit = known.get(key);
  if (hit && hit.expires > Date.now()) return hit.exists;

  const rows = await client()`
    select 1 from products p
    where p.category = ${category} and p.slug = ${slug} and p.status = 'active'
      and exists (select 1 from colourways c where c.product_id = p.id and c.active)
    limit 1`;
  const exists = rows.length > 0;

  if (known.size >= MAX_ENTRIES) known.clear();
  known.set(key, { exists, expires: Date.now() + TTL_MS });
  return exists;
}

const ADMIN_PUBLIC = new Set(["/admin/sign-in", "/admin/setup"]);
const ACCOUNT_PUBLIC = new Set(["/account/sign-in"]);
/** Must match CUSTOMER_COOKIE_PREFIX in src/lib/customer-auth.ts (not imported: Proxy stays self-contained). */
const SHOP_COOKIE_PREFIX = "eyes-shop";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (ADMIN_PUBLIC.has(pathname) || getSessionCookie(request)) return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/sign-in", request.url));
  }

  if (pathname === "/account" || pathname.startsWith("/account/")) {
    if (ACCOUNT_PUBLIC.has(pathname) || getSessionCookie(request, { cookiePrefix: SHOP_COOKIE_PREFIX })) return NextResponse.next();
    const signIn = new URL("/account/sign-in", request.url);
    signIn.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(signIn);
  }

  const [category, slug] = pathname.split("/").filter(Boolean);
  if (!process.env.DATABASE_URL || Date.now() < skipChecksUntil) return NextResponse.next();
  let decoded: string;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    return notFound(request); // malformed %-encoding can't be a product
  }
  try {
    if (await productExists(category, decoded)) return NextResponse.next();
  } catch (error) {
    skipChecksUntil = Date.now() + BACKOFF_MS;
    console.error("[proxy] product check failed; skipping checks for 30 s", error);
    return NextResponse.next();
  }
  return notFound(request);
}

/** Show the app's not-found page with a real 404 status. */
const notFound = (request: NextRequest) =>
  NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
