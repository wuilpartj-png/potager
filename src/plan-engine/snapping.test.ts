import { describe, expect, it } from 'vitest';
import { boxLines, mergeLines, snapBox } from './snapping.ts';

describe('magnetic construction lines', () => {
  const house = boxLines({ x: 10, y: 5, w: 10, h: 8 });

  it('sticks the left edge to the edge of another object within the tolerance', () => {
    const result = snapBox({ x: 10.15, y: 30, w: 2, h: 2 }, house, 0.3);
    expect(result.dx).toBeCloseTo(-0.15);
    expect(result.x).toBe(10);
    expect(result.dy).toBe(0);
    expect(result.y).toBeNull();
  });

  it('aligns centers, and takes the nearest line on each axis', () => {
    const result = snapBox({ x: 13.9, y: 8.1, w: 2, h: 2 }, house, 0.3);
    expect(result.x).toBe(15); // center 14.9 → 15
    expect(result.y).toBe(9); // center 9.1 → 9
  });

  it('does nothing beyond the tolerance', () => {
    expect(snapBox({ x: 11, y: 30, w: 2.5, h: 2 }, house, 0.3)).toEqual({ dx: 0, dy: 0, x: null, y: null });
  });

  it('merges the lines of several objects', () => {
    expect(mergeLines([house, boxLines({ x: 0, y: 0, w: 1, h: 1 })]).xs).toHaveLength(6);
  });
});
