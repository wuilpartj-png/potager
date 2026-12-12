import { boundsOf, offsetSegment, rectangleCorners, rotatePoint, type Box } from '../plan-engine/geometry.ts';
import { followGarden, LONE_BED_LETTER, nextCode, nextGardenLetter } from './beds.ts';
import { newId, type Bed, type DecorItem, type Garden, type Id, type Point } from './model.ts';

/**
 * Editing several things of the plan at once (lot P1): selection, copy, cut, paste, delete,
 * move and turn. Pure functions: the screen asks, src/data writes the result in one change
 * of the plan (one "Annuler").
 */

/** What can be selected on the plan, as it is now (beds in use only). */
export interface PlanItems {
  decor: DecorItem[];
  gardens: Garden[];
  beds: Bed[];
}

/** One change of the plan: what to write, what to delete. A bed is never deleted, only archived (R5). */
export interface PlanEdit {
  decor?: DecorItem[];
  gardens?: Garden[];
  beds?: Bed[];
  removeDecor?: Id[];
  removeGardens?: Id[];
}

/** Copied things, kept until the next copy (in memory, for the time the app is open). */
export interface Clipboard {
  decor: DecorItem[];
  gardens: Garden[];
  beds: Bed[];
}

/** The selected ids that exist; the beds of a selected garden go with it and are left out. */
export function normalizeSelection(items: PlanItems, ids: readonly Id[]): Id[] {
  const set = new Set(ids);
  const gardens = new Set(items.gardens.filter((g) => set.has(g.id)).map((g) => g.id));
  return ids.filter(
    (id) =>
      items.decor.some((d) => d.id === id) ||
      gardens.has(id) ||
      items.beds.some((b) => b.id === id && !(b.gardenId && gardens.has(b.gardenId))),
  );
}

/** Corners (or ends) of a decor item, in meters, as drawn. */
export function decorPoints(item: DecorItem): Point[] {
  const { shape, position } = item;
  switch (shape.kind) {
    case 'circle':
      return rectangleCorners(position, shape.radius * 2, shape.radius * 2, 0);
    case 'rect':
      return rectangleCorners(position, shape.width, shape.height, item.rotation);
    case 'segment': {
      // A dimension is drawn offset aside: its box holds both lines.
      const end = { x: position.x + shape.end.x, y: position.y + shape.end.y };
      return [position, end, ...(offsetSegment(position, end, shape.offset) ?? [])];
    }
    case 'polygon':
    case 'polyline':
      return shape.points.map((p) => rotatePoint({ x: position.x + p.x, y: position.y + p.y }, position, item.rotation));
  }
}

/** Points of anything on the plan, in meters. */
export function itemPoints(items: PlanItems, id: Id): Point[] {
  const decor = items.decor.find((d) => d.id === id);
  if (decor) return decorPoints(decor);
  const thing = items.gardens.find((g) => g.id === id) ?? items.beds.find((b) => b.id === id);
  if (!thing) return [];
  const length = 'length' in thing ? thing.length : 0;
  return rectangleCorners(thing.position, thing.width, length, thing.rotation);
}

/** Box around the selected things; null when nothing is selected. */
export function selectionBox(items: PlanItems, ids: readonly Id[]): Box | null {
  return boundsOf(ids.flatMap((id) => itemPoints(items, id)));
}

/** Ids whose box is entirely inside a box (rectangle selection). Beds of a garden come with it. */
export function idsInBox(items: PlanItems, box: Box): Id[] {
  const inside = (id: Id) => {
    const b = selectionBox(items, [id]);
    return b !== null && b.x >= box.x && b.y >= box.y && b.x + b.w <= box.x + box.w && b.y + b.h <= box.y + box.h;
  };
  const ids = [...items.decor.map((d) => d.id), ...items.gardens.map((g) => g.id), ...items.beds.map((b) => b.id)].filter(inside);
  return normalizeSelection(items, ids);
}

const pick = (items: PlanItems, ids: readonly Id[]) => {
  const set = new Set(normalizeSelection(items, ids));
  return {
    decor: items.decor.filter((d) => set.has(d.id)),
    gardens: items.gardens.filter((g) => set.has(g.id)),
    beds: items.beds.filter((b) => set.has(b.id)),
  };
};

/** Copies the selection; a garden takes its beds along. */
export function copyItems(items: PlanItems, ids: readonly Id[]): Clipboard {
  const chosen = pick(items, ids);
  const gardenIds = new Set(chosen.gardens.map((g) => g.id));
  return structuredClone({
    decor: chosen.decor,
    gardens: chosen.gardens,
    beds: [...chosen.beds, ...items.beds.filter((b) => b.gardenId && gardenIds.has(b.gardenId))],
  });
}

/** Takes the selection off the plan: objects and gardens are removed, beds archived (R5). */
export function removeItems(items: PlanItems, ids: readonly Id[]): PlanEdit {
  const chosen = pick(items, ids);
  const gardenIds = new Set(chosen.gardens.map((g) => g.id));
  const beds = [...chosen.beds, ...items.beds.filter((b) => b.gardenId && gardenIds.has(b.gardenId))];
  return {
    removeDecor: chosen.decor.map((d) => d.id),
    removeGardens: [...gardenIds],
    beds: beds.map((b) => ({ ...b, archived: true })),
  };
}

/**
 * Puts a copy of the clipboard on the plan, shifted by offset meters. Everything gets a new id;
 * a garden gets the next free letter and its beds the matching codes; a bed copied alone goes
 * back into its garden if it still exists (next free code), or becomes a lone bed. Copies are
 * new beds: they take no history.
 *
 * restore (first paste after a cut): the cut things come back as they were, with their ids, so a
 * bed keeps its crops and history (R5); only when none of them is on the plan again.
 */
export function pasteItems(items: PlanItems, clip: Clipboard, offset: Point, restore = false): { edit: PlanEdit; ids: Id[] } {
  const move = (p: Point) => ({ x: round(p.x + offset.x), y: round(p.y + offset.y) });
  const onPlan = new Set([...items.decor, ...items.gardens, ...items.beds].map((x) => x.id));
  const taken = [...clip.decor, ...clip.gardens, ...clip.beds].some((x) => onPlan.has(x.id));
  if (restore && !taken) {
    const letters = new Set(items.gardens.map((g) => g.letter));
    const codes = new Set(items.beds.map((b) => b.code));
    if (!clip.gardens.some((g) => letters.has(g.letter)) && !clip.beds.some((b) => codes.has(b.code))) {
      const decor = clip.decor.map((d) => ({ ...structuredClone(d), position: move(d.position) }));
      const gardens = clip.gardens.map((g) => ({ ...structuredClone(g), position: move(g.position) }));
      const beds = clip.beds.map((b) => ({ ...structuredClone(b), archived: false, position: move(b.position) }));
      const gardenIds = new Set(gardens.map((g) => g.id));
      const ids = [...decor.map((d) => d.id), ...gardens.map((g) => g.id), ...beds.filter((b) => !gardenIds.has(b.gardenId ?? '')).map((b) => b.id)];
      return { edit: { decor, gardens, beds }, ids };
    }
  }
  const gardens: Garden[] = [];
  const beds: Bed[] = [];
  const allGardens = [...items.gardens];
  const allBeds = [...items.beds];
  const newGardenIds = new Map<Id, Garden>();

  for (const garden of clip.gardens) {
    const letter = nextGardenLetter(allGardens);
    const name = garden.name === `Potager ${garden.letter}` ? `Potager ${letter}` : garden.name;
    const copy: Garden = { ...structuredClone(garden), id: newId(), letter, name, position: move(garden.position) };
    gardens.push(copy);
    allGardens.push(copy);
    newGardenIds.set(garden.id, copy);
  }
  for (const bed of clip.beds) {
    const inCopy = bed.gardenId ? newGardenIds.get(bed.gardenId) : undefined;
    let gardenId: Id | null;
    let code: string;
    if (inCopy) {
      gardenId = inCopy.id;
      const old = clip.gardens.find((g) => g.id === bed.gardenId)!;
      code = bed.code.startsWith(old.letter) ? inCopy.letter + bed.code.slice(old.letter.length) : nextCode(allBeds, inCopy.letter);
    } else {
      const home = bed.gardenId ? items.gardens.find((g) => g.id === bed.gardenId) : undefined;
      gardenId = home?.id ?? null;
      code = nextCode(allBeds, home?.letter ?? LONE_BED_LETTER);
    }
    const copy: Bed = { ...structuredClone(bed), id: newId(), gardenId, code, archived: false, replacesBedIds: [], position: move(bed.position) };
    beds.push(copy);
    allBeds.push(copy);
  }
  const decor = clip.decor.map((d) => ({ ...structuredClone(d), id: newId(), position: move(d.position) }));
  const ids = [...decor.map((d) => d.id), ...gardens.map((g) => g.id), ...beds.filter((b) => !gardens.some((g) => g.id === b.gardenId)).map((b) => b.id)];
  return { edit: { decor, gardens, beds }, ids };
}

/** Moves the selection by delta meters; the beds of a moved garden follow it. */
export function moveItems(items: PlanItems, ids: readonly Id[], delta: Point): PlanEdit {
  return transformItems(items, ids, (p) => ({ x: round(p.x + delta.x), y: round(p.y + delta.y) }), 0);
}

/** Turns the selection by degrees (clockwise) around center; each thing turns on itself too. */
export function rotateItems(items: PlanItems, ids: readonly Id[], center: Point, degrees: number): PlanEdit {
  return transformItems(items, ids, (p) => {
    const q = rotatePoint(p, center, degrees);
    return { x: round(q.x), y: round(q.y) };
  }, degrees);
}

function transformItems(items: PlanItems, ids: readonly Id[], at: (p: Point) => Point, turn: number): PlanEdit {
  const chosen = pick(items, ids);
  const decor = chosen.decor.map((d): DecorItem => {
    if (d.shape.kind === 'segment') {
      // A dimension has no rotation of its own: its end turns.
      const end = rotatePoint(d.shape.end, { x: 0, y: 0 }, turn);
      return { ...d, position: at(d.position), shape: { ...d.shape, end: { x: round(end.x), y: round(end.y) } } };
    }
    return { ...d, position: at(d.position), rotation: angle(d.rotation + turn) };
  });
  const gardens = chosen.gardens.map((g) => ({ ...g, position: at(g.position), rotation: angle(g.rotation + turn) }));
  const followers = gardens.flatMap((after) => {
    const before = chosen.gardens.find((g) => g.id === after.id)!;
    const beds = items.beds.filter((b) => b.gardenId === before.id);
    return followGarden(before, { ...after, rotation: before.rotation + turn }, beds).map((b) => ({ ...b, rotation: angle(b.rotation) }));
  });
  const beds = chosen.beds.map((b) => ({ ...b, position: at(b.position), rotation: angle(b.rotation + turn) }));
  return { decor, gardens, beds: [...beds, ...followers] };
}

/** The plan as it would be after an edit (for the preview while dragging). */
export function applyEdit(items: PlanItems, edit: PlanEdit): PlanItems {
  const merge = <T extends { id: Id }>(list: T[], changed: T[] = [], removed: Id[] = []) => {
    const map = new Map(changed.map((c) => [c.id, c]));
    const kept = list.filter((x) => !removed.includes(x.id)).map((x) => map.get(x.id) ?? x);
    const added = changed.filter((c) => !list.some((x) => x.id === c.id));
    return [...kept, ...added];
  };
  return {
    decor: merge(items.decor, edit.decor, edit.removeDecor),
    gardens: merge(items.gardens, edit.gardens, edit.removeGardens),
    beds: merge(items.beds, edit.beds).filter((b) => !b.archived),
  };
}

/** Degrees from -180 to 180, as the rotation field of the panel. */
const angle = (degrees: number) => round(((((degrees + 180) % 360) + 360) % 360) - 180);
const round = (value: number) => Math.round(value * 1e6) / 1e6;
