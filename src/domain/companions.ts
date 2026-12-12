/**
 * Good and bad neighbours on a bed (associations de cultures), by species icon key of the starting
 * catalogue. Source: usual companion-planting tables of French gardening guides; they are advice,
 * not rules. Every pair works both ways.
 */

const CABBAGES = ['cabbage', 'cauliflower', 'broccoli', 'brussels-sprouts', 'kale', 'red-cabbage', 'savoy-cabbage', 'kohlrabi', 'chinese-cabbage'];
const ALLIUMS = ['garlic', 'onion', 'shallot', 'leek', 'welsh-onion'];
const LEGUMES = ['bush-bean', 'pole-bean', 'pea', 'broad-bean'];
const CUCURBITS = ['zucchini', 'squash', 'pumpkin', 'red-kuri', 'cucumber'];

/** Plants that help but are not in the starting catalogue: shown by name only. */
export const EXTRA_COMPANIONS: Record<string, string> = {
  basil: 'Basilic',
  marigold: "Œillet d'Inde",
  nasturtium: 'Capucine',
  dill: 'Aneth',
};

/** Good neighbours, written once per pair. */
const GOOD: [string[], string[]][] = [
  [['tomato'], ['basil', 'marigold', 'carrot', 'parsley', 'lettuce', 'celery', 'asparagus', ...ALLIUMS]],
  [['pepper', 'eggplant'], ['basil', 'tomato', 'bush-bean', 'marigold']],
  [['potato'], ['bush-bean', 'broad-bean', 'nasturtium', ...CABBAGES]],
  [['carrot'], ['lettuce', 'radish', 'pea', 'dill', ...ALLIUMS]],
  [LEGUMES, ['carrot', 'lettuce', 'radish', 'sweet-corn', 'spinach', ...CUCURBITS]],
  [CABBAGES, ['celery', 'lettuce', 'beetroot', 'spinach', 'nasturtium', ...LEGUMES]],
  [CUCURBITS, ['sweet-corn', 'lettuce', 'nasturtium', 'marigold']],
  [['lettuce'], ['radish', 'strawberry', 'beetroot', 'spinach']],
  [['strawberry'], ['spinach', 'leek', 'garlic', 'onion', 'bush-bean']],
  [['leek'], ['celery', 'celeriac']],
  [['beetroot'], ['onion']],
  [['radish'], ['spinach', 'chervil']],
];

/** Bad neighbours, with the reason shown to the gardener. */
const BAD: [string[], string[], string][] = [
  [['tomato', 'eggplant'], ['potato'], 'ils attrapent les mêmes maladies (mildiou) et se les transmettent.'],
  [['fennel'], ['tomato', 'pepper', 'bush-bean', 'pole-bean', 'carrot'], 'le fenouil freine la croissance de presque tous ses voisins.'],
  [ALLIUMS, LEGUMES, "l'ail, l'oignon et le poireau freinent la pousse des pois, haricots et fèves."],
  [CABBAGES, ['strawberry', 'tomato'], 'ils se disputent la même nourriture et se gênent.'],
  [['potato'], CUCURBITS, 'les deux ont besoin de beaucoup de nourriture et favorisent le mildiou.'],
  [['asparagus'], ['garlic', 'onion', 'shallot'], "les alliacées gênent les racines de l'asperge."],
  [['parsley'], ['lettuce'], 'le persil fait monter la laitue en graines.'],
  [['beetroot'], ['spinach', 'chard'], 'même famille : ils épuisent le sol et partagent leurs maladies.'],
];

const goodOf = new Map<string, Set<string>>();
const badOf = new Map<string, Map<string, string>>();

function link<T>(map: Map<string, T>, key: string, make: () => T): T {
  let found = map.get(key);
  if (!found) map.set(key, (found = make()));
  return found;
}

for (const [as, bs] of GOOD) {
  for (const a of as)
    for (const b of bs) {
      if (a === b) continue;
      link(goodOf, a, () => new Set()).add(b);
      link(goodOf, b, () => new Set()).add(a);
    }
}
for (const [as, bs, reason] of BAD) {
  for (const a of as)
    for (const b of bs) {
      if (a === b) continue;
      link(badOf, a, () => new Map()).set(b, reason);
      link(badOf, b, () => new Map()).set(a, reason);
      goodOf.get(a)?.delete(b);
      goodOf.get(b)?.delete(a);
    }
}

/** Good neighbours of a species, by icon key (catalogue keys and EXTRA_COMPANIONS keys). */
export function goodNeighbours(icon: string): string[] {
  return [...(goodOf.get(icon) ?? [])];
}

/** Bad neighbours of a species, by icon key, with the reason. */
export function badNeighbours(icon: string): { icon: string; reason: string }[] {
  return [...(badOf.get(icon) ?? [])].map(([key, reason]) => ({ icon: key, reason }));
}

/** Why two species should not share a bed; null when they get on. */
export function clash(a: string, b: string): string | null {
  return badOf.get(a)?.get(b) ?? null;
}

/** Every pair of species of a bed that do not get on (each pair once). */
export function clashesAmong(icons: Iterable<string>): { a: string; b: string; reason: string }[] {
  const list = [...new Set(icons)].filter(Boolean).sort();
  const found: { a: string; b: string; reason: string }[] = [];
  list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) {
      const reason = clash(a, b);
      if (reason) found.push({ a, b, reason });
    }
  });
  return found;
}
