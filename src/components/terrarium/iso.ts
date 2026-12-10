/**
 * Single source of truth for the isometric projection used by the terrarium.
 * Every polygon in the scene is derived from `P(x, y, z)` so that all faces
 * share the exact same edges and can never drift apart.
 *
 * World axes: x → front-right, y → front-left, z → up.
 * Screen: the point (0, 0, 0) is the center of the soil surface.
 */
export const S = 80; // pixels per world unit
export const CX = 200;
export const CY = 268;
export const VIEW_W = 400;
export const VIEW_H = 470;

const COS30 = Math.cos(Math.PI / 6);

export type Pt = readonly [number, number];

export const P = (x: number, y: number, z: number): Pt => [
  CX + (x - y) * COS30 * S,
  CY + (x + y) * 0.5 * S - z * S,
];

export const pts = (...list: Pt[]): string =>
  list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

// Half-extents (world units) of the nested boxes.
export const GLASS_A = 1.0;
export const SOIL_A = 0.96;
export const PLINTH_A = 1.1;

// Heights (world units).
export const Z_GLASS_TOP = 2.1;
export const Z_BOTTOM = -0.9; // glass / soil bottom
export const Z_PLINTH_BOTTOM = -1.15;

export function corners(a: number, z: number) {
  return {
    back: P(-a, -a, z),
    right: P(a, -a, z),
    front: P(a, a, z),
    left: P(-a, a, z),
  };
}

export function faceFrontLeft(a: number, zt: number, zb: number): string {
  const t = corners(a, zt);
  const b = corners(a, zb);
  return pts(t.left, t.front, b.front, b.left);
}

export function faceFrontRight(a: number, zt: number, zb: number): string {
  const t = corners(a, zt);
  const b = corners(a, zb);
  return pts(t.front, t.right, b.right, b.front);
}

export function faceBackLeft(a: number, zt: number, zb: number): string {
  const t = corners(a, zt);
  const b = corners(a, zb);
  return pts(t.back, t.left, b.left, b.back);
}

export function faceBackRight(a: number, zt: number, zb: number): string {
  const t = corners(a, zt);
  const b = corners(a, zb);
  return pts(t.back, t.right, b.right, b.back);
}

export function faceTop(a: number, z: number): string {
  const c = corners(a, z);
  return pts(c.back, c.right, c.front, c.left);
}

/** Point on the front-left face (u: 0 = left corner → 1 = front corner). */
export const onFrontLeft = (a: number, u: number, z: number): Pt =>
  P(-a + u * 2 * a, a, z);

/** Point on the front-right face (u: 0 = front corner → 1 = right corner). */
export const onFrontRight = (a: number, u: number, z: number): Pt =>
  P(a, a - u * 2 * a, z);
