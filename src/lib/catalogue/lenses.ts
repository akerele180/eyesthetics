/**
 * Lens option types and what comes with every pair. The options themselves
 * (names, prices) live in Postgres: read them with getLensOptions in queries.ts.
 *
 * PLACEHOLDER: prices and the "included" list are business decisions not yet
 * confirmed, and every product claim (UV rating, coating specs) must match the
 * lens supplier's specification before launch.
 *
 * Claims policy (see CONTEXT.md): say what each lens does; don't claim health
 * outcomes the evidence doesn't support (e.g. blue-light lenses and eye strain
 * or sleep, per the Cochrane review, 2023).
 */

export type LensOptionId = "blue-light" | "photochromic" | "computer";

export type LensOption = {
  id: LensOptionId;
  name: string;
  /** Short name for chips and tight spaces. */
  shortName: string;
  /** Extra over the frame price, integer kobo. */
  priceKobo: number;
  pitch: string;
  href: string;
  /** Lens tint for the illustrated preview on product pages. */
  preview: { tint: string; opacity: number; label: string };
};

/** Lens pages, by option id. */
export const LENS_HREF: Record<LensOptionId, string> = {
  photochromic: "/lenses/photochromic",
  "blue-light": "/lenses/blue-light",
  computer: "/lenses/computer-glasses",
};

export const CLEAR_PREVIEW = { tint: "#e3e9ee", opacity: 0.1, label: "Clear" };

/** Comes with every pair at the frame price. */
export const INCLUDED = [
  {
    title: "Anti-reflective coating",
    body: "Fewer reflections on your lenses, so people see your eyes and you see less glare from lights and screens.",
  },
  {
    title: "Scratch-resistant finish",
    body: "A hard coat that helps your lenses stay clear for longer.",
  },
  {
    title: "UV protection",
    body: "Lenses that block UVA and UVB, which matters under a strong sun all year round.",
  },
  {
    title: "Your prescription",
    body: "Single-vision prescription lenses, or non-prescription if you just want the look.",
  },
];

