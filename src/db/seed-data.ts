/**
 * Starting catalogue, loaded into the database by `npm run db:seed`.
 * PLACEHOLDER DATA: names, prices, colourways and copy are samples, not stock.
 * After launch the admin (build step 5) edits products; this file only seeds
 * fresh databases (development, tests, a new server).
 */

import type { Product } from "../lib/catalogue/products";

export type SeedProduct = Product & { sortOrder?: number };

/** Stock each colourway starts with. Placeholder. */
export const SEED_STOCK = 10;

export const SEED_PRODUCTS: SeedProduct[] = [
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

/** Lens upgrades. PLACEHOLDER prices. */
export const SEED_LENS_OPTIONS = [
  {
    id: "photochromic",
    name: "Photochromic lenses",
    shortName: "Photochromic",
    priceKobo: 2_500_000,
    pitch: "Clear indoors, dark in the sun. One pair for the whole day.",
    previewTint: "#3f3d3a",
    previewOpacity: 0.72,
    previewLabel: "Photochromic, outdoors",
  },
  {
    id: "blue-light",
    name: "Blue-light filtering lenses",
    shortName: "Blue-light filtering",
    priceKobo: 1_500_000,
    pitch: "A filter for long screen days, with a soft, warm cast.",
    previewTint: "#efe0a6",
    previewOpacity: 0.32,
    previewLabel: "Blue-light filtering",
  },
  {
    id: "computer",
    name: "Computer lenses",
    shortName: "Computer",
    priceKobo: 2_000_000,
    pitch: "Focused for screen distance, for anyone who leans in to read.",
    previewTint: "#e3e9ee",
    previewOpacity: 0.16,
    previewLabel: "Computer lenses",
  },
];

/** Delivery fees. PLACEHOLDER amounts and estimates. */
export const SEED_DELIVERY_ZONES = [
  { id: "lagos", name: "Lagos", feeKobo: 300_000, estimate: "1 to 3 working days" },
  { id: "rest", name: "Rest of Nigeria", feeKobo: 600_000, estimate: "3 to 7 working days" },
];
