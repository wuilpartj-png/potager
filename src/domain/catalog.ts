import type { Demand, Family, Species, SpeciesKind } from './model.ts';

/**
 * Starting catalogue (docs/cahier-des-charges.md › Délais de rotation par famille).
 *
 * - The 11 families of the table (plus 3 added later, outside the sources), with the default delay (median of the sources, R6) and
 *   what the sources say. Everything stays editable in the catalogue.
 * - Common species. Type and demand are usual garden guides, also editable.
 * - No variety: they belong to the gardener.
 *
 * Ids are fixed ("family-…", "species-…"): every browser adds the same catalogue, so it
 * can be added again at any time without creating duplicates.
 */

/** Sources of the rotation delays, cited on the plant pages. */
export const ROTATION_SOURCES = [
  {
    name: 'Bruxelles Environnement',
    url: 'https://document.environnement.brussels/opac_css/elecfile/IF%20Potager%2002%20Rotation%20cultures%20FR',
  },
  { name: 'écoconso', url: 'https://www.ecoconso.be/fr/node/4247/printable/pdf' },
  { name: 'Le potager permacole', url: 'https://lepotagerpermacole.fr/revue/2224' },
] as const;

type FamilyKey =
  | 'solanaceae'
  | 'brassicaceae'
  | 'fabaceae'
  | 'alliaceae'
  | 'apiaceae'
  | 'cucurbitaceae'
  | 'chenopodiaceae'
  | 'asteraceae'
  | 'valerianaceae'
  | 'poaceae'
  | 'rosaceae'
  | 'asparagaceae'
  | 'convolvulaceae'
  | 'portulacaceae';

export function familyId(key: FamilyKey): string {
  return `family-${key}`;
}

const FAMILIES: Array<[FamilyKey, string, string, number | null, string]> = [
  ['solanaceae', 'Solanacées', 'Solanacées', 4, '3 à 4 ans, 4 pour la tomate.'],
  [
    'brassicaceae',
    'Brassicacées',
    'Brassicacées',
    4,
    "2 à 4 ans selon le légume ; 6 ans selon Bruxelles Environnement (hernie du chou). Passe à 6 ans si la hernie du chou est constatée.",
  ],
  ['fabaceae', 'Fabacées', 'Fabacées', 4, '2 à 4 ans ; 6 ans selon Bruxelles Environnement.'],
  ['alliaceae', 'Alliacées', 'Amaryllidacées', 4, '3 à 6 ans.'],
  ['apiaceae', 'Apiacées', 'Apiacées', 4, '3 à 4 ans, plus long en cas de nématodes.'],
  ['cucurbitaceae', 'Cucurbitacées', 'Cucurbitacées', 3, '2 à 4 ans.'],
  ['chenopodiaceae', 'Chénopodiacées', 'Amaranthacées', 3, '3 à 4 ans.'],
  ['asteraceae', 'Astéracées', 'Astéracées', 2, '2 à 3 ans.'],
  ['valerianaceae', 'Valérianacées', 'Caprifoliacées', 2, '2 à 3 ans.'],
  ['poaceae', 'Poacées', 'Poacées', 4, '4 ans.'],
  ['rosaceae', 'Rosacées', 'Rosacées', null, 'Vivace, à garder hors rotation.'],
  // Added on 12 December 2026 (docs/journal.md, « Asperge, patate douce et pourpier »): not in the sources of the table.
  ['asparagaceae', 'Asparagacées', 'Asparagacées', null, 'Vivace, à garder hors rotation.'],
  [
    'convolvulaceae',
    'Convolvulacées',
    'Convolvulacées',
    3,
    'Pas dans les sources : 3 ans par prudence, comme les autres légumes-racines.',
  ],
  ['portulacaceae', 'Portulacacées', 'Portulacacées', 2, 'Pas dans les sources : 2 ans, comme les salades.'],
];

/** [key, name, latin name, family, type, demand, perennial]. The key is also the icon. */
const SPECIES: Array<[string, string, string, FamilyKey, SpeciesKind, Demand, boolean]> = [
  ['tomato', 'Tomate', 'Solanum lycopersicum', 'solanaceae', 'fruit', 'high', false],
  ['potato', 'Pomme de terre', 'Solanum tuberosum', 'solanaceae', 'root', 'high', false],
  ['pepper', 'Poivron', 'Capsicum annuum', 'solanaceae', 'fruit', 'high', false],
  ['eggplant', 'Aubergine', 'Solanum melongena', 'solanaceae', 'fruit', 'high', false],
  ['cabbage', 'Chou pommé', 'Brassica oleracea var. capitata', 'brassicaceae', 'leaf', 'high', false],
  ['cauliflower', 'Chou-fleur', 'Brassica oleracea var. botrytis', 'brassicaceae', 'flower', 'high', false],
  ['broccoli', 'Brocoli', 'Brassica oleracea var. italica', 'brassicaceae', 'flower', 'high', false],
  ['brussels-sprouts', 'Chou de Bruxelles', 'Brassica oleracea var. gemmifera', 'brassicaceae', 'leaf', 'high', false],
  ['radish', 'Radis', 'Raphanus sativus', 'brassicaceae', 'root', 'low', false],
  ['turnip', 'Navet', 'Brassica rapa subsp. rapa', 'brassicaceae', 'root', 'medium', false],
  ['rocket', 'Roquette', 'Eruca vesicaria', 'brassicaceae', 'leaf', 'low', false],
  ['kale', 'Chou frisé', 'Brassica oleracea var. sabellica', 'brassicaceae', 'leaf', 'high', false],
  ['red-cabbage', 'Chou rouge', 'Brassica oleracea var. capitata f. rubra', 'brassicaceae', 'leaf', 'high', false],
  ['savoy-cabbage', 'Chou de Milan (chou vert)', 'Brassica oleracea var. sabauda', 'brassicaceae', 'leaf', 'high', false],
  ['kohlrabi', 'Chou-rave', 'Brassica oleracea var. gongylodes', 'brassicaceae', 'root', 'medium', false],
  ['chinese-cabbage', 'Chou chinois', 'Brassica rapa subsp. pekinensis', 'brassicaceae', 'leaf', 'medium', false],
  ['black-radish', 'Radis noir', 'Raphanus sativus var. niger', 'brassicaceae', 'root', 'low', false],
  ['cress', 'Cresson', 'Nasturtium officinale', 'brassicaceae', 'leaf', 'low', false],
  ['mizuna', 'Mizuna', 'Brassica rapa var. nipposinica', 'brassicaceae', 'leaf', 'low', false],
  ['mustard', 'Moutarde', 'Brassica juncea', 'brassicaceae', 'leaf', 'low', false],
  ['bush-bean', 'Haricot nain', 'Phaseolus vulgaris', 'fabaceae', 'legume', 'low', false],
  ['pole-bean', 'Haricot à rames', 'Phaseolus vulgaris', 'fabaceae', 'legume', 'low', false],
  ['pea', 'Pois', 'Pisum sativum', 'fabaceae', 'legume', 'low', false],
  ['broad-bean', 'Fève', 'Vicia faba', 'fabaceae', 'legume', 'low', false],
  ['garlic', 'Ail', 'Allium sativum', 'alliaceae', 'root', 'low', false],
  ['onion', 'Oignon', 'Allium cepa', 'alliaceae', 'root', 'low', false],
  ['shallot', 'Échalote', 'Allium cepa var. aggregatum', 'alliaceae', 'root', 'low', false],
  ['leek', 'Poireau', 'Allium porrum', 'alliaceae', 'leaf', 'medium', false],
  ['welsh-onion', 'Ciboule', 'Allium fistulosum', 'alliaceae', 'leaf', 'low', false],
  ['carrot', 'Carotte', 'Daucus carota', 'apiaceae', 'root', 'medium', false],
  ['parsnip', 'Panais', 'Pastinaca sativa', 'apiaceae', 'root', 'medium', false],
  ['celery', 'Céleri branche', 'Apium graveolens var. dulce', 'apiaceae', 'leaf', 'high', false],
  ['celeriac', 'Céleri-rave', 'Apium graveolens var. rapaceum', 'apiaceae', 'root', 'high', false],
  ['fennel', 'Fenouil', 'Foeniculum vulgare', 'apiaceae', 'leaf', 'medium', false],
  ['parsley', 'Persil', 'Petroselinum crispum', 'apiaceae', 'leaf', 'medium', false],
  ['chervil', 'Cerfeuil', 'Anthriscus cerefolium', 'apiaceae', 'leaf', 'low', false],
  ['zucchini', 'Courgette', 'Cucurbita pepo', 'cucurbitaceae', 'fruit', 'high', false],
  ['squash', 'Courge', 'Cucurbita maxima', 'cucurbitaceae', 'fruit', 'high', false],
  ['pumpkin', 'Potiron', 'Cucurbita maxima', 'cucurbitaceae', 'fruit', 'high', false],
  ['red-kuri', 'Potimarron', 'Cucurbita maxima', 'cucurbitaceae', 'fruit', 'high', false],
  ['cucumber', 'Concombre', 'Cucumis sativus', 'cucurbitaceae', 'fruit', 'high', false],
  ['beetroot', 'Betterave', 'Beta vulgaris', 'chenopodiaceae', 'root', 'medium', false],
  ['chard', 'Blette', 'Beta vulgaris var. cicla', 'chenopodiaceae', 'leaf', 'medium', false],
  ['spinach', 'Épinard', 'Spinacia oleracea', 'chenopodiaceae', 'leaf', 'medium', false],
  ['lettuce', 'Laitue', 'Lactuca sativa', 'asteraceae', 'leaf', 'low', false],
  ['chicory', 'Chicorée (frisée, scarole)', 'Cichorium endivia', 'asteraceae', 'leaf', 'low', false],
  ['witloof', 'Chicon', 'Cichorium intybus var. foliosum', 'asteraceae', 'leaf', 'low', false],
  ['jerusalem-artichoke', 'Topinambour', 'Helianthus tuberosus', 'asteraceae', 'root', 'low', false],
  ['lambs-lettuce', 'Mâche', 'Valerianella locusta', 'valerianaceae', 'leaf', 'low', false],
  ['sweet-corn', 'Maïs doux', 'Zea mays', 'poaceae', 'fruit', 'high', false],
  ['strawberry', 'Fraisier', 'Fragaria × ananassa', 'rosaceae', 'fruit', 'medium', true],
  ['asparagus', 'Asperge', 'Asparagus officinalis', 'asparagaceae', 'leaf', 'high', true],
  ['sweet-potato', 'Patate douce', 'Ipomoea batatas', 'convolvulaceae', 'root', 'high', false],
  ['purslane', 'Pourpier', 'Portulaca oleracea', 'portulacaceae', 'leaf', 'low', false],
];

/**
 * Spacing of the starting species, in centimeters: [between two plants of a row, between two rows]
 * (lot P2). Usual values of garden guides and seed packets for a temperate climate (Belgium);
 * they depend on the variety and stay editable on the plant page.
 */
const SPACING: Record<string, [number, number]> = {
  tomato: [50, 80],
  potato: [35, 65],
  pepper: [45, 60],
  eggplant: [50, 70],
  cabbage: [50, 60],
  cauliflower: [60, 60],
  broccoli: [50, 60],
  'brussels-sprouts': [60, 70],
  radish: [3, 15],
  turnip: [10, 25],
  rocket: [10, 25],
  kale: [50, 60],
  'red-cabbage': [50, 60],
  'savoy-cabbage': [50, 60],
  kohlrabi: [25, 30],
  'chinese-cabbage': [35, 40],
  'black-radish': [10, 30],
  cress: [10, 20],
  mizuna: [20, 30],
  mustard: [20, 30],
  'bush-bean': [10, 40],
  'pole-bean': [10, 60],
  pea: [5, 40],
  'broad-bean': [15, 45],
  garlic: [12, 25],
  onion: [10, 25],
  shallot: [15, 25],
  leek: [12, 30],
  'welsh-onion': [15, 25],
  carrot: [4, 25],
  parsnip: [10, 30],
  celery: [35, 40],
  celeriac: [40, 50],
  fennel: [25, 40],
  parsley: [15, 25],
  chervil: [10, 25],
  zucchini: [90, 100],
  squash: [120, 150],
  pumpkin: [120, 150],
  'red-kuri': [100, 120],
  cucumber: [50, 100],
  beetroot: [10, 30],
  chard: [30, 40],
  spinach: [10, 30],
  lettuce: [30, 30],
  chicory: [35, 35],
  witloof: [10, 35],
  'jerusalem-artichoke': [40, 70],
  'lambs-lettuce': [5, 15],
  'sweet-corn': [30, 70],
  strawberry: [30, 50],
  asparagus: [40, 120],
  'sweet-potato': [40, 80],
  purslane: [15, 25],
};

/** Source written on the plant page for the spacing of the starting species. */
export const SPACING_SOURCE =
  'Écartements usuels des guides de jardinage et des sachets de graines. À adapter à la variété.';

/** Spacing of a starting species, by id ("species-leek"); null for a species added by the gardener. */
export function defaultSpacing(speciesId: string): { plantSpacing: number; rowSpacing: number; spacingSource: string } | null {
  const found = SPACING[speciesId.replace(/^species-/, '')];
  return found ? { plantSpacing: found[0], rowSpacing: found[1], spacingSource: SPACING_SOURCE } : null;
}

/** The starting catalogue, as stored (updatedAt 0: never changed by the user). */
export function defaultCatalog(): { families: Family[]; species: Species[] } {
  return {
    families: FAMILIES.map(([key, commonName, botanicalName, returnYears, returnSource]) => ({
      id: familyId(key),
      updatedAt: 0,
      commonName,
      botanicalName,
      returnYears,
      returnSource,
      colorKey: key,
    })),
    species: SPECIES.map(([key, name, latinName, family, kind, demand, perennial]) => ({
      id: `species-${key}`,
      updatedAt: 0,
      name,
      latinName,
      familyId: familyId(family),
      kind,
      demand,
      perennial,
      icon: key,
      notes: '',
      plantSpacing: SPACING[key]?.[0] ?? null,
      rowSpacing: SPACING[key]?.[1] ?? null,
      spacingSource: SPACING[key] ? SPACING_SOURCE : '',
      periods: null,
    })),
  };
}
