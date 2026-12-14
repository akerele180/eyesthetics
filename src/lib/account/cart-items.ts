/**
 * Turns bare bag choices (frame, colour, lenses, quantity) into full bag
 * lines with current names, prices and drawings from the catalogue. Used for
 * the synced bag and "Buy again". Lines that are no longer on sale are dropped
 * and counted, so the page can say so. Server only.
 */

import "server-only";

import { getLensOptions, getProducts } from "@/lib/catalogue/queries";
import { frameFor } from "@/lib/catalogue/products";
import { cartItemKey, MAX_QUANTITY, USAGE_LABEL, type CartItem } from "@/lib/commerce/types";

type Choice = Pick<CartItem, "category" | "productSlug" | "colourSlug" | "usage" | "lensOptionId" | "quantity">;

export async function rebuildCartItems(choices: Choice[]): Promise<{ items: CartItem[]; dropped: number }> {
  const [products, lenses] = await Promise.all([getProducts(), getLensOptions()]);
  const items: CartItem[] = [];
  let dropped = 0;
  for (const c of choices) {
    const product = products.find((p) => p.category === c.category && p.slug === c.productSlug);
    const colour = product?.colourways.find((w) => w.id === c.colourSlug);
    const lens = c.lensOptionId ? lenses.find((l) => l.id === c.lensOptionId) : null;
    const lensOk = c.lensOptionId === null || (lens && product?.category === "eyeglasses" && (lens.id !== "computer" || c.usage === "prescription"));
    if (!product || !colour || !lensOk) {
      dropped += 1;
      continue;
    }
    const base = { category: c.category, productSlug: c.productSlug, colourSlug: c.colourSlug, usage: c.usage, lensOptionId: c.lensOptionId };
    const key = cartItemKey(base);
    const existing = items.find((i) => i.key === key);
    if (existing) {
      existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + c.quantity);
      continue;
    }
    items.push({
      ...base,
      key,
      quantity: Math.min(MAX_QUANTITY, c.quantity),
      display: {
        name: product.name,
        colourName: colour.name,
        lensLabel: [USAGE_LABEL[c.usage], lens?.name].filter(Boolean).join(" · "),
        unitPriceKobo: product.priceKobo + (lens?.priceKobo ?? 0),
        frame: frameFor(product, colour),
      },
    });
  }
  return { items, dropped };
}
