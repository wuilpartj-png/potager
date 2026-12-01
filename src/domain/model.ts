/**
 * Data model (docs/cahier-des-charges.md › Modèle de données), file format 2 (src/data/fileFormat.ts).
 * Pure types and defaults: no React, no Dexie.
 *
 * Every object has a unique id and a modification date, to prepare the PC/phone sync of V2.
 */

export type Id = string;

/** Calendar date in local time, "YYYY-MM-DD". */
export type IsoDate = string;

export interface Entity {
  id: Id;
  /** Last modification, in milliseconds since 1 January 1970. */
  updatedAt: number;
}

/** A point in meters, in the terrain frame (x to the right, y downward). */
export interface Point {
  x: number;
  y: number;
}

export type Shape =
  | { kind: 'rect'; width: number; height: number }
  | { kind: 'circle'; radius: number }
  | { kind: 'polygon'; points: Point[] }
  | { kind: 'polyline'; points: Point[]; thickness: number };

/** The background of the plan. There is only one. */
export interface Terrain extends Entity {
  outline: Point[];
  /** File name of the background picture in the Potager folder, e.g. "fond-de-plan.jpg". */
  background: string | null;
  /** Pixels of the background picture per meter, set with a known measure. */
  pixelsPerMeter: number | null;
  /** Direction of north, in degrees clockwise from the top of the screen. */
  northAngle: number;
}

export type DecorKind =
  | 'house'
  | 'tree'
  | 'hedge'
  | 'shed'
  | 'greenhouse'
  | 'tank'
  | 'compost'
  | 'path'
  | 'text';

/** House, trees, hedges, shed, greenhouse, tank, compost, paths, labels. */
export interface DecorItem extends Entity {
  kind: DecorKind;
  shape: Shape;
  position: Point;
  /** Degrees, clockwise. */
  rotation: number;
  name: string;
}

/** A free-form zone that groups beds ("potager"). */
export interface Garden extends Entity {
  name: string;
  outline: Point[];
}

/** A fixed rectangle, the unit of crop rotation ("planche"). */
export interface Bed extends Entity {
  gardenId: Id;
  /** A1, A2… */
  code: string;
  /** Meters. */
  length: number;
  /** Meters. */
  width: number;
  position: Point;
  /** Degrees, clockwise. */
  rotation: number;
  /** R5, R13: a redrawn bed is archived with its history. */
  archived: boolean;
  /** R5: the beds this one replaces, whose history it takes over. */
  replacesBedIds: Id[];
}

/** Botanical family: carries the rotation rule. */
export interface Family extends Entity {
  commonName: string;
  botanicalName: string;
  /** Years before the family may come back on a bed (R6); null = kept out of rotation (R4). */
  returnYears: number | null;
  /** Where the delay comes from (R6). */
  returnSource: string;
  /** Color key shared by every screen (DESIGN.md › colors.family), e.g. "solanaceae". */
  colorKey: string;
}

export type SpeciesKind = 'leaf' | 'root' | 'fruit' | 'flower' | 'legume';
export type Demand = 'low' | 'medium' | 'high';

export interface Species extends Entity {
  name: string;
  latinName: string;
  familyId: Id;
  kind: SpeciesKind;
  demand: Demand;
  /** R4: perennial crops stay out of rotation. */
  perennial: boolean;
  /** Key of the pictogram (src/assets), e.g. "tomato". */
  icon: string;
  /** "Mes notes" of the plant page (file format 2). */
  notes: string;
}

export interface Variety extends Entity {
  speciesId: Id;
  name: string;
  notes: string;
}

export type SowingPlace = 'pots' | 'tray' | 'greenhouse';

/** Seeds sown in pots, in a tray or in the greenhouse ("lot de semis"). */
export interface SowingBatch extends Entity {
  varietyId: Id;
  sownOn: IsoDate;
  place: SowingPlace;
  seedsSown: number;
  transplantedOn: IsoDate | null;
  plantsTransplanted: number | null;
  losses: number;
  notes: string;
}

export type PlantingOrigin = 'batch' | 'direct' | 'bought';

/** R8: share of the bed. */
export type BedShare = 'whole' | 'half' | 'third' | 'quarter';

/** A variety installed on a bed, for one or more seasons ("mise en place"). */
export interface Planting extends Entity {
  varietyId: Id;
  bedId: Id;
  origin: PlantingOrigin;
  /** Set when origin is "batch". */
  batchId: Id | null;
  startOn: IsoDate;
  endOn: IsoDate | null;
  share: BedShare;
  plantCount: number | null;
  /** R3: placed although the rotation alert was shown; stays hatched in the history. */
  placedDespiteAlert: boolean;
}

export type HarvestUnit = 'kg' | 'g' | 'pieces' | 'bunches';

export interface Harvest extends Entity {
  plantingId: Id;
  harvestedOn: IsoDate;
  quantity: number;
  unit: HarvestUnit;
  note: string;
}

/** User preferences, saved with the data. A single record. */
export interface Preferences extends Entity {
  id: typeof PREFERENCES_ID;
  /** Unit offered first for a new harvest. */
  defaultUnit: HarvestUnit;
  /** R16: indicative end of frosts, "MM-DD" (mid-May by default). */
  frostEnd: string;
  /** Write a dated copy in the "sauvegardes" folder once a week. */
  weeklyBackup: boolean;
  /** Number of weekly copies kept. */
  backupsToKeep: number;
}

export const PREFERENCES_ID = 'preferences';

export function defaultPreferences(): Preferences {
  return {
    id: PREFERENCES_ID,
    updatedAt: 0,
    defaultUnit: 'kg',
    frostEnd: '05-15',
    weeklyBackup: true,
    backupsToKeep: 8,
  };
}

/** A new unique id. */
export function newId(): Id {
  return crypto.randomUUID();
}
