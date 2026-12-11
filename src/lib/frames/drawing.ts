/**
 * Front-view SVG drawing of a parametric frame, from the same FrameSpec and
 * outlines as the 3D try-on. Used for product cards, product pages and the
 * generated share image until real product photos exist.
 *
 * Pure string output: works in server components and in next/og.
 */

import type { FrameMaterial, FrameSpec } from "@/lib/tryon/frames/catalogue";

import {
  BROW_WIDTH,
  edgeXAt,
  hingeHeight,
  lensOutline,
  mirrorX,
  offsetOutline,
  type Pt,
} from "./geometry";
import { mulberry32 } from "./random";

const r = (n: number) => Math.round(n * 100) / 100;

/** SVG y runs down; frame y runs up. */
const path = (pts: Pt[]) =>
  `M${pts.map((p) => `${r(p.x)} ${r(-p.y)}`).join("L")}Z`;

const shift = (pts: Pt[], dx: number) => pts.map((p) => ({ x: p.x + dx, y: p.y }));

/** Mixes a hex colour towards white (t > 0) or black (t < 0). */
function tint(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const target = t > 0 ? 255 : 0;
  const k = Math.abs(t);
  const ch = (c: number) => Math.round(c + (target - c) * k);
  const [R, G, B] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch);
  return `#${((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1)}`;
}

/** `solid` is used for thin strokes, where a bounding-box gradient can vanish. */
type Paint = { fill: string; solid: string; opacity?: number; defs: string };

function paintFor(m: FrameMaterial, id: string): Paint {
  switch (m.kind) {
    case "acetate":
      return {
        fill: `url(#${id})`,
        solid: m.color,
        defs: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(m.color, 0.18)}"/><stop offset="0.45" stop-color="${m.color}"/><stop offset="1" stop-color="${tint(m.color, -0.25)}"/></linearGradient>`,
      };
    case "metal":
      return {
        fill: `url(#${id})`,
        solid: m.color,
        defs: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(m.color, 0.45)}"/><stop offset="0.5" stop-color="${m.color}"/><stop offset="1" stop-color="${tint(m.color, -0.35)}"/></linearGradient>`,
      };
    case "crystal":
      return { fill: m.color, solid: m.color, opacity: 0.62, defs: "" };
    case "tortoise": {
      const rand = mulberry32(7);
      const size = 24;
      let spots = "";
      for (let i = 0; i < 18; i++) {
        const cx = r(rand() * size);
        const cy = r(rand() * size);
        const rx = r(1 + rand() * 3);
        const colour = i % 3 === 0 ? "#c8873a" : m.spots;
        const op = i % 3 === 0 ? 0.45 : 0.8;
        spots += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${r(rx * 0.7)}" fill="${colour}" opacity="${op}"/>`;
      }
      return {
        fill: `url(#${id})`,
        solid: m.base,
        defs: `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${m.base}"/>${spots}</pattern>`,
      };
    }
  }
}

const fillAttrs = (p: Paint) =>
  `fill="${p.fill}"${p.opacity !== undefined ? ` fill-opacity="${p.opacity}"` : ""}`;

export type FrameSvgOptions = {
  /** Unique per drawing on a page, so gradient ids don't collide. */
  idPrefix?: string;
  /** Accessible name; omit when the drawing is decorative. */
  title?: string;
  /**
   * Lens tint follows the CSS custom properties --lens-tint and --lens-o, so
   * pages can preview lens types or animate a photochromic change without
   * re-rendering. Both are registered with defaults in globals.css, so the
   * parent must set them (use lensStyle). Not for next/og, which has no CSS.
   */
  lensVars?: boolean;
};

/** Display opacity of a lens with the given material opacity. */
export const displayLensOpacity = (o: number) => Math.min(0.85, o + 0.18);

/** Inline style that sets a lensVars drawing's tint. */
export const lensStyle = (tint: string, materialOpacity: number) =>
  ({ "--lens-tint": tint, "--lens-o": displayLensOpacity(materialOpacity) }) as Record<string, string | number>;

export function frameSvg(spec: FrameSpec, opts: FrameSvgOptions = {}): string {
  // SVG ids must not contain spaces or url(#...) references break (black fills).
  const id = `${opts.idPrefix ?? "f"}-${spec.id}`.replace(/[^A-Za-z0-9_-]/g, "-");
  const { shape, lensWidth: A, bridge: DBL, lensHeight: B, rimWidth: RIM } = spec;
  const isMetal = spec.material.kind === "metal";
  const isBrowline = shape === "browline";

  const front = paintFor(spec.material, `${id}-front`);
  const brow = spec.browMaterial ? paintFor(spec.browMaterial, `${id}-brow`) : front;
  const lensGrad = `${id}-lens`;

  const left = lensOutline(shape, A, B);
  const cx = DBL / 2 + A / 2;
  const hingeY = hingeHeight(shape, B);

  let body = "";
  let lenses = "";
  const extents: Pt[] = [];

  for (const side of [1, -1] as const) {
    const base = side === 1 ? left : mirrorX(left);
    const inner = shift(base, side * cx);
    const outer = shift(offsetOutline(base, RIM), side * cx);
    extents.push(...outer);

    lenses += `<path d="${path(inner)}" fill="url(#${lensGrad})"/>`;
    body += `<path d="${path(outer)}${path(inner)}" fill-rule="evenodd" ${fillAttrs(front)}/>`;

    if (isBrowline) {
      const cut = B * 0.04;
      const bandIn = base.filter((p) => p.y > cut);
      const bandOut = offsetOutline(base, BROW_WIDTH).filter((p) => p.y > cut);
      const band = shift([...bandOut, ...bandIn.reverse()], side * cx);
      extents.push(...band);
      body += `<path d="${path(band)}" ${fillAttrs(brow)}/>`;
    }

    // End piece at the outer edge, where the temple hinges.
    const edge = edgeXAt(left, hingeY, 1) + (isBrowline ? BROW_WIDTH : RIM);
    const h = isMetal && !isBrowline ? 3 : 6;
    const x0 = side === 1 ? cx + edge - 0.5 : -(cx + edge - 0.5) - 4;
    extents.push({ x: x0, y: hingeY }, { x: x0 + 4, y: hingeY });
    body += `<rect x="${r(x0)}" y="${r(-hingeY - h / 2)}" width="4" height="${h}" rx="1" ${fillAttrs(isBrowline ? brow : front)}/>`;
  }

  // Bridges between the inner rim edges.
  const innerX = (y: number) => cx + edgeXAt(left, y, -1) - RIM / 2;
  const bridge = (y: number, arch: number, width: number, p: Paint) => {
    const x = innerX(y);
    return `<path d="M${r(x)} ${r(-y)}Q0 ${r(-(y + arch))} ${r(-x)} ${r(-y)}" fill="none" stroke="${p.solid}"${p.opacity !== undefined ? ` stroke-opacity="${p.opacity}"` : ""} stroke-width="${r(width)}" stroke-linecap="round"/>`;
  };
  if (isMetal && !isBrowline) {
    body += bridge(B * 0.12, 3, 1.8, front);
    if (shape === "aviator") body += bridge(B * 0.42, 0.5, 1.8, front);
  } else if (isBrowline) {
    body += bridge(B * 0.32, 2, 4.4, brow);
    body += bridge(B * 0.05, 3, 1.6, front);
  } else {
    body += bridge(B * 0.18, 4, Math.min(4.8, spec.rimDepth * 0.9), front);
  }

  // Lens: tint plus a soft diagonal reflection.
  const lensOpacity = displayLensOpacity(spec.lensOpacity);
  const stop = (offset: number, colour: string, opacityFactor: number, colourVar = true) =>
    opts.lensVars
      ? `<stop offset="${offset}" style="stop-color:${colourVar ? `var(--lens-tint, ${colour})` : colour};stop-opacity:calc(var(--lens-o, ${r(lensOpacity)}) * ${opacityFactor})"/>`
      : `<stop offset="${offset}" stop-color="${colour}" stop-opacity="${r(lensOpacity * opacityFactor)}"/>`;
  const defs =
    front.defs +
    (brow !== front ? brow.defs : "") +
    `<linearGradient id="${lensGrad}" x1="0" y1="0" x2="1" y2="1">${stop(0, "#ffffff", 0.6, false)}${stop(0.35, spec.lensTint, 1)}${stop(1, opts.lensVars ? spec.lensTint : tint(spec.lensTint, -0.15), 1)}</linearGradient>`;

  const pad = 3;
  const xs = extents.map((p) => p.x);
  const ys = extents.map((p) => -p.y);
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) + pad - minX;
  const h = Math.max(...ys) + pad - minY;

  const a11y = opts.title
    ? `role="img" aria-labelledby="${id}-title"><title id="${id}-title">${escapeXml(opts.title)}</title>`
    : `aria-hidden="true" focusable="false">`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(minX)} ${r(minY)} ${r(w)} ${r(h)}" ${a11y}<defs>${defs}</defs>${lenses}${body}</svg>`;
}

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
