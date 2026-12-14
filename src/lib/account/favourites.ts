/** Hearted frames, stored by product. Server only. */

import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { customerFavourites, products } from "@/db/schema";
import { isCategory, type Category } from "@/lib/catalogue/products";

/** "eyeglasses/amara" style keys, as the browser stores them. */
export type FavouriteKey = `${Category}/${string}`;

export const MAX_FAVOURITES = 200;

export const isFavouriteKey = (k: unknown): k is FavouriteKey => {
  if (typeof k !== "string" || k.length > 120) return false;
  const [c, slug, extra] = k.split("/");
  return isCategory(c) && /^[a-z0-9-]{1,80}$/.test(slug ?? "") && extra === undefined;
};

export async function listFavouriteKeys(customerId: string): Promise<FavouriteKey[]> {
  const rows = await db
    .select({ category: products.category, slug: products.slug })
    .from(customerFavourites)
    .innerJoin(products, eq(products.id, customerFavourites.productId))
    .where(eq(customerFavourites.customerId, customerId))
    .orderBy(desc(customerFavourites.createdAt));
  return rows.map((r) => `${r.category}/${r.slug}` as FavouriteKey);
}

async function productIds(keys: FavouriteKey[]) {
  if (keys.length === 0) return [];
  const slugs = keys.map((k) => k.split("/")[1]);
  const rows = await db
    .select({ id: products.id, category: products.category, slug: products.slug })
    .from(products)
    .where(inArray(products.slug, slugs));
  const wanted = new Set<string>(keys);
  return rows.filter((r) => wanted.has(`${r.category}/${r.slug}`)).map((r) => r.id);
}

export async function addFavourites(customerId: string, keys: FavouriteKey[]) {
  const ids = await productIds(keys.slice(0, MAX_FAVOURITES));
  if (ids.length === 0) return;
  await db
    .insert(customerFavourites)
    .values(ids.map((productId) => ({ customerId, productId })))
    .onConflictDoNothing();
}

export async function removeFavourite(customerId: string, key: FavouriteKey) {
  const [id] = await productIds([key]);
  if (!id) return;
  await db
    .delete(customerFavourites)
    .where(and(eq(customerFavourites.customerId, customerId), eq(customerFavourites.productId, id)));
}
