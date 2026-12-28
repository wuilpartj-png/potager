/**
 * Changes of the data shape, row by row. Used by the file (fileFormat.ts › MIGRATIONS)
 * and by the browser database (db.ts › upgrade), so that both stay the same.
 */

import { defaultSpacing } from '../domain/catalog.ts';

type Row = Record<string, unknown>;

function isObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPoint(value: unknown): value is { x: number; y: number } {
  return isObject(value) && typeof value.x === 'number' && typeof value.y === 'number';
}

/** Version 2: species get notes ("Mes notes" of the plant page). */
export function speciesV2(row: Row): Row {
  return typeof row.notes === 'string' ? row : { ...row, notes: '' };
}

/** Version 3: the background becomes a placed picture. */
export function terrainV3(row: Row): Row {
  const { pixelsPerMeter, background, ...rest } = row;
  const file = typeof background === 'string' ? background : null;
  return {
    ...rest,
    outline: Array.isArray(rest.outline) ? rest.outline : [],
    northAngle: typeof rest.northAngle === 'number' ? rest.northAngle : 0,
    background:
      file && typeof pixelsPerMeter === 'number'
        ? { file, width: 0, height: 0, x: 0, y: 0, rotation: 0, pixelsPerMeter, opacity: 0.5, visible: true, reference: null }
        : isObject(background)
          ? background
          : null,
  };
}

/** Version 3: more kinds of decor (tree → deciduous-tree, tank → water). */
export function decorV3(row: Row): Row {
  if (row.kind === 'tree') return { ...row, kind: 'deciduous-tree' };
  if (row.kind === 'tank') return { ...row, kind: 'water' };
  return row;
}

/** Version 3: a garden becomes a rectangle that can be turned (lot 3, option 1.a). */
export function gardenV3(row: Row, index: number): Row {
  if (typeof row.width === 'number') return row;
  const { outline, ...rest } = row;
  const points = Array.isArray(outline) ? outline.filter(isPoint) : [];
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = points.length
    ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    : [0, 4, 0, 4];
  return {
    ...rest,
    position: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 },
    width: Math.max(x1 - x0, 0.5),
    length: Math.max(y1 - y0, 0.5),
    rotation: 0,
    letter: String.fromCharCode(65 + (index % 26)),
    layout: null,
  };
}

/**
 * Version 4: a sowing batch follows the mockup (lot 4, choice 1.a): a place (indoors, greenhouse,
 * outdoors), a container (tray, pots, plugs) and whether it is transplanted. The old "place" mixed
 * both: pots and tray were indoors, the greenhouse used a tray.
 */
export function sowingBatchV4(row: Row): Row {
  if (typeof row.container === 'string' && typeof row.toTransplant === 'boolean') return row;
  const old = row.place;
  const place = old === 'greenhouse' || old === 'outdoors' ? old : 'indoors';
  const container = old === 'pots' ? 'pots' : old === 'plugs' ? 'plugs' : 'tray';
  return {
    ...row,
    place,
    container: typeof row.container === 'string' ? row.container : container,
    toTransplant: typeof row.toTransplant === 'boolean' ? row.toTransplant : true,
  };
}

/** Version 5: the preferences remember the season opened ahead of time (lot 6b, R15). */
export function settingsV5(row: Row): Row {
  return row.id !== 'preferences' || 'openedSeason' in row ? row : { ...row, openedSeason: null };
}

/**
 * Version 6 (lot P1): fences (kind "fence", a broken line). No row of version 5 changes; the new
 * version keeps an older app from opening a plan with fences it cannot draw.
 */
export function decorV6(row: Row): Row {
  return row;
}

/** Version 7 (lot P2): species get their spacing, filled for the starting species. */
export function speciesV7(row: Row): Row {
  if ('plantSpacing' in row) return row;
  const spacing = typeof row.id === 'string' ? defaultSpacing(row.id) : null;
  return { ...row, plantSpacing: spacing?.plantSpacing ?? null, rowSpacing: spacing?.rowSpacing ?? null, spacingSource: spacing?.spacingSource ?? '' };
}

/** Version 7 (lot P2): a bed is not cut into places yet. */
export function bedV7(row: Row): Row {
  return 'grid' in row ? row : { ...row, grid: null };
}

/** Version 7 (lot P2): a crop has no plant on a place yet. */
export function plantingV7(row: Row): Row {
  return Array.isArray(row.slots) ? row : { ...row, slots: [] };
}

/** Version 8 (lot S): the gardener can change the periods of a species; none is changed yet. */
export function speciesV8(row: Row): Row {
  return 'periods' in row ? row : { ...row, periods: null };
}

function mapRows(data: Row, table: string, change: (row: Row, index: number) => Row): unknown {
  const rows = data[table];
  return Array.isArray(rows) ? rows.map((row: unknown, i) => (isObject(row) ? change(row, i) : row)) : rows;
}

/** File migrations, keyed by the version migrated from. */
export const FILE_MIGRATIONS: Readonly<Record<number, (data: Row) => Row>> = {
  1: (data) => ({ ...data, species: mapRows(data, 'species', speciesV2) }),
  2: (data) => ({
    ...data,
    terrain: mapRows(data, 'terrain', terrainV3),
    decor: mapRows(data, 'decor', decorV3),
    gardens: mapRows(data, 'gardens', gardenV3),
  }),
  3: (data) => ({ ...data, sowingBatches: mapRows(data, 'sowingBatches', sowingBatchV4) }),
  4: (data) => ({ ...data, settings: mapRows(data, 'settings', settingsV5) }),
  5: (data) => ({ ...data, decor: mapRows(data, 'decor', decorV6) }),
  6: (data) => ({
    ...data,
    species: mapRows(data, 'species', speciesV7),
    beds: mapRows(data, 'beds', bedV7),
    plantings: mapRows(data, 'plantings', plantingV7),
  }),
  7: (data) => ({ ...data, species: mapRows(data, 'species', speciesV8) }),
};
