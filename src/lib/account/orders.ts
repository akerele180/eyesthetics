/** A shopper's own orders, newest first, with a drawing of each frame where it's still in the catalogue. Server only. */

import "server-only";

import { desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { colourways, orders, products } from "@/db/schema";
import { getProducts } from "@/lib/catalogue/queries";
import { frameFor } from "@/lib/catalogue/products";
import type { FrameSpec } from "@/lib/tryon/frames/catalogue";

export async function listOrders(customerId: string, limit = 50) {
  const rows = await db.query.orders.findMany({
    where: eq(orders.customerId, customerId),
    orderBy: desc(orders.createdAt),
    limit,
    with: { items: true, prescriptions: { columns: { status: true } } },
  });

  const colourIds = [...new Set(rows.flatMap((o) => o.items.map((i) => i.colourwayId)))];
  const slugs = colourIds.length
    ? await db
        .select({ id: colourways.id, colour: colourways.slug, product: products.slug, category: products.category })
        .from(colourways)
        .innerJoin(products, eq(products.id, colourways.productId))
        .where(inArray(colourways.id, colourIds))
    : [];
  const catalogue = await getProducts();
  const frames = new Map<string, { frame: FrameSpec; href: string }>();
  for (const s of slugs) {
    const p = catalogue.find((x) => x.category === s.category && x.slug === s.product);
    const c = p?.colourways.find((x) => x.id === s.colour);
    if (p && c) frames.set(s.id, { frame: frameFor(p, c), href: `/${p.category}/${p.slug}` });
  }

  return rows.map((o) => ({
    ...o,
    items: o.items.map((i) => ({ ...i, frame: frames.get(i.colourwayId)?.frame, href: frames.get(i.colourwayId)?.href })),
  }));
}

export type AccountOrder = Awaited<ReturnType<typeof listOrders>>[number];
