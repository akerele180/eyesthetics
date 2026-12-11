/**
 * Sample frame specs for the code-built (parametric) try-on frames.
 *
 * Pure data, no three.js: the launcher imports this before any try-on code
 * loads. Real products will later carry a .glb model (route B); these specs
 * remain the fallback for products without one.
 *
 * Names, colours and sizes are placeholders, not real stock.
 */

export type FrameShape = "rectangle" | "round" | "oval" | "cat-eye" | "aviator" | "browline";

export type FrameMaterial =
  | { kind: "acetate"; color: string }
  | { kind: "tortoise"; base: string; spots: string }
  | { kind: "crystal"; color: string }
  | { kind: "metal"; color: string };

export type FrameSpec = {
  id: string;
  name: string;
  shape: FrameShape;
  /** Size marking A-DBL-T in mm. */
  lensWidth: number;
  bridge: number;
  templeLength: number;
  /** Lens (B) height in mm. */
  lensHeight: number;
  /** Rim width seen from the front (mm). Metal frames are thin. */
  rimWidth: number;
  /** Front depth (mm). */
  rimDepth: number;
  /** Face-form wrap per lens (degrees). */
  wrap: number;
  material: FrameMaterial;
  /** Browline only: the material of the brow bar (the lower rim uses `material`). */
  browMaterial?: FrameMaterial;
  lensTint: string;
  lensOpacity: number;
  /** Human-readable colour, for the picker label (never rely on the swatch alone). */
  colourName: string;
  swatch: string;
};

export const SAMPLE_FRAMES: FrameSpec[] = [
  {
    id: "adaeze",
    name: "Adaeze",
    shape: "rectangle",
    lensWidth: 52,
    bridge: 18,
    templeLength: 145,
    lensHeight: 38,
    rimWidth: 4.5,
    rimDepth: 4.5,
    wrap: 4,
    material: { kind: "acetate", color: "#161412" },
    lensTint: "#dfe7ec",
    lensOpacity: 0.12,
    colourName: "Gloss black",
    swatch: "#161412",
  },
  {
    id: "tunde",
    name: "Tunde",
    shape: "round",
    lensWidth: 48,
    bridge: 20,
    templeLength: 140,
    lensHeight: 48,
    rimWidth: 1.6,
    rimDepth: 1.8,
    wrap: 2,
    material: { kind: "metal", color: "#c9a45c" },
    lensTint: "#e3e9ee",
    lensOpacity: 0.1,
    colourName: "Brushed gold",
    swatch: "#c9a45c",
  },
  {
    id: "amara",
    name: "Amara",
    shape: "cat-eye",
    lensWidth: 51,
    bridge: 17,
    templeLength: 140,
    lensHeight: 40,
    rimWidth: 5,
    rimDepth: 5,
    wrap: 5,
    material: { kind: "tortoise", base: "#5a2f14", spots: "#1e0f07" },
    lensTint: "#e8dfd4",
    lensOpacity: 0.12,
    colourName: "Dark tortoiseshell",
    swatch: "#5a2f14",
  },
  {
    id: "kola",
    name: "Kola",
    shape: "aviator",
    lensWidth: 57,
    bridge: 15,
    templeLength: 140,
    lensHeight: 50,
    rimWidth: 1.5,
    rimDepth: 1.8,
    wrap: 6,
    material: { kind: "metal", color: "#b8bcc2" },
    lensTint: "#5b6f5c",
    lensOpacity: 0.55,
    colourName: "Silver, green lenses",
    swatch: "#b8bcc2",
  },
  {
    id: "zainab",
    name: "Zainab",
    shape: "oval",
    lensWidth: 50,
    bridge: 19,
    templeLength: 145,
    lensHeight: 40,
    rimWidth: 4,
    rimDepth: 4,
    wrap: 4,
    material: { kind: "crystal", color: "#b98e5f" },
    lensTint: "#e3e9ee",
    lensOpacity: 0.1,
    colourName: "Clear champagne",
    swatch: "#b98e5f",
  },
  {
    id: "emeka",
    name: "Emeka",
    shape: "browline",
    lensWidth: 51,
    bridge: 20,
    templeLength: 145,
    lensHeight: 40,
    rimWidth: 1.4,
    rimDepth: 1.8,
    wrap: 4,
    material: { kind: "metal", color: "#c9a45c" },
    browMaterial: { kind: "acetate", color: "#1d1a17" },
    lensTint: "#e3e9ee",
    lensOpacity: 0.1,
    colourName: "Black and gold",
    swatch: "#1d1a17",
  },
];

export const DEFAULT_FRAME = SAMPLE_FRAMES[0];

export function frameSizeLabel(f: Pick<FrameSpec, "lensWidth" | "bridge" | "templeLength">) {
  return `${f.lensWidth}-${f.bridge}-${f.templeLength}`;
}

export const SHAPE_LABEL: Record<FrameShape, string> = {
  rectangle: "Rectangle",
  round: "Round",
  oval: "Oval",
  "cat-eye": "Cat-eye",
  aviator: "Aviator",
  browline: "Browline",
};
