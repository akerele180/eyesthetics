/**
 * Transactional email through Resend's HTTP API (no SDK dependency).
 * Switched off until RESEND_API_KEY and EMAIL_FROM are set: sending then
 * returns false and the caller carries on. Server only.
 */

import "server-only";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Only for pointing tests at a local mock. Never set it in production. */
const API_BASE = process.env.RESEND_API_BASE ?? "https://api.resend.com";

export async function sendEmail(input: { to: string; subject: string; html: string; text: string }) {
  if (!emailConfigured()) return false;
  const res = await fetch(`${API_BASE}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, subject: input.subject, html: input.html, text: input.text, to: [input.to] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend failed (${res.status}): ${await res.text().catch(() => "")}`);
  return true;
}

/** Escape text for HTML email bodies. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
