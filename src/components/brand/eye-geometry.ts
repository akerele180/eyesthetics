/**
 * Where the logo's eyes sit, in the mark's viewBox units (0 0 6144 2372).
 * Circles least-squares fitted to the kit's outlines (14 Dec 2026). At rest the
 * pupils rest against the lower-left of each rim, exactly as in the kit.
 */
export const LENS_R = 617.5;
export const PUPIL_R = 276;
export const EYES = [
  { lens: [1757.7, 1183.3], rest: [1403.3, 1315.5] },
  { lens: [4359.5, 1182.2], rest: [4000.1, 1320.5] },
] as const;
/** How far a pupil's centre may sit from its lens centre: the rest distance, so it rolls around the rim. */
export const PUPIL_REACH = 378;
