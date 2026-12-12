/**
 * Catalogue types and helpers, shared by server and client code.
 * The data lives in Postgres; read it with the cached functions in
 * `src/lib/catalogue/queries.ts` (server only).
 *
 * A product is one frame shape in one or more colourways. Each colourway
 * becomes a full FrameSpec for the drawings and the try-on.
 */

import type { FrameMaterial, FrameShape, FrameSpec } from "@/lib/tryon/frames/catalogue";

export type Category = "eyeglasses" | "sunglasses";
export type Fit = "narrow" | "medium" | "wide";
export type MaterialKind = "acetate" | "metal" | "mixed";
export type ColourFamily = "black" | "tortoise" | "clear" | "gold" | "silver" | "pink" | "blue";

type Geometry = Pick<
  FrameSpec,
  "shape" | "lensWidth" | "bridge" | "templeLength" | "lensHeight" | "rimWidth" | "rimDepth" | "wrap"
>;

export type Colourway = {
  id: string;
  name: string;
  swatch: string;
  family: ColourFamily;
  material: FrameMaterial;
  browMaterial?: FrameMaterial;
  /** Sunglasses carry their own lens tint. */
  lensTint?: string;
  lensOpacity?: number;
  /** Units on hand. Absent in seed data (see SEED_STOCK). */
  stock?: number;
};

export type Product = {
  slug: string;
  name: string;
  category: Category;
  /** Integer kobo (NGN). Frame with standard prescription lenses (see lenses.ts). */
  priceKobo: number;
  summary: string;
  description: string;
  geometry: Geometry;
  colourways: Colourway[];
  /** Shown on the home page. */
  featured?: boolean;
};

const CLEAR_LENS = { lensTint: "#e3e9ee", lensOpacity: 0.1 };

/** The full spec the drawings and the try-on use for one colourway. */
export function frameFor(product: Product, colourway: Colourway = product.colourways[0]): FrameSpec {
  return {
    id: `${product.slug}-${colourway.id}`,
    name: product.name,
    ...product.geometry,
    material: colourway.material,
    browMaterial: colourway.browMaterial,
    lensTint: colourway.lensTint ?? CLEAR_LENS.lensTint,
    lensOpacity: colourway.lensOpacity ?? CLEAR_LENS.lensOpacity,
    colourName: colourway.name,
    swatch: colourway.swatch,
  };
}

/**
 * Overall frame width (mm) and fit band. An estimate from the size marking;
 * real products should carry a measured total width.
 */
export function frameWidth(p: Product) {
  const g = p.geometry;
  const extra = g.shape === "browline" ? 6 : g.rimWidth;
  return Math.round(2 * g.lensWidth + g.bridge + 2 * extra);
}

export function fitFor(p: Product): Fit {
  const w = frameWidth(p);
  return w <= 127 ? "narrow" : w <= 136 ? "medium" : "wide";
}

export function materialOf(p: Product): MaterialKind {
  const kinds = new Set(
    p.colourways.flatMap((c) => [c.material.kind, c.browMaterial?.kind].filter(Boolean)),
  );
  const metal = kinds.has("metal");
  return metal && kinds.size > 1 ? "mixed" : metal ? "metal" : "acetate";
}

export const productPath = (p: Pick<Product, "category" | "slug">) => `/${p.category}/${p.slug}`;

export const CATEGORIES: Category[] = ["eyeglasses", "sunglasses"];

export const isCategory = (c: string): c is Category => (CATEGORIES as string[]).includes(c);

export const CATEGORY_LABEL: Record<Category, string> = {
  eyeglasses: "Eyeglasses",
  sunglasses: "Sunglasses",
};

export const FIT_LABEL: Record<Fit, string> = { narrow: "Narrow", medium: "Medium", wide: "Wide" };

export const MATERIAL_LABEL: Record<MaterialKind, string> = {
  acetate: "Acetate",
  metal: "Metal",
  mixed: "Mixed",
};

export const COLOUR_FAMILY_LABEL: Record<ColourFamily, string> = {
  black: "Black and grey",
  tortoise: "Tortoiseshell",
  clear: "Clear",
  gold: "Gold",
  silver: "Silver",
  pink: "Pink",
  blue: "Blue",
};

export type { FrameShape };
