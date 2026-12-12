import type { Box } from './geometry.ts';

/** Where the moving box may stick: x of vertical lines, y of horizontal lines (edges and centers). */
export interface SnapLines {
  xs: number[];
  ys: number[];
}

/** The correction to apply, and the construction lines it lands on (null on an axis without one). */
export interface SnapResult {
  dx: number;
  dy: number;
  x: number | null;
  y: number | null;
}

/** Left edge, center and right edge; top, center and bottom. */
export function boxLines(box: Box): SnapLines {
  return { xs: [box.x, box.x + box.w / 2, box.x + box.w], ys: [box.y, box.y + box.h / 2, box.y + box.h] };
}

/** Lines of several boxes together. */
export function mergeLines(list: SnapLines[]): SnapLines {
  return { xs: list.flatMap((l) => l.xs), ys: list.flatMap((l) => l.ys) };
}

/**
 * Magnetic construction lines: the edges and center of the moving box stick to the nearest line
 * within tolerance (meters), separately on each axis.
 */
export function snapBox(moving: Box, targets: SnapLines, tolerance: number): SnapResult {
  const own = boxLines(moving);
  const best = (values: number[], lines: number[]) => {
    let found: { shift: number; line: number } | null = null;
    for (const v of values) {
      for (const line of lines) {
        const shift = line - v;
        if (Math.abs(shift) <= tolerance && (!found || Math.abs(shift) < Math.abs(found.shift))) found = { shift, line };
      }
    }
    return found;
  };
  const x = best(own.xs, targets.xs);
  const y = best(own.ys, targets.ys);
  return { dx: x?.shift ?? 0, dy: y?.shift ?? 0, x: x?.line ?? null, y: y?.line ?? null };
}
