/**
 * Guest orders join an account once its email is proven: a sign-in code was
 * sent to it, or Google confirmed it. Runs on every sign-in, so an order placed
 * as a guest yesterday appears in the account today. Server only.
 */

import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { customers, orders } from "@/db/schema";

export async function linkGuestOrders(customerId: string) {
  const customer = await db.query.customers.findFirst({ where: eq(customers.id, customerId) });
  if (!customer?.emailVerified) return 0;
  const linked = await db
    .update(orders)
    .set({ customerId })
    .where(and(isNull(orders.customerId), eq(orders.email, sql`lower(${customer.email})`)))
    .returning({ id: orders.id });
  return linked.length;
}
