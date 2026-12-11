import * as THREE from "three";

import type { FrameMaterial, FrameShape, FrameSpec } from "./frames/catalogue";

/**
 * Builds a parametric glasses frame from a FrameSpec, in millimetres.
 *
 * Conventions (a future .glb model must follow the same ones):
 * - x to the wearer's left (image right when not mirrored), y up, z towards
 *   the camera; temples run back along -z
 * - origin midway between the lens centres, at the lens box centre height,
 *   on the front plane of the frame
 */

const OUTLINE_POINTS = 128;

type Pt = THREE.Vector2;

/** sign(v) * |v|^p */
const spow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;

/**
 * Lens outline for the wearer's left lens (outer edge at +x), counter-clockwise,
 * scaled to exactly A x B and centred on its bounding box.
 */
function lensOutline(shape: FrameShape, A: number, B: number): Pt[] {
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
    pts.push(new THREE.Vector2(x, y));
  }

  // Normalise to exactly A x B, centred on the bounding box.
  const box = new THREE.Box2().setFromPoints(pts);
  const size = box.getSize(new THREE.Vector2());
  const centre = box.getCenter(new THREE.Vector2());
  return pts.map(
    (p) => new THREE.Vector2(((p.x - centre.x) / size.x) * A, ((p.y - centre.y) / size.y) * B),
  );
}

/** Offsets a closed counter-clockwise outline outward by d (mm). */
function offsetOutline(pts: Pt[], d: number): Pt[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    return new THREE.Vector2(p.x + (ty / len) * d, p.y + (-tx / len) * d);
  });
}

/** Mirrors an outline to the other side, keeping it counter-clockwise. */
function mirrorX(pts: Pt[]): Pt[] {
  return pts.map((p) => new THREE.Vector2(-p.x, p.y)).reverse();
}

/** x of the outline's edge at height y, on the outer (dir 1) or inner (dir -1) side. */
function edgeXAt(pts: Pt[], y: number, dir: 1 | -1) {
  let best: Pt | null = null;
  for (const p of pts) {
    if (Math.sign(p.x) !== dir) continue;
    if (!best || Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
  }
  return best?.x ?? 0;
}

// --- Materials -----------------------------------------------------------------

/** Small seeded PRNG so the tortoiseshell pattern is the same every time. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tortoiseCanvas(base: string, spots: string) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(7);
  const blob = (color: string, alpha: number, rMin: number, rMax: number) => {
    const x = rand() * size;
    const y = rand() * size;
    const r = rMin + rand() * (rMax - rMin);
    // Draw wrapped copies so the texture tiles seamlessly.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, color);
        g.addColorStop(1, "transparent");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r * 1.4, r, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  for (let i = 0; i < 40; i++) blob("#c8873a", 0.35, 10, 34); // amber glints
  for (let i = 0; i < 70; i++) blob(spots, 0.75, 6, 26); // dark spots
  ctx.globalAlpha = 1;
  return canvas;
}

type Disposable = { dispose: () => void };

/** How strongly each material reflects the studio environment. */
const ENV_INTENSITY: Record<FrameMaterial["kind"], number> = {
  acetate: 0.3,
  tortoise: 0.35,
  crystal: 0.6,
  metal: 1,
};

function makeMaterial(
  m: FrameMaterial,
  track: Disposable[],
  env: THREE.Texture | null,
  uvScale = 1 / 30,
) {
  let mat: THREE.MeshStandardMaterial;
  switch (m.kind) {
    case "acetate":
      mat = new THREE.MeshPhysicalMaterial({
        color: m.color,
        roughness: 0.35,
        clearcoat: 0.5,
        clearcoatRoughness: 0.2,
      });
      break;
    case "tortoise": {
      const tex = new THREE.CanvasTexture(tortoiseCanvas(m.base, m.spots));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(uvScale, uvScale);
      track.push(tex);
      mat = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      });
      break;
    }
    case "crystal":
      mat = new THREE.MeshPhysicalMaterial({
        color: m.color,
        roughness: 0.12,
        clearcoat: 0.6,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      });
      break;
    case "metal":
      mat = new THREE.MeshStandardMaterial({
        color: m.color,
        metalness: 1,
        roughness: 0.28,
      });
      break;
  }
  mat.envMap = env;
  mat.envMapIntensity = ENV_INTENSITY[m.kind];
  track.push(mat);
  return mat;
}

// --- Builder -------------------------------------------------------------------

/**
 * @param env pre-filtered environment map for reflections (materials get their
 * own envMap so each can set its strength; scene.environment would override it).
 */
export function createFrame(spec: FrameSpec, env: THREE.Texture | null = null) {
  const {
    shape,
    lensWidth: A,
    bridge: DBL,
    templeLength,
    lensHeight: B,
    rimWidth: RIM,
    rimDepth: DEPTH,
  } = spec;
  const isMetal = spec.material.kind === "metal";
  const isBrowline = shape === "browline";
  const track: Disposable[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => {
    track.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = `frame-${spec.id}`;

  const frontMat = makeMaterial(spec.material, track, env);
  const browMat = spec.browMaterial ? makeMaterial(spec.browMaterial, track, env) : frontMat;
  // Temples use box/cylinder UVs (0..1), so patterns need a different scale.
  const templeMat = isMetal
    ? frontMat
    : makeMaterial(spec.browMaterial ?? spec.material, track, env, 1 / 4);
  const tipMat = isMetal
    ? makeMaterial(spec.browMaterial ?? { kind: "acetate", color: "#1b1917" }, track, env)
    : templeMat;
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: spec.lensTint,
    transparent: true,
    opacity: spec.lensOpacity,
    roughness: 0.04,
    metalness: 0,
    envMap: env,
    envMapIntensity: 0.6,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  track.push(lensMat);
  const padMat = new THREE.MeshPhysicalMaterial({
    color: "#f2efe9",
    transparent: true,
    opacity: 0.3,
    roughness: 0.3,
    depthWrite: false,
  });
  track.push(padMat);

  const outlineLeft = lensOutline(shape, A, B);
  const lensCentreX = DBL / 2 + A / 2;
  const bevel = isMetal
    ? { bevelThickness: DEPTH * 0.35, bevelSize: RIM * 0.35, bevelSegments: 3 }
    : { bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 2 };
  const hingeY = shape === "cat-eye" ? B * 0.32 : shape === "aviator" ? B * 0.3 : B * 0.25;
  const browWidth = 6;

  const sides: { side: 1 | -1; node: THREE.Group }[] = [];

  for (const side of [1, -1] as const) {
    const outline = side === 1 ? outlineLeft : mirrorX(outlineLeft);
    const node = new THREE.Group();
    node.position.x = side * lensCentreX;
    node.rotation.y = side * THREE.MathUtils.degToRad(spec.wrap);
    group.add(node);
    sides.push({ side, node });

    // Rim
    const rimShape = new THREE.Shape(offsetOutline(outline, RIM));
    rimShape.holes.push(new THREE.Path(outline));
    const rimGeo = geo(
      new THREE.ExtrudeGeometry(rimShape, { depth: DEPTH, bevelEnabled: true, ...bevel }),
    );
    rimGeo.translate(0, 0, -DEPTH / 2);
    node.add(new THREE.Mesh(rimGeo, frontMat));

    // Lens
    const lens = new THREE.Mesh(geo(new THREE.ShapeGeometry(new THREE.Shape(outline))), lensMat);
    lens.renderOrder = 1;
    node.add(lens);

    // Browline: thick acetate bar over the top of the thin metal rim.
    if (isBrowline) {
      const cut = B * 0.04;
      const inner = outline.filter((p) => p.y > cut);
      const outer = offsetOutline(outline, browWidth).filter((p) => p.y > cut);
      // On a CCW outline both runs go right-to-left across the top, so the
      // outer run plus the reversed inner run is a closed CCW band.
      const browShape = new THREE.Shape([...outer, ...inner.reverse()]);
      const browGeo = geo(
        new THREE.ExtrudeGeometry(browShape, {
          depth: 5,
          bevelEnabled: true,
          bevelThickness: 0.6,
          bevelSize: 0.5,
          bevelSegments: 2,
        }),
      );
      browGeo.translate(0, 0, -2);
      node.add(new THREE.Mesh(browGeo, browMat));
    }

    // End piece at the outer edge, where the temple hinges.
    const outerEdge =
      (side === 1 ? 1 : -1) *
      (edgeXAt(outlineLeft, hingeY, 1) + (isBrowline ? browWidth : RIM));
    const endPiece = new THREE.Mesh(
      geo(new THREE.BoxGeometry(4, isMetal && !isBrowline ? 3 : 6, DEPTH + 2)),
      isBrowline ? browMat : frontMat,
    );
    endPiece.position.set(outerEdge + side * 1.5, hingeY, -1);
    node.add(endPiece);
    node.userData.hingeLocal = new THREE.Vector3(outerEdge + side * 2.5, hingeY, -DEPTH / 2 - 1);

    // Nose pads on metal frames.
    if (isMetal) {
      const pad = new THREE.Mesh(geo(new THREE.SphereGeometry(1, 12, 8)), padMat);
      pad.scale.set(2.5, 4.5, 1);
      pad.position.set(-side * (A / 2 - 5), -B * 0.12, -7);
      pad.rotation.y = side * THREE.MathUtils.degToRad(-35);
      node.add(pad);
    }
  }

  // Bridge(s) between the inner rim edges, in frame coordinates.
  const innerPoint = (side: 1 | -1, y: number) => {
    const node = sides.find((s) => s.side === side)!.node;
    node.updateMatrix();
    const x = side * (edgeXAt(outlineLeft, y, -1) - RIM / 2);
    return new THREE.Vector3(x, y, 0).applyMatrix4(node.matrix);
  };
  const addBridge = (y: number, arch: number, radius: number, mat: THREE.Material) => {
    const a = innerPoint(1, y);
    const b = innerPoint(-1, y);
    const curve = new THREE.QuadraticBezierCurve3(
      a,
      new THREE.Vector3(0, y + arch, Math.max(a.z, b.z) + 1),
      b,
    );
    group.add(new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 20, radius, 10, false)), mat));
  };
  if (isMetal && !isBrowline) {
    addBridge(B * 0.12, 3, 0.9, frontMat);
    if (shape === "aviator") addBridge(B * 0.42, 0.5, 0.9, frontMat); // top bar
  } else if (isBrowline) {
    addBridge(B * 0.32, 2, 2.2, browMat);
    addBridge(B * 0.05, 3, 0.8, frontMat);
  } else {
    addBridge(B * 0.18, 4, Math.min(2.4, DEPTH * 0.45), frontMat);
  }

  // Temples: straight section, then a downward bend behind the ear.
  const straight = templeLength * 0.78;
  const bent = templeLength - straight;
  const thin = isMetal && !isBrowline;
  const straightGeo = geo(
    thin
      ? new THREE.CylinderGeometry(0.75, 0.75, straight, 8)
      : new THREE.BoxGeometry(2.6, 4.5, straight),
  );
  if (thin) straightGeo.rotateX(Math.PI / 2);
  straightGeo.translate(0, 0, -straight / 2);
  const tipGeo = geo(
    thin
      ? new THREE.CylinderGeometry(1.5, 1.2, bent, 10)
      : new THREE.BoxGeometry(2.4, 3.6, bent),
  );
  if (thin) tipGeo.rotateX(Math.PI / 2);
  tipGeo.translate(0, 0, -bent / 2);

  for (const { side, node } of sides) {
    const hinge = (node.userData.hingeLocal as THREE.Vector3).clone().applyMatrix4(node.matrix);
    const temple = new THREE.Group();
    temple.position.copy(hinge);
    temple.rotation.y = side * THREE.MathUtils.degToRad(-3); // slight outward splay
    temple.add(new THREE.Mesh(straightGeo, isBrowline ? browMat : templeMat));
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.z = -straight;
    tip.rotation.x = THREE.MathUtils.degToRad(-22);
    temple.add(tip);
    group.add(temple);
  }

  return {
    object: group,
    dispose: () => track.forEach((d) => d.dispose()),
  };
}

