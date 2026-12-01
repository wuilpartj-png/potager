import { describe, expect, it } from 'vitest';
import {
  boundsOf,
  centroid,
  distance,
  offsetSegment,
  perimeter,
  pointInPolygon,
  polygonArea,
  rectangleCorners,
  rotatePoint,
  segmentDistance,
  setSideLength,
  snap,
  snapToPoints,
} from './geometry.ts';

const square = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];

const close = (value: number) => expect.closeTo(value, 6);

describe('plan geometry', () => {
  it('measures a polygon', () => {
    expect(polygonArea(square)).toBe(100);
    expect(perimeter(square)).toBe(40);
    expect(centroid(square)).toEqual({ x: 5, y: 5 });
    expect(boundsOf(square)).toEqual({ x: 0, y: 0, w: 10, h: 10 });
    expect(boundsOf([])).toBeNull();
  });

  it('tells whether a point is inside, and how far it is from a side', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(pointInPolygon({ x: 12, y: 5 }, square)).toBe(false);
    expect(segmentDistance({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3);
    expect(segmentDistance({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5);
  });

  it('turns points and rectangles clockwise on screen', () => {
    const p = rotatePoint({ x: 1, y: 0 }, { x: 0, y: 0 }, 90);
    expect(p).toEqual({ x: close(0), y: close(1) });
    const corners = rectangleCorners({ x: 0, y: 0 }, 2, 4, 90);
    expect(corners[0]).toEqual({ x: close(2), y: close(-1) });
    expect(distance(corners[0]!, corners[1]!)).toBeCloseTo(2);
    expect(distance(corners[1]!, corners[2]!)).toBeCloseTo(4);
  });

  it('moves a segment sideways for a dimension line', () => {
    expect(offsetSegment({ x: 0, y: 0 }, { x: 10, y: 0 }, 1)).toEqual([
      { x: close(0), y: 1 },
      { x: close(10), y: 1 },
    ]);
    expect(offsetSegment({ x: 1, y: 1 }, { x: 1, y: 1 }, 1)).toBeNull();
  });

  it('gives a side its measured length: the next corners follow', () => {
    const measured = setSideLength(square, 0, 12);
    expect(measured[1]).toEqual({ x: 12, y: 0 });
    expect(measured[2]).toEqual({ x: 12, y: 10 });
    expect(measured[3]).toEqual({ x: 2, y: 10 });
    // The next sides keep their length; the closing side D → A takes up the gap.
    expect(distance(measured[1]!, measured[2]!)).toBe(10);
    expect(distance(measured[2]!, measured[3]!)).toBe(10);

    const closing = setSideLength(square, 3, 12); // D → A: only A moves
    expect(closing[0]).toEqual({ x: 0, y: -2 });
    expect(closing.slice(1)).toEqual(square.slice(1));
  });

  it('snaps to half a meter', () => {
    expect(snap(3.26)).toBe(3.5);
    expect(snap(3.24)).toBe(3);
    expect(snap(3.26, 0.1)).toBeCloseTo(3.3);
  });
  it('snaps to the nearest object point, or else to the grid', () => {
    const corners = [{ x: 2, y: 2 }, { x: 10, y: 0 }];
    expect(snapToPoints({ x: 2.3, y: 1.8 }, corners, 0.5, 0.1)).toEqual({ x: 2, y: 2 });
    expect(snapToPoints({ x: 5.04, y: 5.06 }, corners, 0.5, 0.1)).toEqual({ x: 5, y: close(5.1) });
  });
});
