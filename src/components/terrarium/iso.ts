/**
 * Single source of truth for the isometric projection used by the terrarium.
 * Every polygon in the scene is derived from `P(x, y, z)` so that all faces
 * share the exact same edges and can never drift apart.
 *
 * World axes: x → front-right, y → front-left, z → up.
 * Screen: (0, 0, 0) is the center of the soil surface.
 */
export const S = 80; // pixels per world unit
export const CX = 200;
export const CY = 228;
export const VIEW_W = 400;
export const VIEW_H = 440;

const COS30 = Math.cos(Math.PI / 6);

export type Pt = readonly [number, number];

export const P = (x: number, y: number, z: number): Pt => [
  CX + (x - y) * COS30 * S,
  CY + (x + y) * 0.5 * S - z * S,
];

export const pts = (...list: Pt[]): string =>
  list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

// Half-extents (world units) for the tapered terracotta ceramic pot.
export const RIM_A = 1.15; // outer top rim lip
export const BODY_TOP_A = 1.06; // upper pot body under the lip
export const BODY_BOT_A = 0.88; // tapered pot base
export const SOIL_A = 0.96; // inner soil opening

// Heights (world units).
export const Z_RIM_TOP = 0.12;
export const Z_SOIL_TOP = 0.0;
export const Z_RIM_BOT = -0.14;
export const Z_BOTTOM = -1.16;

export function corners(a: number, z: number) {
  return {
    back: P(-a, -a, z),
    right: P(a, -a, z),
    front: P(a, a, z),
    left: P(-a, a, z),
  };
}

export function faceTop(a: number, z: number): string {
  const c = corners(a, z);
  return pts(c.back, c.right, c.front, c.left);
}

/** Tapered front-left face connecting half-extent `aTop` at `zTop` to `aBot` at `zBot`. */
export function taperedFrontLeft(
  aTop: number,
  zTop: number,
  aBot: number,
  zBot: number
): string {
  const t = corners(aTop, zTop);
  const b = corners(aBot, zBot);
  return pts(t.left, t.front, b.front, b.left);
}

/** Tapered front-right face connecting half-extent `aTop` at `zTop` to `aBot` at `zBot`. */
export function taperedFrontRight(
  aTop: number,
  zTop: number,
  aBot: number,
  zBot: number
): string {
  const t = corners(aTop, zTop);
  const b = corners(aBot, zBot);
  return pts(t.front, t.right, b.right, b.front);
}
