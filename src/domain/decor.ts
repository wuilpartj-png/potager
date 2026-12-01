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

/** Library items matching the search box (name or keywords, without accents). */
export function searchDecor(query: string): DecorType[] {
  const key = normalize(query);
  if (!key) return [...DECOR_TYPES];
  return DECOR_TYPES.filter((type) => normalize(`${type.label} ${type.keywords}`).includes(key));
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
