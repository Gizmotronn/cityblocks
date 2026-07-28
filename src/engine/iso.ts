/**
 * Isometric projection + color helpers for the SVG renderer.
 *
 * Grid space: gx grows to the screen's lower-right, gy to the lower-left.
 * z is in "height units" (1 hu ≈ one building floor).
 */

export const TILE_W = 64; // full diamond width of one cell
export const TILE_H = 32; // full diamond height of one cell
export const HU = 21; // pixels per height unit

export interface Pt {
  x: number;
  y: number;
}

export function iso(gx: number, gy: number, z = 0): Pt {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2) - z * HU,
  };
}

export function pts(list: Pt[]): string {
  return list.map((p) => `${round1(p.x)},${round1(p.y)}`).join(' ');
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Polygon SVG element from grid-space corners. */
export function poly(
  corners: Array<[number, number, number]>,
  fill: string,
  extra = ''
): string {
  const p = corners.map(([gx, gy, z]) => iso(gx, gy, z));
  return `<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`;
}

// ---------------------------------------------------------------------------
// Color math (hex in, hex out)
// ---------------------------------------------------------------------------

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Multiply lightness (factor < 1 darkens, > 1 lightens toward white). */
export function shade(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (factor <= 1) return rgbToHex(r * factor, g * factor, b * factor);
  const t = factor - 1;
  return rgbToHex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
}

/** Mix two hex colors; t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

/** Convex hull of 2D points (Andrew's monotone chain). Used for cast-shadow silhouettes. */
export function convexHull(points: Array<[number, number]>): Array<[number, number]> {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length <= 2) return sorted;
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Array<[number, number]> = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

// Standard face shading: light comes from the upper-left.
export const FACE_TOP = 1.0;
export const FACE_LEFT = 0.84; // face toward +y (front-left)
export const FACE_RIGHT = 0.66; // face toward +x (front-right)

/**
 * Draw an extruded box on the grid.
 * Returns the three visible faces (top, front-left, front-right).
 */
export function box(
  x: number,
  y: number,
  w: number,
  d: number,
  z0: number,
  z1: number,
  color: string,
  mood: (c: string) => string = (c) => c
): string {
  const top = poly(
    [
      [x, y, z1],
      [x + w, y, z1],
      [x + w, y + d, z1],
      [x, y + d, z1],
    ],
    mood(shade(color, FACE_TOP))
  );
  const left = poly(
    [
      [x, y + d, z1],
      [x + w, y + d, z1],
      [x + w, y + d, z0],
      [x, y + d, z0],
    ],
    mood(shade(color, FACE_LEFT))
  );
  const right = poly(
    [
      [x + w, y, z1],
      [x + w, y + d, z1],
      [x + w, y + d, z0],
      [x + w, y, z0],
    ],
    mood(shade(color, FACE_RIGHT))
  );
  return top + left + right;
}
