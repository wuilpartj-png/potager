import { boundsOf, distance } from '../plan-engine/geometry.ts';
import { newId, type DecorItem, type DecorKind, type Point, type Shape } from './model.ts';

/** The library of the step "Potagers, arbres et décor" (mockup: Amenager). */

export interface DecorType {
  kind: DecorKind;
  label: string;
  group: 'Arbres et haies' | 'Bâtiments' | 'Eau et jardin';
  /** Size when placed, in meters. */
  shape: Shape;
  /** Words that also find it in the search box. */
  keywords: string;
}

const circle = (diameter: number): Shape => ({ kind: 'circle', radius: diameter / 2 });
const rect = (width: number, height: number): Shape => ({ kind: 'rect', width, height });

export const DECOR_TYPES: readonly DecorType[] = [
  { kind: 'deciduous-tree', label: 'Arbre feuillu', group: 'Arbres et haies', shape: circle(6), keywords: 'chêne érable tilleul bouleau' },
  { kind: 'fruit-tree', label: 'Arbre fruitier', group: 'Arbres et haies', shape: circle(4), keywords: 'pommier poirier cerisier prunier noyer' },
  { kind: 'conifer', label: 'Conifère', group: 'Arbres et haies', shape: circle(3), keywords: 'sapin pin thuya' },
  { kind: 'shrub', label: 'Arbuste', group: 'Arbres et haies', shape: circle(1.5), keywords: 'groseillier framboisier noisetier petit fruit' },
  { kind: 'hedge', label: 'Haie', group: 'Arbres et haies', shape: rect(6, 0.8), keywords: 'charmille' },
  { kind: 'house', label: 'Maison', group: 'Bâtiments', shape: rect(10, 8), keywords: 'habitation' },
  { kind: 'shed', label: 'Abri', group: 'Bâtiments', shape: rect(3, 2), keywords: 'cabanon remise garage' },
  { kind: 'greenhouse', label: 'Serre', group: 'Bâtiments', shape: rect(4, 3), keywords: 'tunnel' },
  { kind: 'terrace', label: 'Terrasse', group: 'Bâtiments', shape: rect(5, 4), keywords: 'dalle' },
  { kind: 'water', label: 'Cuve, mare', group: 'Eau et jardin', shape: circle(2), keywords: 'eau pluie bassin' },
  { kind: 'compost', label: 'Compost', group: 'Eau et jardin', shape: rect(1.5, 1), keywords: 'bac' },
  { kind: 'path', label: 'Allée, clôture', group: 'Eau et jardin', shape: rect(6, 1), keywords: 'chemin gravier grillage mur' },
];

export function decorType(kind: DecorKind): DecorType | undefined {
  return DECOR_TYPES.find((type) => type.kind === kind);
}

/** Name shown for an item: its own, or its type. */
export function decorLabel(item: DecorItem): string {
  if (item.kind === 'text') return item.name || 'Texte';
  if (item.kind === 'dimension') return 'Cote';
  if (item.kind === 'fence') return item.name || 'Clôture';
  return item.name || decorType(item.kind)?.label || 'Objet';
}

/** A new item of the library, centered on a point of the plan. */
export function newDecor(kind: DecorKind, at: Point): Omit<DecorItem, 'updatedAt'> {
  const type = decorType(kind);
  return { id: newId(), kind, shape: type?.shape ?? rect(1, 1), position: at, rotation: 0, name: '' };
}

/** A label on the plan; its height is the size of the letters (0,8 m by default). */
export function newText(text: string, at: Point, size = 0.8): Omit<DecorItem, 'updatedAt'> {
  return { id: newId(), kind: 'text', shape: rect(text.length * size * 0.55, size), position: at, rotation: 0, name: text };
}

/** A dimension line between two points of the plan. */
export function newDimension(a: Point, b: Point, offset = 1): Omit<DecorItem, 'updatedAt'> {
  return {
    id: newId(),
    kind: 'dimension',
    shape: { kind: 'segment', end: { x: b.x - a.x, y: b.y - a.y }, offset },
    position: a,
    rotation: 0,
    name: '',
  };
}

/** A fence through points of the plan (at least two): centered on the middle of its box, points relative to it. */
export function newFence(points: Point[]): Omit<DecorItem, 'updatedAt'> {
  const box = boundsOf(points)!;
  const center = { x: round(box.x + box.w / 2), y: round(box.y + box.h / 2) };
  return {
    id: newId(),
    kind: 'fence',
    shape: { kind: 'polyline', points: points.map((p) => ({ x: round(p.x - center.x), y: round(p.y - center.y) })), thickness: 0.1 },
    position: center,
    rotation: 0,
    name: '',
  };
}

/** Length of a broken line, in meters. */
export function lineLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1]!, points[i]!);
  return total;
}

/** The point halfway along a broken line (where its length is written). */
export function lineMiddle(points: Point[]): Point {
  let left = lineLength(points) / 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const d = distance(a, b);
    if (d >= left && d > 0) return { x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d };
    left -= d;
  }
  return points[0] ?? { x: 0, y: 0 };
}

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/** Library items matching the search box (name or keywords, without accents). */
export function searchDecor(query: string): DecorType[] {
  const key = normalize(query);
  if (!key) return [...DECOR_TYPES];
  return DECOR_TYPES.filter((type) => normalize(`${type.label} ${type.keywords}`).includes(key));
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
