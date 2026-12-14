/**
 * Turns a paid checkout into an order. Called ONLY from the Paystack webhook,
 * after its signature has been checked. Server only.
 *
 * Safety rules:
 * - Re-verify with Paystack's API; trust nothing in the webhook body but the reference.
 * - The amount and currency must match the checkout exactly.
 * - Idempotent: the checkout row is locked (SELECT ... FOR UPDATE) and an order
 *   can exist only once per checkout (unique constraint), so a repeated or
 *   concurrent webhook can't create a second order or take stock twice.
 * - Never lose a payment: if stock ran out between checkout and payment, the
 *   order is still created, flagged needs_attention for a person to resolve.
 */

import "server-only";

import { and, eq, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import { checkouts, colourways, orderItems, orders } from "@/db/schema";
import { verifyTransaction, type VerifiedTransaction } from "@/lib/paystack";

export type FulfilOutcome =
  | { outcome: "order_created"; orderId: string; orderNumber: number }
  | { outcome: "duplicate"; orderId: string }
  | { outcome: "unknown_reference" }
  | { outcome: "not_successful"; status: string }
  | { outcome: "amount_mismatch"; expected: number; got: number; currency: string };

export async function fulfilCharge(
  reference: string,
  verify: (ref: string) => Promise<VerifiedTransaction> = verifyTransaction,
): Promise<FulfilOutcome> {
  // Cheap check before calling Paystack: is this one of ours, and already done?
  const existing = await db.query.orders.findFirst({ where: eq(orders.reference, reference), columns: { id: true } });
  if (existing) return { outcome: "duplicate", orderId: existing.id };
  const known = await db.query.checkouts.findFirst({ where: eq(checkouts.reference, reference), columns: { id: true } });
  if (!known) return { outcome: "unknown_reference" };

  const tx = await verify(reference);
  if (tx.status !== "success" || tx.reference !== reference) {
    return { outcome: "not_successful", status: tx.status };
  }

  return db.transaction(async (trx) => {
    // Lock the checkout so concurrent deliveries of the same webhook queue up here.
    const [checkout] = await trx
      .select()
      .from(checkouts)
      .where(eq(checkouts.reference, reference))
      .for("update");
    if (!checkout) return { outcome: "unknown_reference" } as const;

    const already = await trx.query.orders.findFirst({
      where: eq(orders.checkoutId, checkout.id),
      columns: { id: true },
    });
    if (already) return { outcome: "duplicate", orderId: already.id } as const;

    if (tx.amount !== checkout.totalKobo || tx.currency !== "NGN") {
      await trx.update(checkouts).set({ status: "failed" }).where(eq(checkouts.id, checkout.id));
      return { outcome: "amount_mismatch", expected: checkout.totalKobo, got: tx.amount, currency: tx.currency } as const;
    }

    // Take stock only where there's enough; note any line we couldn't cover.
    const shortages: string[] = [];
    for (const line of checkout.lines) {
      const taken = await trx
        .update(colourways)
        .set({ stock: sql`${colourways.stock} - ${line.quantity}` })
        .where(and(eq(colourways.id, line.colourwayId), gte(colourways.stock, line.quantity)))
        .returning({ id: colourways.id });
      if (taken.length === 0) shortages.push(`${line.quantity} × ${line.productName} (${line.colourName})`);
    }

    const prescriptionRequired = checkout.lines.some((l) => l.usage === "prescription");
    const status = shortages.length
      ? "needs_attention"
      : prescriptionRequired
        ? "awaiting_prescription"
        : "processing";

    const [order] = await trx
      .insert(orders)
      .values({
        checkoutId: checkout.id,
        reference,
        status,
        attentionNote: shortages.length ? `Paid but out of stock: ${shortages.join("; ")}` : null,
        customerId: checkout.customerId,
        email: checkout.email,
        phone: checkout.phone,
        address: checkout.address,
        deliveryZoneId: checkout.deliveryZoneId,
        subtotalKobo: checkout.subtotalKobo,
        deliveryKobo: checkout.deliveryKobo,
        totalKobo: checkout.totalKobo,
        prescriptionRequired,
        paystackTransactionId: String(tx.id),
        paymentChannel: tx.channel,
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
      })
      .returning({ id: orders.id, number: orders.number });

    await trx.insert(orderItems).values(
      checkout.lines.map((l) => ({
        orderId: order.id,
        colourwayId: l.colourwayId,
        productName: l.productName,
        colourName: l.colourName,
        sku: l.sku,
        lensUsage: l.usage,
        lensOptionId: l.lensOptionId,
        lensOptionName: l.lensOptionName,
        unitFrameKobo: l.unitFrameKobo,
        unitLensKobo: l.unitLensKobo,
        quantity: l.quantity,
        lineTotalKobo: l.lineTotalKobo,
      })),
    );

    await trx.update(checkouts).set({ status: "paid" }).where(eq(checkouts.id, checkout.id));
    return { outcome: "order_created", orderId: order.id, orderNumber: order.number } as const;
  });
}
