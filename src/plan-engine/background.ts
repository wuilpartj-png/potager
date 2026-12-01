import { distance, type Point } from './geometry.ts';

/**
 * A picture placed under the plan (a capture, a scanned plan), from "Plan du verger".
 * Picture coordinates are in pixels; the plan is in meters.
 */
export interface PlacedImage {
  width: number;
  height: number;
  /** Top-left corner, in meters. */
  x: number;
  y: number;
  /** Degrees, clockwise. */
  rotation: number;
  pixelsPerMeter: number;
}

/** A known measure: two points of the picture (pixels) and their real distance (meters). */
export interface ImageReference {
  a: Point;
  b: Point;
  length: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Point of the plan (m) under a pixel of the picture. */
export function imageToWorld(image: PlacedImage, p: Point): Point {
  const r = radians(image.rotation);
  const x = p.x / image.pixelsPerMeter;
  const y = p.y / image.pixelsPerMeter;
  return { x: image.x + x * Math.cos(r) - y * Math.sin(r), y: image.y + x * Math.sin(r) + y * Math.cos(r) };
}

/** Pixel of the picture under a point of the plan (m). */
export function worldToImage(image: PlacedImage, p: Point): Point {
  const r = -radians(image.rotation);
  const dx = p.x - image.x;
  const dy = p.y - image.y;
  return {
    x: (dx * Math.cos(r) - dy * Math.sin(r)) * image.pixelsPerMeter,
    y: (dx * Math.sin(r) + dy * Math.cos(r)) * image.pixelsPerMeter,
  };
}

/** Moves the picture so that its pixel p lies on the plan point w. */
export function placeImage<T extends PlacedImage>(image: T, p: Point, w: Point): T {
  const r = radians(image.rotation);
  const x = p.x / image.pixelsPerMeter;
  const y = p.y / image.pixelsPerMeter;
  return { ...image, x: w.x - (x * Math.cos(r) - y * Math.sin(r)), y: w.y - (x * Math.sin(r) + y * Math.cos(r)) };
}

/**
 * Sets the scale with the known measure: the reference then measures its real length on the
 * plan. Its first point stays where it is.
 */
export function calibrate<T extends PlacedImage>(image: T, reference: ImageReference): T {
  if (!(reference.length > 0)) return image;
  const a = imageToWorld(image, reference.a);
  const measured = distance(a, imageToWorld(image, reference.b));
  if (measured < 1e-9) return image;
  const scaled = { ...image, pixelsPerMeter: (image.pixelsPerMeter * measured) / reference.length };
  return placeImage(scaled, reference.a, a);
}

/** Turns the picture to an angle, around its center. */
export function rotateImage<T extends PlacedImage>(image: T, degrees: number): T {
  const center = { x: image.width / 2, y: image.height / 2 };
  const w = imageToWorld(image, center);
  return placeImage({ ...image, rotation: degrees }, center, w);
}

/**
 * Turns the picture so that the reference becomes horizontal (or vertical): handy when the
 * reference follows a wall or a fence. Its first point stays where it is.
 */
export function alignReference<T extends PlacedImage>(image: T, reference: ImageReference, vertical: boolean): T {
  const a = imageToWorld(image, reference.a);
  const b = imageToWorld(image, reference.b);
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const target = vertical ? (angle >= 0 ? 90 : -90) : Math.abs(angle) <= 90 ? 0 : 180;
  const rotation = ((((image.rotation + target - angle) % 360) + 540) % 360) - 180;
  return placeImage({ ...image, rotation }, reference.a, a);
}

/** First placement: the picture fills 90 % of the width of what is shown. */
export function fitImage(width: number, height: number, view: { x: number; y: number; w: number; h: number }): PlacedImage {
  return {
    width,
    height,
    pixelsPerMeter: width / (view.w * 0.9),
    x: view.x + view.w * 0.05,
    y: view.y + view.h * 0.05,
    rotation: 0,
  };
}
