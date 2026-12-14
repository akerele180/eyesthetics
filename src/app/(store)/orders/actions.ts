"use server";

/**
 * "Find your order": order number + the email used at checkout leads to the
 * order page (status, and prescription upload when one is needed).
 * Same answer for every mismatch, and rate-limited per IP, so it can't be used
 * to discover which orders or emails exist.
 */

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { requestMeta } from "@/lib/admin/audit";
import { allow } from "@/lib/rate-limit";

export type FindOrderState = { error?: string };

const NOT_FOUND = "We couldn't find an order with those details. Check the order number and the email you used at checkout.";

export async function findOrder(_prev: FindOrderState, form: FormData): Promise<FindOrderState> {
  const { ipAddress } = await requestMeta();
  if (!allow(`find-order:${ipAddress ?? "unknown"}`, 10, 10 * 60_000)) {
    return { error: "Too many attempts. Please wait a few minutes and try again." };
  }

  const numberRaw = String(form.get("number") ?? "").trim().toUpperCase().replace(/^EYE-?/, "");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const number = Number(numberRaw);
  if (!/^\d{4,9}$/.test(numberRaw) || !email.includes("@")) return { error: NOT_FOUND };

  const order = await db.query.orders.findFirst({
    where: and(eq(orders.number, number), eq(orders.email, email)),
    columns: { reference: true },
  });
  if (!order) return { error: NOT_FOUND };

  redirect(`/checkout/complete?reference=${order.reference}`);
}
