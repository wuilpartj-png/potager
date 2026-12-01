import { describe, expect, it } from 'vitest';
import { alignReference, calibrate, fitImage, imageToWorld, rotateImage, worldToImage, type PlacedImage } from './background.ts';
import { distance } from './geometry.ts';

const image: PlacedImage = { width: 1000, height: 800, x: 5, y: 10, rotation: 30, pixelsPerMeter: 20 };
const close = (value: number) => expect.closeTo(value, 6);

describe('background picture', () => {
  it('goes from pixels to meters and back', () => {
    const p = { x: 340, y: 120 };
    expect(worldToImage(image, imageToWorld(image, p))).toEqual({ x: close(340), y: close(120) });
    expect(imageToWorld({ ...image, rotation: 0 }, { x: 200, y: 0 })).toEqual({ x: 15, y: 10 });
  });

  it('sets the scale with a known measure, keeping its first point in place', () => {
    const reference = { a: { x: 100, y: 100 }, b: { x: 300, y: 100 }, length: 6.4 };
    const before = imageToWorld(image, reference.a);
    const scaled = calibrate(image, reference);
    expect(distance(imageToWorld(scaled, reference.a), imageToWorld(scaled, reference.b))).toBeCloseTo(6.4);
    expect(imageToWorld(scaled, reference.a)).toEqual({ x: close(before.x), y: close(before.y) });
    expect(scaled.pixelsPerMeter).toBeCloseTo(200 / 6.4);
  });

  it('turns around its center, and can make the reference horizontal', () => {
    const center = { x: 500, y: 400 };
    const turned = rotateImage(image, -15);
    expect(turned.rotation).toBe(-15);
    expect(imageToWorld(turned, center)).toEqual({
      x: close(imageToWorld(image, center).x),
      y: close(imageToWorld(image, center).y),
    });

    const reference = { a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, length: 5 };
    const aligned = alignReference(image, reference, false);
    const a = imageToWorld(aligned, reference.a);
    const b = imageToWorld(aligned, reference.b);
    expect(b.y - a.y).toBeCloseTo(0);
  });

  it('fills 90 % of the view when first placed', () => {
    const placed = fitImage(900, 600, { x: 0, y: 0, w: 50, h: 40 });
    expect(placed.pixelsPerMeter).toBe(20);
    expect(imageToWorld(placed, { x: 900, y: 0 }).x).toBeCloseTo(47.5);
  });
});
