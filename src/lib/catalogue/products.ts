/**
 * Storefront catalogue, in code until the database arrives (build step 3).
 * Pages read it only through the functions below, so swapping the source for
 * Postgres later doesn't touch the pages.
 *
 * A product is one frame shape in one or more colourways. Each colourway
 * becomes a full FrameSpec for the drawings and the try-on.
 *
 * PLACEHOLDER DATA: names, prices, colourways and copy are samples, not stock.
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

const PRODUCTS: Product[] = [
  {
    slug: "adaeze",
    name: "Adaeze",
    category: "eyeglasses",
    priceKobo: 4_500_000,
    featured: true,
    summary: "A clean rectangle with a strong brow. Sharp without trying.",
    description:
      "Adaeze is our everyday rectangle: a confident brow line, a slightly wider fit and polished acetate that works from the office to the weekend.",
    geometry: { shape: "rectangle", lensWidth: 52, bridge: 18, templeLength: 145, lensHeight: 38, rimWidth: 4.5, rimDepth: 4.5, wrap: 4 },
    colourways: [
      { id: "gloss-black", name: "Gloss black", swatch: "#161412", family: "black", material: { kind: "acetate", color: "#161412" } },
      { id: "dark-tortoise", name: "Dark tortoiseshell", swatch: "#5a2f14", family: "tortoise", material: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" } },
      { id: "crystal", name: "Crystal clear", swatch: "#d9d4cc", family: "clear", material: { kind: "crystal", color: "#cfc8bd" } },
    ],
  },
  {
    slug: "tunde",
    name: "Tunde",
    category: "eyeglasses",
    priceKobo: 5_200_000,
    featured: true,
    summary: "A light, round metal frame with adjustable nose pads.",
    description:
      "Tunde is a fine round frame in metal with adjustable nose pads, so it sits comfortably all day and suits most face shapes.",
    geometry: { shape: "round", lensWidth: 48, bridge: 20, templeLength: 140, lensHeight: 48, rimWidth: 1.6, rimDepth: 1.8, wrap: 2 },
    colourways: [
      { id: "brushed-gold", name: "Brushed gold", swatch: "#c9a45c", family: "gold", material: { kind: "metal", color: "#c9a45c" } },
      { id: "silver", name: "Polished silver", swatch: "#b8bcc2", family: "silver", material: { kind: "metal", color: "#b8bcc2" } },
      { id: "gunmetal", name: "Gunmetal", swatch: "#55585e", family: "black", material: { kind: "metal", color: "#55585e" } },
    ],
  },
  {
    slug: "amara",
    name: "Amara",
    category: "eyeglasses",
    priceKobo: 4_800_000,
    featured: true,
    summary: "A soft cat-eye that lifts at the corners.",
    description:
      "Amara lifts at the outer corners for a confident cat-eye shape without going over the top.",
    geometry: { shape: "cat-eye", lensWidth: 51, bridge: 17, templeLength: 140, lensHeight: 40, rimWidth: 5, rimDepth: 5, wrap: 5 },
    colourways: [
      { id: "dark-tortoise", name: "Dark tortoiseshell", swatch: "#5a2f14", family: "tortoise", material: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" } },
      { id: "gloss-black", name: "Gloss black", swatch: "#161412", family: "black", material: { kind: "acetate", color: "#161412" } },
      { id: "rose-crystal", name: "Rose crystal", swatch: "#d9a3a0", family: "pink", material: { kind: "crystal", color: "#d39894" } },
    ],
  },
  {
    slug: "zainab",
    name: "Zainab",
    category: "eyeglasses",
    priceKobo: 4_600_000,
    summary: "A gentle oval in translucent acetate.",
    description:
      "Zainab is a soft oval in translucent acetate that lets light through and keeps the look light on the face.",
    geometry: { shape: "oval", lensWidth: 50, bridge: 19, templeLength: 145, lensHeight: 40, rimWidth: 4, rimDepth: 4, wrap: 4 },
    colourways: [
      { id: "champagne", name: "Clear champagne", swatch: "#b98e5f", family: "clear", material: { kind: "crystal", color: "#b98e5f" } },
      { id: "honey-tortoise", name: "Honey tortoiseshell", swatch: "#a0652a", family: "tortoise", material: { kind: "tortoise", base: "#a0652a", spots: "#3a1d0a" } },
      { id: "navy-crystal", name: "Navy crystal", swatch: "#3a4a7a", family: "blue", material: { kind: "crystal", color: "#3a4a7a" } },
    ],
  },
  {
    slug: "emeka",
    name: "Emeka",
    category: "eyeglasses",
    priceKobo: 5_500_000,
    summary: "A browline frame: bold bar on top, fine metal below.",
    description:
      "Emeka pairs a bold acetate brow bar with a fine metal rim below, a mid-century shape that reads smart and considered.",
    geometry: { shape: "browline", lensWidth: 51, bridge: 20, templeLength: 145, lensHeight: 40, rimWidth: 1.4, rimDepth: 1.8, wrap: 4 },
    colourways: [
      { id: "black-gold", name: "Black and gold", swatch: "#1d1a17", family: "black", material: { kind: "metal", color: "#c9a45c" }, browMaterial: { kind: "acetate", color: "#1d1a17" } },
      { id: "tortoise-gold", name: "Tortoiseshell and gold", swatch: "#5a2f14", family: "tortoise", material: { kind: "metal", color: "#c9a45c" }, browMaterial: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" } },
    ],
  },
  {
    slug: "kola",
    name: "Kola",
    category: "sunglasses",
    priceKobo: 6_500_000,
    featured: true,
    summary: "A classic teardrop aviator with a double bridge.",
    description:
      "Kola is a classic aviator in metal with a double bridge and tinted lenses, made for bright afternoons.",
    geometry: { shape: "aviator", lensWidth: 57, bridge: 15, templeLength: 140, lensHeight: 50, rimWidth: 1.5, rimDepth: 1.8, wrap: 6 },
    colourways: [
      { id: "silver-green", name: "Silver, green lenses", swatch: "#b8bcc2", family: "silver", material: { kind: "metal", color: "#b8bcc2" }, lensTint: "#5b6f5c", lensOpacity: 0.55 },
      { id: "gold-brown", name: "Gold, brown lenses", swatch: "#c9a45c", family: "gold", material: { kind: "metal", color: "#c9a45c" }, lensTint: "#6b4a2b", lensOpacity: 0.6 },
      { id: "black-grey", name: "Black, grey lenses", swatch: "#2a2a2a", family: "black", material: { kind: "metal", color: "#2a2a2a" }, lensTint: "#3c3f44", lensOpacity: 0.7 },
    ],
  },
  {
    slug: "nneka",
    name: "Nneka",
    category: "sunglasses",
    priceKobo: 6_000_000,
    summary: "An oversized cat-eye for full sun.",
    description:
      "Nneka is a generous cat-eye with deep lenses that cover more of the eye, in thick polished acetate.",
    geometry: { shape: "cat-eye", lensWidth: 55, bridge: 16, templeLength: 145, lensHeight: 46, rimWidth: 5.5, rimDepth: 5.5, wrap: 6 },
    colourways: [
      { id: "black-grey", name: "Black, grey lenses", swatch: "#161412", family: "black", material: { kind: "acetate", color: "#161412" }, lensTint: "#2f3134", lensOpacity: 0.75 },
      { id: "tortoise-brown", name: "Tortoiseshell, brown lenses", swatch: "#5a2f14", family: "tortoise", material: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" }, lensTint: "#5a3a22", lensOpacity: 0.7 },
    ],
  },
  {
    slug: "chidi",
    name: "Chidi",
    category: "sunglasses",
    priceKobo: 5_800_000,
    summary: "A wide, square sunglass with a solid build.",
    description:
      "Chidi is a wide square sunglass in thick acetate with a straight brow, made for larger faces.",
    geometry: { shape: "rectangle", lensWidth: 56, bridge: 18, templeLength: 145, lensHeight: 42, rimWidth: 5, rimDepth: 5, wrap: 6 },
    colourways: [
      { id: "tortoise-green", name: "Tortoiseshell, green lenses", swatch: "#5a2f14", family: "tortoise", material: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" }, lensTint: "#4c5e48", lensOpacity: 0.7 },
      { id: "black-grey", name: "Black, grey lenses", swatch: "#161412", family: "black", material: { kind: "acetate", color: "#161412" }, lensTint: "#2f3134", lensOpacity: 0.75 },
    ],
  },
];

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

export function getProducts(category?: Category): Product[] {
  return category ? PRODUCTS.filter((p) => p.category === category) : PRODUCTS;
}

export function getProduct(category: string, slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.category === category && p.slug === slug);
}

export const productPath = (p: Pick<Product, "category" | "slug">) => `/${p.category}/${p.slug}`;

export const CATEGORIES: Category[] = ["eyeglasses", "sunglasses"];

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
