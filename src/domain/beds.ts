import { convexPolygonsOverlap, rectangleCorners, rotatePoint } from '../plan-engine/geometry.ts';
import { newId, type Bed, type BedLayout, type Garden, type Id, type Point } from './model.ts';

/**
 * Gardens and beds (cahier des charges › R5, R13).
 * - A bed is a fixed rectangle, the unit of rotation. Its code is the letter of its garden
 *   and a number: A1, A2…
 * - Cutting a garden again archives its beds with their history; each new bed takes over
 *   the history of the old beds it covers (replacesBedIds).
 */

/** Letter of a lone bed's code ("planche seule"): P1, P2… Gardens never get it. */
export const LONE_BED_LETTER = 'P';

export const DEFAULT_LAYOUT: BedLayout = { direction: 'vertical', count: 4, bedWidth: 1.2, pathWidth: 0.4, border: 0.2 };

/** The first letter not used by a garden (A, B… skipping P). */
export function nextGardenLetter(gardens: Garden[]): string {
  const used = new Set(gardens.map((g) => g.letter));
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    if (letter !== LONE_BED_LETTER && !used.has(letter)) return letter;
  }
  return `${String.fromCharCode(65 + (gardens.length % 26))}${Math.floor(gardens.length / 26) + 1}`;
}

/** A new garden of 4 × 6 m centered on a point. */
export function newGarden(gardens: Garden[], at: Point): Omit<Garden, 'updatedAt'> {
  const letter = nextGardenLetter(gardens);
  return { id: newId(), name: `Potager ${letter}`, position: at, width: 4, length: 6, rotation: 0, letter, layout: null };
}

/** A bed placed alone, outside any garden: P1, P2… */
export function newLoneBed(beds: Bed[], at: Point): Omit<Bed, 'updatedAt'> {
  return {
    id: newId(),
    gardenId: null,
    code: nextCode(beds, LONE_BED_LETTER),
    width: 1.2,
    length: 4,
    position: at,
    rotation: 0,
    archived: false,
    replacesBedIds: [],
    grid: null,
  };
}

/** The first free code of a letter: A1, A2… */
export function nextCode(beds: Bed[], letter: string): string {
  const used = new Set(beds.filter((b) => !b.archived).map((b) => b.code));
  let n = 1;
  while (used.has(`${letter}${n}`)) n++;
  return `${letter}${n}`;
}

export interface SplitResult {
  /** Beds of the new layout (without id, history or date). */
  beds: Array<Pick<Bed, 'code' | 'width' | 'length' | 'position' | 'rotation'>>;
  /** Width the beds and paths take, and width the garden offers (inside its border), in meters. */
  needed: number;
  available: number;
  fits: boolean;
}

/**
 * Cuts a garden into beds. Vertical: beds side by side across the width, as long as the garden.
 * Horizontal: beds stacked along the length, as wide as the garden. Beds and paths are centered.
 */
export function splitGarden(garden: Pick<Garden, 'position' | 'width' | 'length' | 'rotation' | 'letter'>, layout: BedLayout): SplitResult {
  const vertical = layout.direction === 'vertical';
  const across = (vertical ? garden.width : garden.length) - 2 * layout.border;
  const along = (vertical ? garden.length : garden.width) - 2 * layout.border;
  const count = Math.max(0, Math.floor(layout.count));
  const needed = count * layout.bedWidth + Math.max(0, count - 1) * layout.pathWidth;
  const beds: SplitResult['beds'] = [];
  for (let i = 0; i < count; i++) {
    const offset = -needed / 2 + layout.bedWidth / 2 + i * (layout.bedWidth + layout.pathWidth);
    const local = vertical ? { x: offset, y: 0 } : { x: 0, y: offset };
    const center = rotatePoint({ x: garden.position.x + local.x, y: garden.position.y + local.y }, garden.position, garden.rotation);
    beds.push({
      code: `${garden.letter}${i + 1}`,
      width: layout.bedWidth,
      length: along,
      position: { x: round(center.x), y: round(center.y) },
      rotation: vertical ? garden.rotation : garden.rotation + 90,
    });
  }
  return { beds, needed: round(needed), available: round(across), fits: count > 0 && along > 0 && needed <= across + 1e-6 };
}

export function bedCorners(bed: Pick<Bed, 'position' | 'width' | 'length' | 'rotation'>): Point[] {
  return rectangleCorners(bed.position, bed.width, bed.length, bed.rotation);
}

/**
 * R13: the beds that replace the current ones of a garden. The old ones are archived (they keep
 * their history); each new bed takes over the history of the old beds it covers (R5).
 */
export function recutBeds(
  garden: Pick<Garden, 'id'>,
  current: Bed[],
  split: SplitResult,
): { archived: Bed[]; created: Array<Omit<Bed, 'updatedAt'>> } {
  const old = current.filter((b) => b.gardenId === garden.id && !b.archived);
  const created = split.beds.map((b) => ({
    ...b,
    id: newId(),
    gardenId: garden.id,
    archived: false,
    replacesBedIds: old.filter((o) => convexPolygonsOverlap(bedCorners(o), bedCorners(b))).map((o) => o.id),
    grid: null,
  }));
  return { archived: old.map((b) => ({ ...b, archived: true })), created };
}

/** Moves and turns the beds of a garden with it (correcting the drawing, not a real move). */
export function followGarden(before: Pick<Garden, 'position' | 'rotation'>, after: Pick<Garden, 'position' | 'rotation'>, beds: Bed[]): Bed[] {
  const turn = after.rotation - before.rotation;
  return beds.map((bed) => {
    const turned = rotatePoint(bed.position, before.position, turn);
    return {
      ...bed,
      position: {
        x: round(turned.x + after.position.x - before.position.x),
        y: round(turned.y + after.position.y - before.position.y),
      },
      rotation: bed.rotation + turn,
    };
  });
}

export function bedIdsOf(gardenId: Id, beds: Bed[]): Id[] {
  return beds.filter((b) => b.gardenId === gardenId && !b.archived).map((b) => b.id);
}

const round = (value: number) => Math.round(value * 1e6) / 1e6;
