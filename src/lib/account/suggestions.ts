/**
 * "Picked for you": frames that share what a shopper has already shown they
 * like. Built only from things they chose to give us (favourites, their bag
 * and past orders); we don't track browsing. Each pick says why, in words.
 * Plain scoring on our own server: no third-party recommendation service.
 * Server only.
 */

import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { colourways, orderItems, orders, products } from "@/db/schema";
import { getProducts } from "@/lib/catalogue/queries";
import { fitFor, materialOf, type Product } from "@/lib/catalogue/products";
import type { CartItem } from "@/lib/commerce/types";
import { SHAPE_LABEL } from "@/lib/tryon/frames/catalogue";

import { listFavouriteKeys } from "./favourites";

type Source = "ordered" | "favourited" | "bag";
const WEIGHT: Record<Source, number> = { ordered: 3, favourited: 2, bag: 1.5 };
const VERB: Record<Source, string> = { ordered: "which you bought", favourited: "which you saved", bag: "which is in your bag" };

export type Suggestion = { product: Product; reason: string };

type Signal = { product: Product; source: Source };

/** `reason(name)` reads as a whole sentence, e.g. "Same cat-eye shape as Amara". */
type Trait = { key: string; reason: (name: string) => string };

const MATERIAL_WORDS = { acetate: "Acetate", metal: "Fine metal", mixed: "Acetate and metal" } as const;

const TRAITS: ((p: Product) => Trait)[] = [
  (p) => ({ key: `shape:${p.geometry.shape}`, reason: (n) => `Same ${SHAPE_LABEL[p.geometry.shape].toLowerCase()} shape as ${n}` }),
  (p) => ({ key: `material:${materialOf(p)}`, reason: (n) => `${MATERIAL_WORDS[materialOf(p)]}, like ${n}` }),
  (p) => ({ key: `fit:${fitFor(p)}`, reason: (n) => `Same ${fitFor(p)} fit as ${n}` }),
  (p) => ({ key: `category:${p.category}`, reason: (n) => `More ${p.category}, like ${n}` }),
];
const TRAIT_WEIGHT = [3, 2, 2, 1];

/** Families of colours, counted once per product. */
const familyKeys = (p: Product) => [...new Set(p.colourways.map((c) => `colour:${c.family}`))];

async function orderedProducts(customerId: string, all: Product[]) {
  const rows = await db
    .selectDistinct({ category: products.category, slug: products.slug })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(colourways, eq(colourways.id, orderItems.colourwayId))
    .innerJoin(products, eq(products.id, colourways.productId))
    .where(eq(orders.customerId, customerId));
  return rows.map((r) => all.find((p) => p.category === r.category && p.slug === r.slug)).filter((p): p is Product => Boolean(p));
}

export async function suggestionsFor(customerId: string, bag: CartItem[] = [], limit = 4): Promise<{ picks: Suggestion[]; personal: boolean }> {
  const all = await getProducts();
  const find = (category: string, slug: string) => all.find((p) => p.category === category && p.slug === slug);

  const favourites = (await listFavouriteKeys(customerId)).map((k) => find(...(k.split("/") as [string, string]))).filter((p): p is Product => Boolean(p));
  const ordered = await orderedProducts(customerId, all);
  const inBag = bag.map((i) => find(i.category, i.productSlug)).filter((p): p is Product => Boolean(p));

  const signals: Signal[] = [
    ...ordered.map((product) => ({ product, source: "ordered" as const })),
    ...favourites.map((product) => ({ product, source: "favourited" as const })),
    ...inBag.map((product) => ({ product, source: "bag" as const })),
  ];

  const exclude = new Set([...ordered, ...favourites, ...inBag].map((p) => `${p.category}/${p.slug}`));
  const candidates = all.filter((p) => !exclude.has(`${p.category}/${p.slug}`));

  if (signals.length === 0) {
    const picks = candidates.filter((p) => p.featured).concat(candidates.filter((p) => !p.featured)).slice(0, limit);
    return { picks: picks.map((product) => ({ product, reason: product.featured ? "One of our featured frames" : "New to you" })), personal: false };
  }

  // How much the shopper leans towards each trait, and the strongest example of it.
  const lean = new Map<string, { score: number; example: Signal }>();
  const bump = (key: string, by: number, s: Signal) => {
    const cur = lean.get(key);
    if (!cur) lean.set(key, { score: by, example: s });
    else {
      cur.score += by;
      if (WEIGHT[s.source] > WEIGHT[cur.example.source]) cur.example = s;
    }
  };
  for (const s of signals) {
    TRAITS.forEach((t, i) => bump(t(s.product).key, WEIGHT[s.source] * TRAIT_WEIGHT[i], s));
    familyKeys(s.product).forEach((k) => bump(k, WEIGHT[s.source], s));
  }

  const scored = candidates
    .map((p) => {
      let score = 0;
      let best: { value: number; trait: Trait; example: Signal } | null = null;
      TRAITS.forEach((t, i) => {
        const trait = t(p);
        const hit = lean.get(trait.key);
        if (!hit) return;
        score += hit.score;
        const value = hit.score * TRAIT_WEIGHT[i];
        if (!best || value > best.value) best = { value, trait, example: hit.example };
      });
      familyKeys(p).forEach((k) => (score += lean.get(k)?.score ?? 0));
      return { p, score, best: best as { trait: Trait; example: Signal } | null };
    })
    .filter((x) => x.score > 0 && x.best)
    .sort((a, b) => b.score - a.score || Number(Boolean(b.p.featured)) - Number(Boolean(a.p.featured)));

  const picks = scored.slice(0, limit).map(({ p, best }) => ({
    product: p,
    reason: `${best!.trait.reason(best!.example.product.name)}, ${VERB[best!.example.source]}`,
  }));
  return { picks, personal: true };
}
