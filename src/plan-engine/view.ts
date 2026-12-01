import type { Box, Point } from './geometry.ts';

/**
 * The part of the plan shown on screen: an SVG viewBox in meters.
 * Pure functions; the canvas (PlanCanvas.tsx) keeps the current view.
 */
export type View = Box;

/** Screen size of the canvas, in CSS pixels. */
export interface ScreenSize {
  width: number;
  height: number;
}

/** Meters per screen pixel. */
export function metersPerPixel(view: View, screen: ScreenSize): number {
  return screen.width > 0 ? view.w / screen.width : 0.1;
}

/** Same width, height adjusted to the screen proportions. */
export function fitAspect(view: View, screen: ScreenSize): View {
  if (screen.width <= 0 || screen.height <= 0) return view;
  return { ...view, h: (view.w * screen.height) / screen.width };
}

/** Point of the plan under a screen position (relative to the canvas top-left corner). */
export function screenToWorld(view: View, screen: ScreenSize, sx: number, sy: number): Point {
  const k = metersPerPixel(view, screen);
  return { x: view.x + sx * k, y: view.y + sy * k };
}

/** Zooms by factor (< 1 closer, > 1 farther), keeping the point p still on screen. */
export function zoomAt(view: View, p: Point, factor: number): View {
  return {
    x: p.x - (p.x - view.x) * factor,
    y: p.y - (p.y - view.y) * factor,
    w: view.w * factor,
    h: view.h * factor,
  };
}

/** Moves the view by a screen drag of (dx, dy) pixels. */
export function pan(view: View, screen: ScreenSize, dx: number, dy: number): View {
  const k = metersPerPixel(view, screen);
  return { ...view, x: view.x - dx * k, y: view.y - dy * k };
}

/** View showing the whole box with a margin; a 50 × 35 m field when there is nothing yet. */
export function fitBox(box: Box | null, screen: ScreenSize): View {
  const b = box ?? { x: 0, y: 0, w: 50, h: 35 };
  const margin = Math.max(b.w, b.h) * 0.08 + 2;
  const bw = Math.max(b.w, 1) + 2 * margin;
  const bh = Math.max(b.h, 1) + 2 * margin;
  const ratio = screen.width > 0 && screen.height > 0 ? screen.width / screen.height : 1.5;
  const w = Math.max(bw, bh * ratio);
  const h = w / ratio;
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
}

/** Length of the scale bar: a round number of meters about minPixels long on screen. */
export function scaleBarLength(view: View, screen: ScreenSize, minPixels = 70): { meters: number; pixels: number } {
  const k = metersPerPixel(view, screen);
  const meters = [0.5, 1, 2, 5, 10, 20, 50, 100].find((m) => m / k >= minPixels) ?? 100;
  return { meters, pixels: meters / k };
}

/** Grid step in meters, so that lines are not too close on screen. */
export function gridStep(view: View, screen: ScreenSize): number {
  const k = metersPerPixel(view, screen);
  return k > 0.25 ? 10 : k > 0.08 ? 5 : 1;
}
