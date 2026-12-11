import * as THREE from "three";

/**
 * Frame size marking "A-DBL-T" in mm: lens width, bridge (distance between
 * lenses) and temple length. 50-18-140 is the prototype placeholder.
 */
export type FrameSize = {
  lensWidth: number;
  bridge: number;
  templeLength: number;
  /** Lens (B) height. Not part of the marking. */
  lensHeight: number;
};

export const PLACEHOLDER_FRAME: FrameSize = {
  lensWidth: 50,
  bridge: 18,
  templeLength: 140,
  lensHeight: 40,
};

/** Rim thickness around the lens, seen from the front (mm). */
const RIM = 3.5;
/** Front depth, front to back (mm). */
const FRONT_DEPTH = 4;
const CORNER_RADIUS = 12;

function roundedRect<T extends THREE.Path>(shape: T, w: number, h: number, r: number): T {
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + rr, y);
  shape.lineTo(x + w - rr, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + rr);
  shape.lineTo(x + w, y + h - rr);
  shape.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  shape.lineTo(x + rr, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - rr);
  shape.lineTo(x, y + rr);
  shape.quadraticCurveTo(x, y, x + rr, y);
  return shape;
}

/**
 * Builds the placeholder glasses in millimetres.
 *
 * Local axes: x to the wearer's left (image right when not mirrored), y up,
 * z towards the camera. The origin is midway between the lens centres, so it
 * can sit on the midpoint between the pupils. Temples run back along -z.
 */
export function createPlaceholderFrame(size: FrameSize = PLACEHOLDER_FRAME) {
  const { lensWidth: A, bridge: DBL, templeLength, lensHeight: B } = size;
  const group = new THREE.Group();
  group.name = "placeholder-frame";

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x2b2420,
    roughness: 0.35,
    metalness: 0.05,
  });
  const lensMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd9e4ea,
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const lensCentreX = DBL / 2 + A / 2;

  // Rims: outer rounded rect with a lens-sized hole, extruded for depth.
  const rimShape = roundedRect(
    new THREE.Shape(),
    A + RIM * 2,
    B + RIM * 2,
    CORNER_RADIUS + RIM,
  );
  rimShape.holes.push(roundedRect(new THREE.Path(), A, B, CORNER_RADIUS));
  const rimGeometry = new THREE.ExtrudeGeometry(rimShape, {
    depth: FRONT_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.6,
    bevelSize: 0.6,
    bevelSegments: 2,
    curveSegments: 16,
  });
  rimGeometry.translate(0, 0, -FRONT_DEPTH / 2);

  const lensGeometry = new THREE.ShapeGeometry(
    roundedRect(new THREE.Shape(), A, B, CORNER_RADIUS),
    16,
  );

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(rimGeometry, frameMaterial);
    rim.position.x = side * lensCentreX;
    group.add(rim);

    const lens = new THREE.Mesh(lensGeometry, lensMaterial);
    lens.position.set(side * lensCentreX, 0, 0);
    lens.renderOrder = 1;
    group.add(lens);
  }

  // Bridge: a shallow arch joining the inner rims, slightly above centre.
  const bridgeY = B * 0.18;
  const bridgeCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-DBL / 2 - RIM / 2, bridgeY, 0),
    new THREE.Vector3(0, bridgeY + 5, 1),
    new THREE.Vector3(DBL / 2 + RIM / 2, bridgeY, 0),
  );
  const bridgeGeometry = new THREE.TubeGeometry(bridgeCurve, 16, 1.8, 10, false);
  group.add(new THREE.Mesh(bridgeGeometry, frameMaterial));

  // End pieces and temples, hinged at the outer edge of each rim.
  const outerX = DBL / 2 + A + RIM;
  const hingeY = B / 2 - 7;
  const endPieceGeometry = new THREE.BoxGeometry(4, 6, FRONT_DEPTH + 2);
  const straightLength = templeLength * 0.78;
  const bentLength = templeLength - straightLength;
  const templeStraightGeometry = new THREE.BoxGeometry(2.5, 4, straightLength);
  templeStraightGeometry.translate(0, 0, -straightLength / 2);
  const templeBentGeometry = new THREE.BoxGeometry(2.5, 3.5, bentLength);
  templeBentGeometry.translate(0, 0, -bentLength / 2);

  for (const side of [-1, 1]) {
    const endPiece = new THREE.Mesh(endPieceGeometry, frameMaterial);
    endPiece.position.set(side * (outerX + 1.5), hingeY, -1);
    group.add(endPiece);

    const temple = new THREE.Group();
    temple.position.set(side * (outerX + 2), hingeY, -FRONT_DEPTH / 2 - 1);
    // Slight outward splay to clear the side of the head.
    temple.rotation.y = side * THREE.MathUtils.degToRad(-4);
    temple.add(new THREE.Mesh(templeStraightGeometry, frameMaterial));

    const tip = new THREE.Mesh(templeBentGeometry, frameMaterial);
    tip.position.z = -straightLength;
    tip.rotation.x = THREE.MathUtils.degToRad(-25); // curves down behind the ear
    temple.add(tip);
    group.add(temple);
  }

  const dispose = () => {
    for (const g of [
      rimGeometry,
      lensGeometry,
      bridgeGeometry,
      endPieceGeometry,
      templeStraightGeometry,
      templeBentGeometry,
    ]) {
      g.dispose();
    }
    frameMaterial.dispose();
    lensMaterial.dispose();
  };

  return { object: group, dispose };
}
