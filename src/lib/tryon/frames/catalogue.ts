/**
 * FrameSpec: everything the code-built (parametric) frame needs, in mm.
 * Built per colourway from the product catalogue (src/lib/catalogue/products.ts).
 *
 * Types and helpers only, no three.js: safe for page bundles. Real products will
 * later carry a .glb model (route B); specs remain the fallback without one.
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
