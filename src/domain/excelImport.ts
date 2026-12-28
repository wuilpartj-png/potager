/**
 * Excel workbook of crops and harvests: what its rows mean for the garden (journal 287).
 * Pure functions: the .xlsx file itself is read and written in src/data/excelFile.ts.
 *
 * - An import only adds: nothing is deleted. A line already in the app is skipped, so the same
 *   file can be filled in little by little and imported again. The one thing it completes is the
 *   end date of a crop that had none.
 * - A line that cannot be understood is reported with its number; the other lines go in.
 */
import { UNITS, UNIT_LABELS, harvestError } from './harvest.ts';
import {
  newId,
  type Bed,
  type BedShare,
  type Family,
  type Harvest,
  type HarvestUnit,
  type Id,
  type IsoDate,
  type Planting,
  type PlantingOrigin,
  type Species,
  type Variety,
} from './model.ts';
import { inPlaceOn, rotation, seasonOf } from './rotation.ts';
import { ORIGIN_LABELS, SHARE_LABELS, UNSPECIFIED_VARIETY, endDateError, isCount, isIsoDate } from './sowing.ts';

export const PLANTINGS_SHEET = 'Plantations';
export const HARVESTS_SHEET = 'Récoltes';

export const PLANTING_COLUMNS = {
  species: 'Légume',
  variety: 'Variété',
  bed: 'Planche',
  startOn: 'Planté le',
  origin: 'Origine',
  plantCount: 'Nombre de plants',
  share: 'Place prise',
  endOn: 'Terminé le',
} as const;

export const HARVEST_COLUMNS = {
  harvestedOn: 'Récolté le',
  species: 'Légume',
  variety: 'Variété',
  bed: 'Planche',
  quantity: 'Quantité',
  unit: 'Unité',
  note: 'Note',
} as const;

/** A line of a sheet as typed: every cell as text, dates as "YYYY-MM-DD" when Excel knows them as dates. */
export type SheetRow<Columns> = { line: number } & Record<keyof Columns, string>;
export type PlantingRow = SheetRow<typeof PLANTING_COLUMNS>;
export type HarvestRowText = SheetRow<typeof HARVEST_COLUMNS>;

export interface ExcelRows {
  plantings: PlantingRow[];
  harvests: HarvestRowText[];
}

export interface GardenData {
  beds: Bed[];
  plantings: Planting[];
  harvests: Harvest[];
  varieties: Variety[];
  species: Species[];
  families: Family[];
}

export interface RowProblem {
  sheet: string;
  line: number;
  message: string;
}

export interface ImportPlan {
  /** New varieties, crops and harvests, ready to save. */
  varieties: Variety[];
  plantings: Planting[];
  harvests: Harvest[];
  /** Crops already in the app whose end date comes from the file. */
  ended: Planting[];
  /** Lines already in the app. */
  known: number;
  /** Lines left out, with the reason. */
  problems: RowProblem[];
  /** Lines taken, but worth a look. */
  warnings: RowProblem[];
}

/** For comparing what is typed by hand: no case, accents or double spaces, "œ" as "oe". */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/’/g, "'")
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "Pommes de terre" and "pomme de terre" are the same species. */
const singular = (text: string) => simplify(text).replace(/[sx](?= |$)/g, '');

/** "2026-05-12", "12/05/2026", "12.5.26" → "2026-05-12"; null when it is not a real day. */
export function parseDay(text: string): IsoDate | null {
  const value = text.trim();
  if (isIsoDate(value)) return value;
  const match = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})$/.exec(value);
  if (!match) return null;
  const [, day = '', month = '', year = ''] = match;
  const iso = `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : null;
}

/** "1,8" → 1.8; null when it is not a number. */
export function parseNumber(text: string): number | null {
  const value = text.replace(/\s/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : null;
}

const UNIT_WORDS: Record<string, HarvestUnit> = {
  kg: 'kg', kilo: 'kg', kilogramme: 'kg',
  g: 'g', gr: 'g', gramme: 'g',
  piece: 'pieces', botte: 'bunches',
};

function parseUnit(text: string): HarvestUnit | null {
  return UNIT_WORDS[singular(text)] ?? null;
}

function keyOf<K extends string>(labels: Record<K, string>, text: string): K | null {
  return (Object.keys(labels) as K[]).find((key) => simplify(labels[key]) === simplify(text)) ?? null;
}

/** A line that cannot be imported. */
class RowError extends Error {}

/** A crop planted more than a year ago with no end date is probably over. */
const LONG_AGO_DAYS = 365;

export function planImport(rows: ExcelRows, data: GardenData, today: IsoDate, now: number): ImportPlan {
  const plan: ImportPlan = { varieties: [], plantings: [], harvests: [], ended: [], known: 0, problems: [], warnings: [] };
  const speciesByName = new Map(data.species.map((s) => [singular(s.name), s]));
  const bedsById = new Map(data.beds.map((b) => [b.id, b]));
  const varieties = [...data.varieties];
  const varietiesById = new Map(varieties.map((v) => [v.id, v]));
  // The crops as they will be once imported: the harvests of the file can belong to its new crops.
  let plantings = [...data.plantings];
  const speciesOf = (p: Planting) => varietiesById.get(p.varietyId)?.speciesId;
  const varietyKey = (p: Planting) => simplify(varietiesById.get(p.varietyId)?.name ?? '');
  const bedCode = (p: Planting) => simplify(bedsById.get(p.bedId)?.code ?? '');

  function each<R extends { line: number }>(sheet: string, list: R[], read: (row: R) => void) {
    for (const row of list) {
      try {
        read(row);
      } catch (error) {
        if (!(error instanceof RowError)) throw error;
        plan.problems.push({ sheet, line: row.line, message: error.message });
      }
    }
  }

  function findSpecies(name: string): Species {
    if (!name) throw new RowError('Le légume manque.');
    const found = speciesByName.get(singular(name));
    if (!found) throw new RowError(`« ${name} » n'est pas dans le catalogue. Ajoute-le d'abord dans Catalogue.`);
    return found;
  }

  function findBed(code: string): Bed {
    if (!code) throw new RowError('La planche manque.');
    const found = data.beds.filter((b) => !b.archived && simplify(b.code) === simplify(code));
    if (found.length === 0) throw new RowError(`La planche « ${code} » n'est pas sur le plan.`);
    if (found.length > 1) throw new RowError(`Plusieurs planches s'appellent « ${code} » sur le plan.`);
    return found[0] as Bed;
  }

  function varietyFor(speciesId: Id, typed: string): Variety {
    const name = typed || UNSPECIFIED_VARIETY;
    const known = varieties.find((v) => v.speciesId === speciesId && simplify(v.name) === simplify(name));
    if (known) return known;
    const created: Variety = { id: newId(), updatedAt: now, speciesId, name, notes: '' };
    varieties.push(created);
    varietiesById.set(created.id, created);
    plan.varieties.push(created);
    return created;
  }

  // Each crop or harvest of the app answers for one line only: two real identical lines both go in.
  const usedPlantings = new Set<Id>();
  const usedHarvests = new Set<Id>();

  each(PLANTINGS_SHEET, rows.plantings, (row) => {
    const species = findSpecies(row.species);
    const startOn = parseDay(row.startOn);
    if (!startOn) throw new RowError(row.startOn ? `« ${row.startOn} » n'est pas une date (jour/mois/année).` : 'La date de plantation manque.');
    const endOn = row.endOn ? parseDay(row.endOn) : null;
    if (row.endOn && !endOn) throw new RowError(`« ${row.endOn} » n'est pas une date (jour/mois/année).`);
    if (endOn) {
      const wrong = endDateError({ startOn }, endOn);
      if (wrong) throw new RowError(wrong);
    }
    if (!row.bed) throw new RowError('La planche manque.');

    const variety = simplify(row.variety || UNSPECIFIED_VARIETY);
    const known = data.plantings.find(
      (p) =>
        !usedPlantings.has(p.id) &&
        p.startOn === startOn &&
        speciesOf(p) === species.id &&
        varietyKey(p) === variety &&
        bedCode(p) === simplify(row.bed),
    );
    if (known) {
      usedPlantings.add(known.id);
      if (known.endOn === null && endOn) {
        const ended = { ...known, endOn, updatedAt: now };
        plan.ended.push(ended);
        plantings = plantings.map((p) => (p.id === known.id ? ended : p));
      } else plan.known++;
      return;
    }

    const bed = findBed(row.bed);
    const origin: PlantingOrigin | null = row.origin ? keyOf(ORIGIN_LABELS, row.origin) : 'bought';
    if (origin === 'batch') throw new RowError('Un lot de semis se place depuis l\'écran Semis. Choisis « Semis direct » ou « Plants achetés ».');
    if (!origin) throw new RowError(`Origine « ${row.origin} » inconnue. Choisis « Semis direct » ou « Plants achetés ».`);
    const share: BedShare | null = row.share ? keyOf(SHARE_LABELS, row.share) : 'whole';
    if (!share) throw new RowError(`Place prise « ${row.share} » inconnue. Choisis dans la liste.`);
    const plantCount = row.plantCount ? parseNumber(row.plantCount) : null;
    if (row.plantCount && (plantCount === null || !isCount(plantCount, 1))) {
      throw new RowError('Le nombre de plants doit être un nombre entier.');
    }

    const planting: Planting = {
      id: newId(),
      updatedAt: now,
      varietyId: varietyFor(species.id, row.variety).id,
      bedId: bed.id,
      origin,
      batchId: null,
      startOn,
      endOn,
      share,
      plantCount,
      placedDespiteAlert: false,
      slots: [],
    };
    plan.plantings.push(planting);
    plantings.push(planting);
    if (!endOn && !species.perennial && daysBetween(startOn, today) > LONG_AGO_DAYS) {
      plan.warnings.push({
        sheet: PLANTINGS_SHEET,
        line: row.line,
        message: `${species.name} sans date de fin : l'appli la compte encore en place aujourd'hui.`,
      });
    }
  });

  each(HARVESTS_SHEET, rows.harvests, (row) => {
    const species = findSpecies(row.species);
    const harvestedOn = parseDay(row.harvestedOn);
    if (!harvestedOn) throw new RowError(row.harvestedOn ? `« ${row.harvestedOn} » n'est pas une date (jour/mois/année).` : 'La date de récolte manque.');
    const quantity = parseNumber(row.quantity);
    const wrong = harvestError({ harvestedOn, quantity }, today);
    if (wrong || quantity === null) throw new RowError(wrong ?? 'La quantité manque.');
    const unit = parseUnit(row.unit);
    if (!unit) throw new RowError(`Choisis une unité : ${UNITS.map((u) => UNIT_LABELS[u]).join(', ')}.`);

    let crops = plantings.filter(
      (p) =>
        speciesOf(p) === species.id &&
        (!row.bed || bedCode(p) === simplify(row.bed)) &&
        (!row.variety || varietyKey(p) === simplify(row.variety)),
    );

    const ids = new Set(crops.map((p) => p.id));
    const known = data.harvests.find(
      (h) => !usedHarvests.has(h.id) && ids.has(h.plantingId) && h.harvestedOn === harvestedOn && h.quantity === quantity && h.unit === unit,
    );
    if (known) {
      usedHarvests.add(known.id);
      plan.known++;
      return;
    }

    // R11: a harvest belongs to a crop in place on that day.
    crops = crops.filter((p) => inPlaceOn(p, harvestedOn));
    if (crops.length === 0) {
      const what = [row.species, row.variety].filter(Boolean).join(' ');
      throw new RowError(`${what}${row.bed ? ` sur ${row.bed}` : ''} : pas de culture en place ce jour-là. Vérifie la feuille ${PLANTINGS_SHEET}.`);
    }
    if (!row.variety && new Set(crops.map((p) => p.varietyId)).size > 1) {
      const unspecified = crops.filter((p) => varietyKey(p) === simplify(UNSPECIFIED_VARIETY));
      if (unspecified.length > 0) crops = unspecified;
    }
    if (new Set(crops.map((p) => p.bedId)).size > 1) throw new RowError(`${species.name} : plusieurs planches possibles. Écris la planche.`);
    if (new Set(crops.map((p) => p.varietyId)).size > 1) throw new RowError(`${species.name} : plusieurs variétés possibles. Écris la variété.`);
    const crop = crops.reduce((a, b) => (b.startOn > a.startOn ? b : a));
    plan.harvests.push({ id: newId(), updatedAt: now, plantingId: crop.id, harvestedOn, quantity, unit, note: row.note });
  });

  // R3: a crop the rotation advises against keeps its mark, as when it is placed on the plan.
  const { alertFor } = rotation({ ...data, varieties, plantings, currentSeason: seasonOf(today) });
  plan.plantings = plan.plantings.map((p) => ({ ...p, placedDespiteAlert: alertFor(p.bedId, p.varietyId, seasonOf(p.startOn)) !== null }));
  return plan;
}

/** Every crop and harvest of the garden, as lines of the workbook, oldest first. */
export function exportRows(data: GardenData): ExcelRows {
  const beds = new Map(data.beds.map((b) => [b.id, b]));
  const varieties = new Map(data.varieties.map((v) => [v.id, v]));
  const species = new Map(data.species.map((s) => [s.id, s]));
  const plantings = new Map(data.plantings.map((p) => [p.id, p]));
  const crop = (p: Planting | undefined) => {
    const variety = p && varieties.get(p.varietyId);
    return {
      species: (variety && species.get(variety.speciesId)?.name) ?? '',
      variety: variety && variety.name !== UNSPECIFIED_VARIETY ? variety.name : '',
      bed: (p && beds.get(p.bedId)?.code) ?? '',
    };
  };
  return {
    plantings: [...data.plantings]
      .sort((a, b) => a.startOn.localeCompare(b.startOn))
      .map((p, i) => ({
        line: i + 2,
        ...crop(p),
        startOn: p.startOn,
        origin: ORIGIN_LABELS[p.origin],
        plantCount: p.plantCount === null ? '' : String(p.plantCount),
        share: SHARE_LABELS[p.share],
        endOn: p.endOn ?? '',
      })),
    harvests: [...data.harvests]
      .sort((a, b) => a.harvestedOn.localeCompare(b.harvestedOn))
      .map((h, i) => ({
        line: i + 2,
        harvestedOn: h.harvestedOn,
        ...crop(plantings.get(h.plantingId)),
        quantity: String(h.quantity),
        unit: UNIT_LABELS[h.unit],
        note: h.note,
      })),
  };
}

function daysBetween(from: IsoDate, to: IsoDate): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}
