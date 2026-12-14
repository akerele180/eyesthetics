/**
 * The signed-in shopper's bag on the server, so it follows them across
 * devices. Only the item choices matter; display prices are refreshed from the
 * catalogue when read, and checkout re-prices everything anyway. Server only.
 */

import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { customerBags } from "@/db/schema";
import { rebuildCartItems } from "@/lib/account/cart-items";
import { parseCart } from "@/lib/commerce/pricing";
import type { CartItem } from "@/lib/commerce/types";

export async function getBag(customerId: string): Promise<CartItem[]> {
  const row = await db.query.customerBags.findFirst({ where: eq(customerBags.customerId, customerId) });
  if (!row?.items.length) return [];
  return (await rebuildCartItems(row.items)).items;
}

/** Stores the bag after checking each line (the same check checkout uses) and rebuilding it from the catalogue. */
export async function putBag(customerId: string, items: unknown): Promise<CartItem[]> {
  const parsed = Array.isArray(items) && items.length === 0 ? [] : (await rebuildCartItems(parseCart(items))).items;
  await db
    .insert(customerBags)
    .values({ customerId, items: parsed, updatedAt: new Date() })
    .onConflictDoUpdate({ target: customerBags.customerId, set: { items: parsed, updatedAt: new Date() } });
  return parsed;
}
