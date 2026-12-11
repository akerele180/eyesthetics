/**
 * Frame geometry shared by the 3D try-on builder and the 2D product drawings.
 * Pure maths, no three.js, so it is safe in server components and page bundles.
 *
 * Units are millimetres, y up. See frame-model.ts for the full conventions.
 */

import type { FrameShape } from "@/lib/tryon/frames/catalogue";

export type Pt = { x: number; y: number };

const OUTLINE_POINTS = 128;

/** sign(v) * |v|^p */
const spow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;

/**
 * Lens outline for the wearer's left lens (outer edge at +x), counter-clockwise,
 * scaled to exactly A x B and centred on its bounding box.
 */
export function lensOutline(shape: FrameShape, A: number, B: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    const t = (i / OUTLINE_POINTS) * Math.PI * 2;
    const u = Math.cos(t);
    const v = Math.sin(t);
    let x: number;
    let y: number;

    switch (shape) {
      case "rectangle":
        x = spow(u, 2 / 5);
        y = spow(v, 2 / 5);
        break;
      case "round":
        x = u;
        y = v;
        break;
      case "oval":
        x = spow(u, 2 / 2.3);
        y = spow(v, 2 / 2.3);
        break;
      case "cat-eye": {
        x = spow(u, 2 / 3);
        y = spow(v, 2 / 3);
        // Tilt the whole lens up towards the temple, then pull the outer top
        // corner further up and out into a wing.
        y += 0.16 * x;
        if (x > 0 && v > 0) y += 0.3 * x ** 4;
        break;
      }
      case "aviator": {
        // Flat top; deep teardrop bottom whose lowest point sits towards the nose.
        x = spow(u, v > 0 ? 2 / 4 : 2 / 2);
        y = v > 0 ? spow(v, 2 / 4) * 0.75 : spow(v, 2 / 2) * 1.15;
        if (y < 0) x -= 0.22 * -y;
        break;
      }
      case "browline":
        x = spow(u, v > 0 ? 2 / 4.5 : 2 / 2.6);
        y = spow(v, v > 0 ? 2 / 4.5 : 2 / 2.6);
        break;
    }
    pts.push({ x, y });
  }

  // Normalise to exactly A x B, centred on the bounding box.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const w = maxX - minX;
  const h = maxY - minY;
  return pts.map((p) => ({ x: ((p.x - cx) / w) * A, y: ((p.y - cy) / h) * B }));
}

/** Offsets a closed counter-clockwise outline outward by d (mm). */
export function offsetOutline(pts: Pt[], d: number): Pt[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    return { x: p.x + (ty / len) * d, y: p.y + (-tx / len) * d };
  });
}

/** Mirrors an outline to the other side, keeping it counter-clockwise. */
export function mirrorX(pts: Pt[]): Pt[] {
  return pts.map((p) => ({ x: -p.x, y: p.y })).reverse();
}

/** x of the outline's edge at height y, on the outer (dir 1) or inner (dir -1) side. */
export function edgeXAt(pts: Pt[], y: number, dir: 1 | -1) {
  let best: Pt | null = null;
  for (const p of pts) {
    if (Math.sign(p.x) !== dir) continue;
    if (!best || Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
  }
  return best?.x ?? 0;
}

/** Height of the temple hinge above the lens centre (mm). */
export function hingeHeight(shape: FrameShape, B: number) {
  return shape === "cat-eye" ? B * 0.32 : shape === "aviator" ? B * 0.3 : B * 0.25;
}

/** Width of the browline bar above the lens (mm). */
export const BROW_WIDTH = 6;
