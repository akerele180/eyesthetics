/** Order confirmation email. Best effort: a failed email never affects the order. Server only. */

import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { emailConfigured, esc, sendEmail } from "@/lib/email";
import { formatNaira } from "@/lib/money";
import { absoluteUrl } from "@/lib/site";

import { USAGE_LABEL } from "./types";

export const orderNumberLabel = (n: number) => `EYE-${n}`;

export async function sendOrderConfirmation(orderId: string) {
  if (!emailConfigured()) return false;
  const order = await db.query.orders.findFirst({ where: eq(orders.id, orderId), with: { items: true } });
  if (!order || order.confirmationEmailSentAt) return false;

  const number = orderNumberLabel(order.number);
  const items = order.items.map((i) => ({
    title: `${i.productName}, ${i.colourName}`,
    detail: [USAGE_LABEL[i.lensUsage], i.lensOptionName].filter(Boolean).join(" · "),
    qty: i.quantity,
    total: formatNaira(i.lineTotalKobo),
  }));
  const next = order.prescriptionRequired
    ? "Next, we need your prescription: a recent one from your optometrist. Send a photo or PDF using the order link below. We start making your lenses once we've checked it."
    : "We're preparing your order now and will email you when it ships.";
  const statusUrl = absoluteUrl(`/checkout/complete?reference=${encodeURIComponent(order.reference)}`);

  const text = [
    `Thank you for your order ${number}.`,
    "",
    ...items.map((i) => `${i.qty} × ${i.title} (${i.detail}): ${i.total}`),
    `Delivery: ${formatNaira(order.deliveryKobo)}`,
    `Total paid: ${formatNaira(order.totalKobo)}`,
    "",
    next,
    "",
    `Order status: ${statusUrl}`,
  ].join("\n");

  const html = `<div style="font-family:system-ui,sans-serif;background:#f5f2eb;padding:24px;color:#231a16;max-width:560px">
<h1 style="font-size:22px">Thank you for your order ${esc(number)}</h1>
<table style="width:100%;border-collapse:collapse">${items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #ddd3c3">${i.qty} × ${esc(i.title)}<br><span style="color:#675c52;font-size:14px">${esc(i.detail)}</span></td><td style="padding:8px 0;border-bottom:1px solid #ddd3c3;text-align:right">${esc(i.total)}</td></tr>`,
    )
    .join("")}
<tr><td style="padding:8px 0">Delivery</td><td style="padding:8px 0;text-align:right">${esc(formatNaira(order.deliveryKobo))}</td></tr>
<tr><td style="padding:8px 0;font-weight:600">Total paid</td><td style="padding:8px 0;text-align:right;font-weight:600">${esc(formatNaira(order.totalKobo))}</td></tr></table>
<p>${esc(next)}</p>
<p><a href="${esc(statusUrl)}" style="color:#7a5c38">${order.prescriptionRequired ? "Send your prescription and see your order" : "View your order status"}</a></p>
</div>`;

  const sent = await sendEmail({ to: order.email, subject: `Your Eyesthetics order ${number}`, html, text });
  if (sent) {
    await db.update(orders).set({ confirmationEmailSentAt: new Date() }).where(eq(orders.id, order.id));
  }
  return sent;
}
