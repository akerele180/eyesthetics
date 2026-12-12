/**
 * Loads the starting catalogue into the database: `npm run db:seed`.
 *
 * Safe to run more than once: rows are matched on their natural keys
 * (category + slug, product + colour slug, lens id) and updated in place.
 * Stock is only set when a colourway is first created, so re-seeding never
 * overwrites real stock counts. Everything runs in one transaction: it all
 * applies, or nothing does.
 *
 * Doesn't import src/db/index.ts, which is server-only (Next.js).
 */

import { existsSync } from "node:fs";

import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "../src/db/schema";
import { SEED_DELIVERY_ZONES, SEED_LENS_OPTIONS, SEED_PRODUCTS, SEED_STOCK } from "../src/db/seed-data";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example).");

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });
const { products, colourways, lensOptions, deliveryZones } = schema;

/** On conflict, take the incoming value ("excluded" is Postgres for the new row). */
const fromExcluded = (cols: string[]) =>
  Object.fromEntries(cols.map((c) => [c, sql.raw(`excluded.${c.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)}`)]));

await db.transaction(async (tx) => {
  for (const [i, p] of SEED_PRODUCTS.entries()) {
    const [row] = await tx
      .insert(products)
      .values({
        slug: p.slug,
        name: p.name,
        category: p.category,
        status: "active",
        priceKobo: p.priceKobo,
        summary: p.summary,
        description: p.description,
        featured: p.featured ?? false,
        sortOrder: p.sortOrder ?? i,
        ...p.geometry,
      })
      .onConflictDoUpdate({
        target: [products.category, products.slug],
        set: fromExcluded([
          "name", "status", "priceKobo", "summary", "description", "featured", "sortOrder",
          "shape", "lensWidth", "bridge", "templeLength", "lensHeight", "rimWidth", "rimDepth", "wrap",
        ]),
      })
      .returning({ id: products.id });

    for (const [j, c] of p.colourways.entries()) {
      await tx
        .insert(colourways)
        .values({
          productId: row.id,
          slug: c.id,
          name: c.name,
          sku: `${p.slug}-${c.id}`,
          swatch: c.swatch,
          family: c.family,
          material: c.material,
          browMaterial: c.browMaterial ?? null,
          lensTint: c.lensTint ?? null,
          lensOpacity: c.lensOpacity ?? null,
          stock: SEED_STOCK,
          sortOrder: j,
        })
        .onConflictDoUpdate({
          target: [colourways.productId, colourways.slug],
          // Not stock: keep whatever the shop has counted.
          set: fromExcluded([
            "name", "sku", "swatch", "family", "material", "browMaterial", "lensTint", "lensOpacity", "sortOrder",
          ]),
        });
    }
  }

  for (const [i, l] of SEED_LENS_OPTIONS.entries()) {
    await tx
      .insert(lensOptions)
      .values({ ...l, sortOrder: i })
      .onConflictDoUpdate({
        target: lensOptions.id,
        set: fromExcluded(["name", "shortName", "priceKobo", "pitch", "previewTint", "previewOpacity", "previewLabel", "sortOrder"]),
      });
  }

  for (const z of SEED_DELIVERY_ZONES) {
    await tx
      .insert(deliveryZones)
      .values(z)
      .onConflictDoUpdate({ target: deliveryZones.id, set: fromExcluded(["name", "feeKobo", "estimate"]) });
  }
});

const [{ count: productCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(products);
const [{ count: colourCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(colourways);
const [{ count: lensCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(lensOptions);
console.log(`Seeded: ${productCount} products, ${colourCount} colourways, ${lensCount} lens options, ${SEED_DELIVERY_ZONES.length} delivery zones.`);
await client.end();
