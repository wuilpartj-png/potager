import { describe, expect, it } from 'vitest';
import { fitBox, gridStep, pan, scaleBarLength, screenToWorld, zoomAt } from './view.ts';

const screen = { width: 800, height: 400 };

describe('plan view', () => {
  it('converts a screen position to meters', () => {
    const view = { x: 10, y: 20, w: 80, h: 40 };
    expect(screenToWorld(view, screen, 400, 200)).toEqual({ x: 50, y: 40 });
  });

  it('zooms around the pointer and pans with a drag', () => {
    const view = { x: 0, y: 0, w: 80, h: 40 };
    const closer = zoomAt(view, { x: 40, y: 20 }, 0.5);
    expect(closer).toEqual({ x: 20, y: 10, w: 40, h: 20 });
    expect(pan(view, screen, 100, -50)).toEqual({ x: -10, y: 5, w: 80, h: 40 });
  });

  it('fits a box with a margin, keeping the screen proportions', () => {
    const view = fitBox({ x: 0, y: 0, w: 20, h: 10 }, screen);
    expect(view.w / view.h).toBeCloseTo(2);
    expect(view.x).toBeLessThan(0);
    expect(view.x + view.w).toBeGreaterThan(20);
    expect(view.x + view.w / 2).toBeCloseTo(10);
  });

  it('chooses a round scale bar and a readable grid', () => {
    const view = { x: 0, y: 0, w: 80, h: 40 }; // 0.1 m per pixel
    expect(scaleBarLength(view, screen)).toEqual({ meters: 10, pixels: 100 });
    expect(gridStep(view, screen)).toBe(5);
  });
});
