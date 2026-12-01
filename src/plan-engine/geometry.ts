/**
 * Plane geometry of the plan, in meters (x to the right, y downward).
 * Taken from the "Plan du verger" app, rewritten in TypeScript. Knows nothing of the garden.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Signed area (shoelace); positive when the points turn clockwise on screen (y downward). */
export function signedArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

export const polygonArea = (points: Point[]): number => Math.abs(signedArea(points));

/** Length of the closed outline. */
export function perimeter(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) sum += distance(points[i]!, points[(i + 1) % points.length]!);
  return sum;
}

export function centroid(points: Point[]): Point {
  const n = points.length || 1;
  return {
    x: points.reduce((s, p) => s + p.x, 0) / n,
    y: points.reduce((s, p) => s + p.y, 0) / n,
  };
}

export function pointInPolygon(p: Point, points: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]!;
    const b = points[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Shortest distance from p to the segment [a, b]. */
export function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Segment [a, b] moved sideways by offset (to the right of a → b on screen when positive, y pointing down). */
export function offsetSegment(a: Point, b: Point, offset: number): [Point, Point] | null {
  const length = distance(a, b);
  if (length < 1e-6) return null;
  const nx = -(b.y - a.y) / length;
  const ny = (b.x - a.x) / length;
  return [
    { x: a.x + nx * offset, y: a.y + ny * offset },
    { x: b.x + nx * offset, y: b.y + ny * offset },
  ];
}

/** Point p turned by degrees (clockwise on screen) around center. */
export function rotatePoint(p: Point, center: Point, degrees: number): Point {
  const r = (degrees * Math.PI) / 180;
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return { x: center.x + dx * Math.cos(r) - dy * Math.sin(r), y: center.y + dx * Math.sin(r) + dy * Math.cos(r) };
}

/** Corners of a rectangle centered on center, width along its x axis, length along its y axis, turned by degrees. */
export function rectangleCorners(center: Point, width: number, length: number, degrees: number): Point[] {
  const w = width / 2;
  const l = length / 2;
  return [
    { x: center.x - w, y: center.y - l },
    { x: center.x + w, y: center.y - l },
    { x: center.x + w, y: center.y + l },
    { x: center.x - w, y: center.y + l },
  ].map((p) => rotatePoint(p, center, degrees));
}

/** Smallest box holding all the points; null when there is none. */
export function boundsOf(points: Point[]): Box | null {
  if (!points.length) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/**
 * Gives the side i → i+1 of a closed outline its measured length: the corner i+1 moves
 * along the side, and the following corners move with it ("les coins suivent"), so the
 * sides already measured keep their length. The closing side (last → first) only moves
 * the first corner. Entering the sides in order, the closing side takes up the gap.
 */
export function setSideLength(points: Point[], side: number, length: number): Point[] {
  const n = points.length;
  if (n < 2 || length <= 0 || side < 0 || side >= n) return points;
  const a = points[side]!;
  const b = points[(side + 1) % n]!;
  const current = distance(a, b);
  if (current < 1e-9) return points;
  const dx = ((b.x - a.x) / current) * (length - current);
  const dy = ((b.y - a.y) / current) * (length - current);
  const moves = (i: number) => (side === n - 1 ? i === 0 : i > side);
  return points.map((p, i) => (moves(i) ? { x: p.x + dx, y: p.y + dy } : p));
}

/** Rounds to the step (0.5 m by default): the snapping of the plan. */
export const snap = (value: number, step = 0.5): number => Number((Math.round(value / step) * step).toFixed(6));

/** Name of a corner: A, B… Z, then A2, B2… */
export function cornerName(index: number): string {
  const round = Math.floor(index / 26);
  return String.fromCharCode(65 + (index % 26)) + (round ? String(round + 1) : '');
}

/** The nearest of the candidates within tolerance (meters), or else the point rounded to step. */
export function snapToPoints(p: Point, candidates: Point[], tolerance: number, step: number): Point {
  let best: Point | null = null;
  let bestDistance = tolerance;
  for (const c of candidates) {
    const d = distance(p, c);
    if (d < bestDistance) {
      best = c;
      bestDistance = d;
    }
  }
  return best ? { x: best.x, y: best.y } : { x: snap(p.x, step), y: snap(p.y, step) };
}

/** True when two convex polygons overlap (separating axis test; touching edges do not count). */
export function convexPolygonsOverlap(p: Point[], q: Point[]): boolean {
  for (const polygon of [p, q]) {
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i]!;
      const b = polygon[(i + 1) % polygon.length]!;
      const axis = { x: -(b.y - a.y), y: b.x - a.x };
      const project = (points: Point[]) => points.map((c) => c.x * axis.x + c.y * axis.y);
      const pp = project(p);
      const qq = project(q);
      const gap = 1e-9 * Math.hypot(axis.x, axis.y);
      if (Math.max(...pp) <= Math.min(...qq) + gap || Math.max(...qq) <= Math.min(...pp) + gap) return false;
    }
  }
  return true;
}
