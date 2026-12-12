/**
 * Paystack, server side only. Redirect flow: we initialise a transaction, send
 * the customer to Paystack's hosted page, and learn the result from a webhook
 * (re-checked with the verify API). No Paystack script runs on our pages.
 *
 * API shapes checked against Paystack's official OpenAPI spec
 * (github.com/PaystackOSS/openapi) and doc snippets (PaystackOSS/doc-code-snippets),
 * December 2026: amounts in the smallest unit (kobo), bearer secret key,
 * webhook signature = hex HMAC-SHA512 of the raw body in `x-paystack-signature`.
 */

import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/** Overridable so tests can point at a local mock. Never set in production. */
const API_BASE = process.env.PAYSTACK_API_BASE ?? "https://api.paystack.co";

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set (see .env.example).");
  return key;
}

export const paystackConfigured = () => Boolean(process.env.PAYSTACK_SECRET_KEY);

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status || !json.data) {
    throw new Error(`Paystack ${path} failed (${res.status}): ${json?.message ?? "no response body"}`);
  }
  return json.data;
}

export type InitializeResult = { authorization_url: string; access_code: string; reference: string };

export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  return call<InitializeResult>("/transaction/initialize", {
    method: "POST",
    body: {
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    },
  });
}

export type VerifiedTransaction = {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  channel: string | null;
};

export function verifyTransaction(reference: string) {
  return call<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** True if the webhook body was signed with our secret key. Constant-time compare. */
export function isValidSignature(rawBody: string, signature: string | null) {
  if (!signature || !/^[0-9a-f]{128}$/.test(signature)) return false;
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
