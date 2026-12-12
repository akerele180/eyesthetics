/**
 * Catalogue reads from Postgres. Server only.
 *
 * Every function is `"use cache"` with the "catalogue" tag:
 * - pages that use them are still prerendered at build time (static HTML), and
 * - they refresh on their own every few hours, or straight away when the admin
 *   (build step 5) calls `revalidateTag(CATALOGUE_TAG, "max")` after an edit.
 * So the database is read at build and on refresh, not on every visit.
 */

import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import { colourways, deliveryZones, lensOptions, products } from "@/db/schema";
import type { DeliveryZone, DeliveryZoneId } from "@/lib/commerce/delivery";

import { LENS_HREF, type LensOption, type LensOptionId } from "./lenses";
import type { Category, Product } from "./products";

export const CATALOGUE_TAG = "catalogue";

type ProductRow = typeof products.$inferSelect & {
  colourways: (typeof colourways.$inferSelect)[];
};

/** Database rows to the shape the pages use. */
function toProduct(row: ProductRow): Product {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    priceKobo: row.priceKobo,
    summary: row.summary,
    description: row.description,
    featured: row.featured,
    geometry: {
      shape: row.shape,
      lensWidth: row.lensWidth,
      bridge: row.bridge,
      templeLength: row.templeLength,
      lensHeight: row.lensHeight,
      rimWidth: row.rimWidth,
      rimDepth: row.rimDepth,
      wrap: row.wrap,
    },
    colourways: row.colourways.map((c) => ({
      id: c.slug,
      name: c.name,
      swatch: c.swatch,
      family: c.family,
      material: c.material,
      browMaterial: c.browMaterial ?? undefined,
      lensTint: c.lensTint ?? undefined,
      lensOpacity: c.lensOpacity ?? undefined,
      stock: c.stock,
    })),
  };
}

/** Load active products (optionally one category) with their active colourways. */
async function queryProducts(where: Parameters<typeof and>) {
  const rows = await db.query.products.findMany({
    where: and(eq(products.status, "active"), ...where),
    orderBy: [asc(products.sortOrder), asc(products.name)],
    with: {
      colourways: {
        where: eq(colourways.active, true),
        orderBy: [asc(colourways.sortOrder), asc(colourways.name)],
      },
    },
  });
  // A product with no colour on sale has nothing to show.
  return rows.filter((r) => r.colourways.length > 0).map(toProduct);
}

export async function getProducts(category?: Category): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  return queryProducts(category ? [eq(products.category, category)] : []);
}

export async function getProduct(category: Category, slug: string): Promise<Product | undefined> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const [product] = await queryProducts([
    eq(products.category, category),
    eq(products.slug, slug),
  ]);
  return product;
}

export async function getLensOptions(): Promise<LensOption[]> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const rows = await db
    .select()
    .from(lensOptions)
    .where(eq(lensOptions.active, true))
    .orderBy(asc(lensOptions.sortOrder));
  return rows
    .filter((r): r is typeof r & { id: LensOptionId } => r.id in LENS_HREF)
    .map((r) => ({
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      priceKobo: r.priceKobo,
      pitch: r.pitch,
      href: LENS_HREF[r.id],
      preview: { tint: r.previewTint, opacity: r.previewOpacity, label: r.previewLabel },
    }));
}

export async function getLensOption(id: LensOptionId): Promise<LensOption | undefined> {
  return (await getLensOptions()).find((l) => l.id === id);
}

export async function getDeliveryZones(): Promise<DeliveryZone[]> {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const rows = await db.select().from(deliveryZones).orderBy(asc(deliveryZones.feeKobo));
  return rows.map((z) => ({ id: z.id as DeliveryZoneId, name: z.name, feeKobo: z.feeKobo, estimate: z.estimate }));
}
