/**
 * Paystack webhook: the only place orders are created.
 *
 * 1. Check the signature over the raw body; reject with 401 if it's wrong.
 * 2. Log every signed event in payment_events (audit trail).
 * 3. For charge.success, fulfilCharge() re-verifies with Paystack's API and
 *    creates the order in one transaction (idempotent).
 * 4. Reply 200 once handled, so Paystack stops retrying. Reply 500 on our own
 *    failures (e.g. database down), so Paystack tries again later.
 */

import { eq } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/db";
import { paymentEvents } from "@/db/schema";
import { fulfilCharge } from "@/lib/commerce/fulfil";
import { sendOrderConfirmation } from "@/lib/commerce/order-email";
import { isValidSignature, paystackConfigured } from "@/lib/paystack";

type PaystackEvent = { event?: string; data?: { reference?: string } };

export async function POST(request: Request) {
  if (!paystackConfigured()) return new Response("Payments not configured", { status: 503 });

  const raw = await request.text();
  if (!isValidSignature(raw, request.headers.get("x-paystack-signature"))) {
    // Unsigned or forged: don't store the body (it could be anything).
    return new Response("Invalid signature", { status: 401 });
  }

  let body: PaystackEvent;
  try {
    body = JSON.parse(raw) as PaystackEvent;
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const event = body.event ?? "unknown";
  const reference = typeof body.data?.reference === "string" ? body.data.reference : null;

  const [logged] = await db
    .insert(paymentEvents)
    .values({ event, reference, signatureValid: true, payload: body })
    .returning({ id: paymentEvents.id });
  const record = (outcome: string, error?: string) =>
    db.update(paymentEvents).set({ outcome, error }).where(eq(paymentEvents.id, logged.id));

  if (event !== "charge.success" || !reference) {
    await record("ignored");
    return new Response("OK");
  }

  try {
    const result = await fulfilCharge(reference);
    await record(result.outcome, result.outcome === "amount_mismatch" ? JSON.stringify(result) : undefined);
    if (result.outcome === "amount_mismatch") {
      console.error("[paystack] amount mismatch, needs a person", { reference, ...result });
    }
    if (result.outcome === "order_created") {
      // After the response: a slow or failing email never delays or fails the webhook.
      after(() =>
        sendOrderConfirmation(result.orderId).catch((e) => console.error("[email] confirmation failed", e)),
      );
    }
    return new Response("OK");
  } catch (error) {
    await record("error", error instanceof Error ? error.message : String(error)).catch(() => {});
    console.error("[paystack] webhook processing failed; Paystack will retry", error);
    return new Response("Processing failed", { status: 500 });
  }
}
