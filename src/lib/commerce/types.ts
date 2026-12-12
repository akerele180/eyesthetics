/**
 * Commerce types shared by the browser (bag) and the server (checkout).
 * No imports from the database or Next.js: safe anywhere.
 */

import type { LensOptionId } from "../catalogue/lenses";
import type { Category } from "../catalogue/products";
import type { FrameSpec } from "../tryon/frames/catalogue";

export type LensUsage = "prescription" | "non_prescription";

export const MAX_QUANTITY = 5;

/**
 * What the customer picked, as stored in their browser. The server never trusts
 * the `display` part: it re-prices every line from the database at checkout.
 */
export type CartItem = {
  /** Stable key for this combination (same frame + colour + lenses = same line). */
  key: string;
  category: Category;
  productSlug: string;
  colourSlug: string;
  usage: LensUsage;
  lensOptionId: LensOptionId | null;
  quantity: number;
  /** For showing the bag without a server round trip. Not used for pricing. */
  display: {
    name: string;
    colourName: string;
    lensLabel: string;
    unitPriceKobo: number;
    frame: FrameSpec;
  };
};

export const cartItemKey = (i: Pick<CartItem, "category" | "productSlug" | "colourSlug" | "usage" | "lensOptionId">) =>
  [i.category, i.productSlug, i.colourSlug, i.usage, i.lensOptionId ?? "standard"].join(":");

/** A bag line priced on the server, stored on the checkout. */
export type CheckoutLine = {
  productId: string;
  colourwayId: string;
  productName: string;
  colourName: string;
  sku: string;
  category: Category;
  productSlug: string;
  colourSlug: string;
  usage: LensUsage;
  lensOptionId: LensOptionId | null;
  lensOptionName: string | null;
  unitFrameKobo: number;
  unitLensKobo: number;
  quantity: number;
  lineTotalKobo: number;
};

export type DeliveryAddress = {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
};

export const USAGE_LABEL: Record<LensUsage, string> = {
  prescription: "Prescription lenses",
  non_prescription: "Non-prescription lenses",
};
