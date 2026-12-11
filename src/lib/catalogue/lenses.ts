/**
 * Lens options and what comes with every pair.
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

export const LENS_OPTIONS: LensOption[] = [
  {
    id: "photochromic",
    name: "Photochromic lenses",
    shortName: "Photochromic",
    priceKobo: 2_500_000,
    pitch: "Clear indoors, dark in the sun. One pair for the whole day.",
    href: "/lenses/photochromic",
    preview: { tint: "#3f3d3a", opacity: 0.72, label: "Photochromic, outdoors" },
  },
  {
    id: "blue-light",
    name: "Blue-light filtering lenses",
    shortName: "Blue-light filtering",
    priceKobo: 1_500_000,
    pitch: "A filter for long screen days, with a soft, warm cast.",
    href: "/lenses/blue-light",
    preview: { tint: "#efe0a6", opacity: 0.32, label: "Blue-light filtering" },
  },
  {
    id: "computer",
    name: "Computer lenses",
    shortName: "Computer",
    priceKobo: 2_000_000,
    pitch: "Focused for screen distance, for anyone who leans in to read.",
    href: "/lenses/computer-glasses",
    preview: { tint: "#e3e9ee", opacity: 0.16, label: "Computer lenses" },
  },
];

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

export function getLensOption(id: LensOptionId) {
  return LENS_OPTIONS.find((l) => l.id === id)!;
}
