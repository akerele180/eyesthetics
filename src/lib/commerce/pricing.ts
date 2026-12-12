/**
 * Prices a bag from the database. Server only, never cached: checkout must see
 * current prices, what's on sale and stock. The browser's prices are ignored.
 */

import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { colourways, lensOptions, products } from "@/db/schema";
import type { LensOptionId } from "@/lib/catalogue/lenses";
import { isCategory } from "@/lib/catalogue/products";

import { MAX_QUANTITY, type CartItem, type CheckoutLine, type LensUsage } from "./types";

export class CartError extends Error {}

const USAGES: LensUsage[] = ["prescription", "non_prescription"];

/** Only the fields the server uses from a bag item; everything else is ignored. */
type CartRequest = Pick<CartItem, "category" | "productSlug" | "colourSlug" | "usage" | "lensOptionId" | "quantity">;

export function parseCart(raw: unknown): CartRequest[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new CartError("Your bag is empty.");
  if (raw.length > 20) throw new CartError("That's more lines than one order can take.");
  return raw.map((r) => {
    const i = r as Record<string, unknown>;
    const ok =
      typeof i.category === "string" &&
      isCategory(i.category) &&
      typeof i.productSlug === "string" &&
      typeof i.colourSlug === "string" &&
      USAGES.includes(i.usage as LensUsage) &&
      (i.lensOptionId === null || typeof i.lensOptionId === "string") &&
      Number.isInteger(i.quantity) &&
      (i.quantity as number) >= 1 &&
      (i.quantity as number) <= MAX_QUANTITY;
    if (!ok) throw new CartError("Something in your bag isn't valid. Please remove it and add it again.");
    return {
      category: i.category as CartRequest["category"],
      productSlug: i.productSlug as string,
      colourSlug: i.colourSlug as string,
      usage: i.usage as LensUsage,
      lensOptionId: (i.lensOptionId as LensOptionId | null) ?? null,
      quantity: i.quantity as number,
    };
  });
}

export async function priceCart(items: CartRequest[]): Promise<{ lines: CheckoutLine[]; subtotalKobo: number }> {
  const slugs = [...new Set(items.map((i) => i.productSlug))];
  const rows = await db
    .select({ product: products, colourway: colourways })
    .from(colourways)
    .innerJoin(products, eq(colourways.productId, products.id))
    .where(and(inArray(products.slug, slugs), eq(products.status, "active"), eq(colourways.active, true)));
  const lenses = await db.select().from(lensOptions).where(eq(lensOptions.active, true));

  // Stock needed per colourway across all lines (the same frame can appear twice with different lenses).
  const needed = new Map<string, number>();

  const lines = items.map((item): CheckoutLine => {
    const row = rows.find(
      (r) =>
        r.product.category === item.category &&
        r.product.slug === item.productSlug &&
        r.colourway.slug === item.colourSlug,
    );
    if (!row) throw new CartError("A frame in your bag is no longer available. Please remove it to continue.");
    const { product, colourway } = row;

    let lens: (typeof lenses)[number] | null = null;
    if (item.lensOptionId) {
      if (product.category === "sunglasses") throw new CartError("Sunglasses can't take lens upgrades.");
      lens = lenses.find((l) => l.id === item.lensOptionId) ?? null;
      if (!lens) throw new CartError("A lens option in your bag is no longer offered. Please update it.");
      if (lens.id === "computer" && item.usage !== "prescription") {
        throw new CartError("Computer lenses need a prescription.");
      }
    }

    needed.set(colourway.id, (needed.get(colourway.id) ?? 0) + item.quantity);
    const unitLensKobo = lens?.priceKobo ?? 0;
    return {
      productId: product.id,
      colourwayId: colourway.id,
      productName: product.name,
      colourName: colourway.name,
      sku: colourway.sku,
      category: product.category,
      productSlug: product.slug,
      colourSlug: colourway.slug,
      usage: item.usage,
      lensOptionId: (lens?.id as LensOptionId | undefined) ?? null,
      lensOptionName: lens?.name ?? null,
      unitFrameKobo: product.priceKobo,
      unitLensKobo,
      quantity: item.quantity,
      lineTotalKobo: (product.priceKobo + unitLensKobo) * item.quantity,
    };
  });

  for (const [colourwayId, qty] of needed) {
    const row = rows.find((r) => r.colourway.id === colourwayId)!;
    if (row.colourway.stock < qty) {
      throw new CartError(
        row.colourway.stock === 0
          ? `${row.product.name} in ${row.colourway.name.toLowerCase()} has just sold out.`
          : `Only ${row.colourway.stock} of ${row.product.name} in ${row.colourway.name.toLowerCase()} left. Please lower the quantity.`,
      );
    }
  }

  return { lines, subtotalKobo: lines.reduce((sum, l) => sum + l.lineTotalKobo, 0) };
}
