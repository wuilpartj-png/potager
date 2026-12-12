import type { Bed, BedGrid, BedShare, Id, IsoDate, Planting, Point, Species } from './model.ts';
import { inPlaceOn } from './rotation.ts';

/**
 * Places of the plants on a bed (lot P2). Rows run along the length of the bed and sit side by
 * side across its width; the grid is centered on the bed. Pure functions, in meters on the bed
 * (its own frame, before rotation) unless said otherwise.
 */

/** Spacing used when the species gives none, in centimeters. */
export const DEFAULT_SPACING = 30;
/** Most places on a bed: keeps the plan light. */
export const MAX_SLOTS = 400;

export function slotCount(grid: BedGrid): number {
  return grid.rows * grid.perRow;
}

/** Rows and plants per row that fit on the bed with this spacing (at least one of each). */
export function fitGrid(bed: Pick<Bed, 'width' | 'length'>, rowSpacing: number, plantSpacing: number): BedGrid {
  const rows = Math.max(1, Math.floor((bed.width * 100 + 1e-6) / rowSpacing));
  const perRow = Math.max(1, Math.floor((bed.length * 100 + 1e-6) / plantSpacing));
  return { rows, perRow, rowSpacing, plantSpacing };
}

/** The grid proposed for a species, from its spacing and the size of the bed. */
export function proposeGrid(bed: Pick<Bed, 'width' | 'length'>, species: Pick<Species, 'plantSpacing' | 'rowSpacing'> | null): BedGrid {
  return fitGrid(bed, species?.rowSpacing ?? DEFAULT_SPACING, species?.plantSpacing ?? DEFAULT_SPACING);
}

/** Spacing that spreads this number of rows and plants evenly over the bed, in whole centimeters. */
export function spreadGrid(bed: Pick<Bed, 'width' | 'length'>, rows: number, perRow: number): BedGrid {
  return {
    rows,
    perRow,
    // Rounded down: rounded up, the places would stick out of the bed (400 cm / 13 = 31 × 13 = 403).
    rowSpacing: Math.max(1, Math.floor((bed.width * 100 + 1e-6) / rows)),
    plantSpacing: Math.max(1, Math.floor((bed.length * 100 + 1e-6) / perRow)),
  };
}

/** True when the grid is too wide or too long for the bed (half a spacing on each edge). */
export function gridOverflows(bed: Pick<Bed, 'width' | 'length'>, grid: BedGrid): boolean {
  return grid.rows * grid.rowSpacing > bed.width * 100 + 1e-6 || grid.perRow * grid.plantSpacing > bed.length * 100 + 1e-6;
}

/** Center of each place, on the bed, in meters; index = row × perRow + place in the row. */
export function slotPositions(grid: BedGrid): Point[] {
  const points: Point[] = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let i = 0; i < grid.perRow; i++) {
      points.push({
        x: ((row - (grid.rows - 1) / 2) * grid.rowSpacing) / 100,
        y: ((i - (grid.perRow - 1) / 2) * grid.plantSpacing) / 100,
      });
    }
  }
  return points;
}

/** Radius of a place on the plan, in meters. */
export function slotRadius(grid: BedGrid): number {
  return (Math.min(grid.rowSpacing, grid.plantSpacing) / 100) * 0.4;
}

/** A point of the plan (terrain frame) in the frame of the bed. */
export function toBed(bed: Pick<Bed, 'position' | 'rotation'>, p: Point): Point {
  const a = (-bed.rotation * Math.PI) / 180;
  const dx = p.x - bed.position.x;
  const dy = p.y - bed.position.y;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

/** A point of the bed (its own frame) on the plan (terrain frame): the reverse of toBed. */
export function fromBed(bed: Pick<Bed, 'position' | 'rotation'>, q: Point): Point {
  const a = (bed.rotation * Math.PI) / 180;
  return { x: bed.position.x + q.x * Math.cos(a) - q.y * Math.sin(a), y: bed.position.y + q.x * Math.sin(a) + q.y * Math.cos(a) };
}

/**
 * The places shown on a bed: its own grid, or the one proposed with the default spacing until the
 * bed is cut (the first plant put on it saves it). Null when the bed is too big for MAX_SLOTS.
 */
export function gridOf(bed: Pick<Bed, 'grid' | 'width' | 'length'>): BedGrid | null {
  if (bed.grid) return bed.grid;
  const grid = proposeGrid(bed, null);
  return slotCount(grid) <= MAX_SLOTS ? grid : null;
}

/** The bed with the places it shows (gridOf). */
export function withShownGrid(bed: Bed): Bed {
  return bed.grid ? bed : { ...bed, grid: gridOf(bed) };
}

/** Lines between the places, on the bed, in meters: [x1, y1, x2, y2]. */
export function slotLines(grid: BedGrid): [number, number, number, number][] {
  const w = (grid.rows * grid.rowSpacing) / 200;
  const l = (grid.perRow * grid.plantSpacing) / 200;
  const lines: [number, number, number, number][] = [];
  for (let row = 1; row < grid.rows; row++) {
    const x = -w + (row * grid.rowSpacing) / 100;
    lines.push([x, -l, x, l]);
  }
  for (let i = 1; i < grid.perRow; i++) {
    const y = -l + (i * grid.plantSpacing) / 100;
    lines.push([-w, y, w, y]);
  }
  return lines;
}

/** Moves a plant from one place to another (the list stays sorted). */
export function movedSlots(slots: readonly number[], from: number, to: number): number[] {
  return [...new Set(slots.map((s) => (s === from ? to : s)))].sort((a, b) => a - b);
}

export function insideBed(bed: Pick<Bed, 'position' | 'rotation' | 'width' | 'length'>, p: Point): boolean {
  const q = toBed(bed, p);
  return Math.abs(q.x) <= bed.width / 2 && Math.abs(q.y) <= bed.length / 2;
}

/** The place under a point of the plan, or null. */
export function slotAt(bed: Bed, p: Point): number | null {
  if (!bed.grid) return null;
  const q = toBed(bed, p);
  const reach = Math.max(slotRadius(bed.grid), 0.05);
  let best: { index: number; distance: number } | null = null;
  slotPositions(bed.grid).forEach((s, index) => {
    const distance = Math.hypot(s.x - q.x, s.y - q.y);
    if (distance <= reach && (!best || distance < best.distance)) best = { index, distance };
  });
  return (best as { index: number } | null)?.index ?? null;
}

/** Crops of the bed in place on a day, by place: which crop is on each place. */
export function slotsInUse(plantings: Planting[], bedId: Id, on: IsoDate): Map<number, Planting> {
  const used = new Map<number, Planting>();
  for (const planting of plantings) {
    if (planting.bedId !== bedId || !inPlaceOn(planting, on)) continue;
    for (const slot of planting.slots) used.set(slot, planting);
  }
  return used;
}

/** Free places of the grid, in order. */
export function freeSlots(grid: BedGrid, used: ReadonlyMap<number, unknown>): number[] {
  const free: number[] = [];
  for (let i = 0; i < slotCount(grid); i++) if (!used.has(i)) free.push(i);
  return free;
}

/** R8: share of the bed taken by this many places. */
export function shareOfSlots(count: number, total: number): BedShare {
  const part = total > 0 ? count / total : 1;
  if (part <= 0.25) return 'quarter';
  if (part <= 1 / 3 + 1e-9) return 'third';
  if (part <= 0.5) return 'half';
  return 'whole';
}
