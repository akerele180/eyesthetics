"use server";

import { headers } from "next/headers";

import { requestMeta } from "@/lib/admin/audit";
import { confirm, isEmail, subscribe, unsubscribe, validToken } from "@/lib/newsletter";
import { allow } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";

export type NewsletterState = { ok?: boolean; error?: string };

/** The configured site URL in production; until a domain is set, the address in use (e.g. ngrok). */
async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE_URL;
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() === "https" ? "https" : "http";
  return `${proto}://${host}`;
}

export async function subscribeAction(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const { ipAddress } = await requestMeta();
  if (!allow(`newsletter:${ipAddress ?? "unknown"}`, 5, 10 * 60_000)) {
    return { error: "Too many tries. Please wait a few minutes." };
  }
  if (String(form.get("website") ?? "")) return { ok: true }; // honeypot: bots fill every field
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  const source = String(form.get("source") ?? "site").slice(0, 40);
  try {
    await subscribe(email, source, await origin());
  } catch (error) {
    console.error("[newsletter] sign-up failed", error);
    return { error: "That didn't go through. Please try again in a moment." };
  }
  return { ok: true };
}

export async function confirmAction(email: string, token: string): Promise<{ ok: boolean }> {
  if (!isEmail(email) || !validToken(email, "confirm", token)) return { ok: false };
  return { ok: await confirm(email) };
}

export async function unsubscribeAction(email: string, token: string): Promise<{ ok: boolean }> {
  if (!isEmail(email) || !validToken(email, "unsubscribe", token)) return { ok: false };
  await unsubscribe(email);
  return { ok: true };
}
