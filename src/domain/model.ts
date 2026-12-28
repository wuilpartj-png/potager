/**
 * Data model (docs/cahier-des-charges.md › Modèle de données), file format 8 (src/data/fileFormat.ts).
 * Pure types and defaults: no React, no Dexie.
 *
 * Every object has a unique id and a modification date, to prepare the PC/phone sync of V2.
 */

import type { SpeciesPeriods } from './growingPeriods.ts';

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
  /** A fence (lot P1): points relative to position, before rotation; thickness in meters. */
  | { kind: 'polyline'; points: Point[]; thickness: number }
  /** A dimension line: from position to position + end, drawn offset meters aside. */
  | { kind: 'segment'; end: Point; offset: number };

/** A known measure on the background picture: two points (pixels of the picture) and their real distance. */
export interface ScaleReference {
  a: Point;
  b: Point;
  /** Meters. */
  length: number;
}

/** Picture under the plan (a capture of the land), scaled with a known measure. */
export interface PlanBackground {
  /** File name in the Potager folder, e.g. "fond-de-plan.jpg". */
  file: string;
  /** Size of the picture, in pixels. */
  width: number;
  height: number;
  /** Top-left corner of the picture, in meters. */
  x: number;
  y: number;
  /** Degrees, clockwise. */
  rotation: number;
  pixelsPerMeter: number;
  /** 0 to 1. */
  opacity: number;
  visible: boolean;
  reference: ScaleReference | null;
}

/** The land: its outline and the background of the plan. There is only one (id TERRAIN_ID). */
export interface Terrain extends Entity {
  /** Corners of the property, in meters, in drawing order (A, B, C…). Empty until drawn. */
  outline: Point[];
  background: PlanBackground | null;
  /** Direction of north, in degrees clockwise from the top of the screen. */
  northAngle: number;
}

export const TERRAIN_ID = 'terrain';

/** The land before anything is drawn. */
export function emptyTerrain(): Terrain {
  return { id: TERRAIN_ID, updatedAt: 0, outline: [], background: null, northAngle: 0 };
}

export type DecorKind =
  | 'deciduous-tree'
  | 'fruit-tree'
  | 'conifer'
  | 'shrub'
  | 'hedge'
  | 'house'
  | 'shed'
  | 'greenhouse'
  | 'terrace'
  | 'water'
  | 'compost'
  | 'path'
  | 'text'
  | 'dimension'
  /** Lot P1, file format 6: a broken line drawn point by point. */
  | 'fence';

/** Trees, hedges, buildings, water, compost, paths, labels, dimensions (mockup: Amenager, Terrain). */
export interface DecorItem extends Entity {
  kind: DecorKind;
  /**
   * Centered on position. A text uses a rectangle: its height is the size of the letters.
   * A dimension uses a segment, from position.
   */
  shape: Shape;
  /** Center (start of a dimension), in meters. */
  position: Point;
  /** Degrees, clockwise. */
  rotation: number;
  /** Label; for a text, the text itself. */
  name: string;
}

/** How a garden was last cut into beds (shown again in the panel). */
export interface BedLayout {
  /** Vertical: beds side by side across the width. Horizontal: stacked along the length. */
  direction: 'vertical' | 'horizontal';
  count: number;
  /** Meters. */
  bedWidth: number;
  /** Path between two beds ("passe-pied"), meters. */
  pathWidth: number;
  /** Margin inside the garden edge ("bordure"), meters. */
  border: number;
}

/** A rectangular zone that groups beds ("potager"), which can be turned (option 1.a of lot 3). */
export interface Garden extends Entity {
  name: string;
  /** Center, in meters. */
  position: Point;
  /** Meters, along the garden's own x axis. */
  width: number;
  /** Meters, along its own y axis. */
  length: number;
  /** Degrees, clockwise. */
  rotation: number;
  /** Letter of its bed codes: A for A1, A2… */
  letter: string;
  layout: BedLayout | null;
}

/** A fixed rectangle, the unit of crop rotation ("planche"). Centered on position. */
export interface Bed extends Entity {
  /** Null for a bed placed alone, outside any garden. */
  gardenId: Id | null;
  /** A1, A2… */
  code: string;
  /** Meters, along the bed's own y axis. */
  length: number;
  /** Meters, along its own x axis. */
  width: number;
  position: Point;
  /** Degrees, clockwise. */
  rotation: number;
  /** R5, R13: a redrawn bed is archived with its history. */
  archived: boolean;
  /** R5: the beds this one replaces, whose history it takes over. */
  replacesBedIds: Id[];
  /** Places of the plants (lot P2, file format 7); null until the bed is cut into places. */
  grid: BedGrid | null;
}

/**
 * Places of the plants on a bed (lot P2): rows along the length of the bed, side by side across its
 * width, centered. Place number = row × perRow + place in the row, from 0.
 */
export interface BedGrid {
  rows: number;
  perRow: number;
  /** Centimeters between two rows (across the width). */
  rowSpacing: number;
  /** Centimeters between two plants of a row (along the length). */
  plantSpacing: number;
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
  /** Centimeters between two plants of a row; null when not known (lot P2, file format 7). */
  plantSpacing: number | null;
  /** Centimeters between two rows; null when not known. */
  rowSpacing: number | null;
  /** Where the spacing comes from (like the rotation delays, R6). */
  spacingSource: string;
  /** Months chosen by the gardener; null: the advised ones apply (lot S, file format 8). */
  periods: SpeciesPeriods | null;
}

export interface Variety extends Entity {
  speciesId: Id;
  name: string;
  notes: string;
}

/** Where the seeds were sown (file format 4, mockup: Semis). */
export type SowingPlace = 'indoors' | 'greenhouse' | 'outdoors';

/** What they were sown in (file format 4). */
export type SowingContainer = 'tray' | 'pots' | 'plugs';

/** Seeds sown in pots, in a tray or in the greenhouse ("lot de semis"). */
export interface SowingBatch extends Entity {
  varietyId: Id;
  sownOn: IsoDate;
  place: SowingPlace;
  container: SowingContainer;
  seedsSown: number;
  /** False when the plants go to the bed without being transplanted first ("Sans repiquage"). */
  toTransplant: boolean;
  transplantedOn: IsoDate | null;
  plantsTransplanted: number | null;
  /** R9: plants lost since the last step (sowing, or transplanting, which counts the plants again). */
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
  /** Places of the bed grid where its plants still are (lot P2, file format 7); empty when not placed one by one. */
  slots: number[];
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
  /** R15: season opened ahead of time with "Ouvrir la saison" (file format 5); null = the year of today. */
  openedSeason: number | null;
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
    openedSeason: null,
  };
}

/** A new unique id. */
export function newId(): Id {
  return crypto.randomUUID();
}
