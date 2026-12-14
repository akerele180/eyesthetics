/**
 * Newsletter sign-ups with double opt-in. Server only.
 *
 * - Signing up stores a "pending" row and emails a confirm link; only people
 *   who confirm are "confirmed" (a mistyped or someone else's address never is).
 * - Confirm and unsubscribe links carry an HMAC of the email and the purpose,
 *   signed with NEWSLETTER_SECRET (or BETTER_AUTH_SECRET), so nothing secret is stored.
 * - The same reply for every sign-up, so the form can't reveal who's subscribed.
 */

import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { emailConfigured, esc, sendEmail } from "@/lib/email";

type Purpose = "confirm" | "unsubscribe";

/** Don't send another confirm email to the same address within this window. */
const RESEND_AFTER_MS = 5 * 60_000;

function secret() {
  const s = process.env.NEWSLETTER_SECRET ?? process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("Set NEWSLETTER_SECRET or BETTER_AUTH_SECRET to sign newsletter links.");
  return s;
}

export const linkToken = (email: string, purpose: Purpose) =>
  createHmac("sha256", secret()).update(`newsletter:${purpose}:${email}`).digest("base64url");

export function validToken(email: string, purpose: Purpose, token: string) {
  const want = Buffer.from(linkToken(email, purpose));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}

export const newsletterLink = (origin: string, email: string, purpose: Purpose) =>
  `${origin}/newsletter/${purpose}?${new URLSearchParams({ email, token: linkToken(email, purpose) })}`;

export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;

export async function subscribe(email: string, source: string, origin: string) {
  const now = new Date();
  const existing = await db.query.newsletterSubscribers.findFirst({ where: eq(newsletterSubscribers.email, email) });
  if (existing?.status === "confirmed") return; // already in; say nothing different
  if (existing?.status === "pending" && now.getTime() - existing.updatedAt.getTime() < RESEND_AFTER_MS) return;

  await db
    .insert(newsletterSubscribers)
    .values({ email, source, consentAt: now })
    .onConflictDoUpdate({
      target: newsletterSubscribers.email,
      set: { status: "pending", source, consentAt: now, unsubscribedAt: null, updatedAt: now },
    });

  const link = newsletterLink(origin, email, "confirm");
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== "production") console.info(`[dev] Newsletter confirm link for ${email}: ${link}`);
    else console.warn("[newsletter] Email isn't set up; sign-up saved as pending without a confirm email.");
    return;
  }
  await sendEmail({
    to: email,
    subject: "Confirm your Eyesthetics newsletter sign-up",
    text: `Tap to confirm you'd like the Eyesthetics newsletter: ${link}\n\nIf you didn't sign up, ignore this email and you won't hear from us.`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#2d1b4e;background:#faf5ff;padding:32px">
  <p style="font-size:20px;font-weight:800;margin:0 0 12px">One tap to confirm</p>
  <p style="font-size:16px;margin:0 0 24px">Confirm you'd like the Eyesthetics newsletter: new frames, plain-spoken lens explainers and the occasional offer.</p>
  <p style="margin:0 0 24px"><a href="${esc(link)}" style="background:#6f5584;color:#faf5ff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Confirm my sign-up</a></p>
  <p style="font-size:14px;color:#645775;margin:0">If you didn't sign up, ignore this email and you won't hear from us.</p>
</div>`,
  });
}

export async function confirm(email: string) {
  const rows = await db
    .update(newsletterSubscribers)
    .set({ status: "confirmed", confirmedAt: new Date(), unsubscribedAt: null })
    .where(eq(newsletterSubscribers.email, email))
    .returning({ id: newsletterSubscribers.id });
  return rows.length > 0;
}

export async function unsubscribe(email: string) {
  await db
    .update(newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribedAt: new Date() })
    .where(eq(newsletterSubscribers.email, email));
}
