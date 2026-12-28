import { describe, expect, it } from 'vitest';
import { bedV7, decorV6, plantingV7, settingsV5, sowingBatchV4, speciesV7, speciesV8 } from './migrations.ts';
import {
  CURRENT_FORMAT_VERSION,
  FileFormatError,
  MAX_FILE_BYTES,
  MESSAGES,
  parse,
  serialize,
} from './fileFormat.ts';
import { DATA_TABLES, emptySnapshot } from './schema.ts';
import { sampleSnapshot } from './testData.ts';

const changedAt = Date.parse('2026-12-01T14:02:00.000Z');

function fileText(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    app: 'mon-potager',
    formatVersion: CURRENT_FORMAT_VERSION,
    changedAt: '2026-12-01T14:02:00.000Z',
    appVersion: '0.2.0',
    data: emptySnapshot(),
    ...overrides,
  });
}

function refusal(text: string): string {
  try {
    parse(text);
  } catch (error) {
    expect(error).toBeInstanceOf(FileFormatError);
    return (error as Error).message;
  }
  throw new Error('the file was accepted');
}

describe('potager.json format', () => {
  it('reads back what it writes', () => {
    const data = sampleSnapshot();
    const parsed = parse(serialize(data, changedAt, '0.2.0'));
    expect(parsed).toEqual({ changedAt, formatVersion: CURRENT_FORMAT_VERSION, data });
  });

  it('writes the app name, the format version and every table', () => {
    const file = JSON.parse(serialize(emptySnapshot(), changedAt, '0.2.0'));
    expect(file.app).toBe('mon-potager');
    expect(file.formatVersion).toBe(8);
    expect(file.changedAt).toBe('2026-12-01T14:02:00.000Z');
    expect(Object.keys(file.data)).toEqual([...DATA_TABLES]);
  });

  it('refuses a file that is not JSON or not from the app', () => {
    expect(refusal('hello')).toBe(MESSAGES.notOurs);
    expect(refusal('[]')).toBe(MESSAGES.notOurs);
    expect(refusal(fileText({ app: 'other-app' }))).toBe(MESSAGES.notOurs);
  });

  it('refuses a file that is too big, before reading it', () => {
    expect(refusal(' '.repeat(MAX_FILE_BYTES + 1))).toBe(MESSAGES.tooBig);
  });

  it('refuses a file from a newer version of the app', () => {
    expect(refusal(fileText({ formatVersion: CURRENT_FORMAT_VERSION + 1 }))).toBe(MESSAGES.newer);
  });

  it('refuses damaged files', () => {
    expect(refusal(fileText({ formatVersion: 'one' }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ changedAt: 'yesterday' }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: [] }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: 'A1' } }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: [{ code: 'A1', updatedAt: 1 }] } }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: [{ id: 'b', updatedAt: '1' }] } }))).toBe(MESSAGES.damaged);
    const twice = [
      { id: 'b', updatedAt: 1 },
      { id: 'b', updatedAt: 2 },
    ];
    expect(refusal(fileText({ data: { beds: twice } }))).toBe(MESSAGES.damaged);
  });

  it('fills missing tables and drops unknown ones', () => {
    const parsed = parse(fileText({ data: { beds: [{ id: 'b', updatedAt: 1 }], photos: [{}] } }));
    expect(parsed.data.beds).toHaveLength(1);
    expect(parsed.data.harvests).toEqual([]);
    expect(Object.keys(parsed.data)).toEqual([...DATA_TABLES]);
  });

  it('migrates an older file step by step', () => {
    // Pretend the app is at version 2, and version 1 named the beds "plots".
    const migrations = {
      1: (data: Record<string, unknown>) => {
        const { plots, ...rest } = data;
        return { ...rest, beds: plots };
      },
    };
    const text = fileText({ formatVersion: 1, data: { plots: [{ id: 'b', updatedAt: 1 }] } });
    const parsed = parse(text, { migrations, currentVersion: 2 });
    expect(parsed.formatVersion).toBe(1);
    expect(parsed.data.beds).toEqual([{ id: 'b', updatedAt: 1 }]);
  });

  it('reads a version 1 file: species get empty notes', () => {
    const { notes: _notes, ...tomato } = sampleSnapshot().species[0]!;
    const text = fileText({ formatVersion: 1, data: { species: [tomato] } });
    const parsed = parse(text);
    expect(parsed.formatVersion).toBe(1);
    expect(parsed.data.species).toEqual([{ ...tomato, notes: '' }]);
  });

  it('reads a version 2 file: placed background, new decor kinds, rectangular gardens', () => {
    const text = fileText({
      formatVersion: 2,
      data: {
        terrain: [{ id: 'terrain', updatedAt: 1, outline: [], background: null, pixelsPerMeter: null, northAngle: 0 }],
        decor: [{ id: 'd1', updatedAt: 1, kind: 'tank', shape: { kind: 'circle', radius: 1 }, position: { x: 0, y: 0 }, rotation: 0, name: '' }],
        gardens: [{ id: 'g1', updatedAt: 1, name: 'Potager', outline: [{ x: 1, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 8 }, { x: 1, y: 8 }] }],
      },
    });
    const { data } = parse(text);
    expect(data.terrain[0]).toEqual({ id: 'terrain', updatedAt: 1, outline: [], background: null, northAngle: 0 });
    expect(data.decor[0]?.kind).toBe('water');
    expect(data.gardens[0]).toMatchObject({ position: { x: 3, y: 5 }, width: 4, length: 6, rotation: 0, letter: 'A', layout: null });
    expect(data.gardens[0]).not.toHaveProperty('outline');
  });

  it('reads a version 3 file: a sowing batch gets a place, a container and "to transplant"', () => {
    const batch = { id: 'lot', updatedAt: 1, varietyId: 'v', sownOn: '2026-03-01', seedsSown: 20, losses: 0, notes: '' };
    const text = fileText({
      formatVersion: 3,
      data: {
        sowingBatches: [
          { ...batch, id: 'a', place: 'pots' },
          { ...batch, id: 'b', place: 'tray' },
          { ...batch, id: 'c', place: 'greenhouse' },
        ],
      },
    });
    const rows = parse(text).data.sowingBatches.map(({ id, place, container, toTransplant }) => ({ id, place, container, toTransplant }));
    expect(rows).toEqual([
      { id: 'a', place: 'indoors', container: 'pots', toTransplant: true },
      { id: 'b', place: 'indoors', container: 'tray', toTransplant: true },
      { id: 'c', place: 'greenhouse', container: 'tray', toTransplant: true },
    ]);
    // A batch already in format 4 is left as it is.
    const v4 = { ...batch, place: 'outdoors', container: 'plugs', toTransplant: false };
    expect(sowingBatchV4(v4)).toEqual(v4);
  });

  it('reads a version 4 file: the preferences get no season opened ahead of time', () => {
    const prefs = { id: 'preferences', updatedAt: 1, defaultUnit: 'kg', frostEnd: '05-15', weeklyBackup: true, backupsToKeep: 8 };
    const parsed = parse(fileText({ formatVersion: 4, data: { settings: [prefs] } }));
    expect(parsed.data.settings[0]).toEqual({ ...prefs, openedSeason: null });
    // Preferences already in format 5 are left as they are.
    const v5 = { ...prefs, openedSeason: 2027 };
    expect(settingsV5(v5)).toEqual(v5);
  });

  it('reads a version 5 file unchanged: fences are new in version 6', () => {
    const tree = { id: 'd1', updatedAt: 1, kind: 'fruit-tree', shape: { kind: 'circle', radius: 2 }, position: { x: 1, y: 2 }, rotation: 0, name: '' };
    const parsed = parse(fileText({ formatVersion: 5, data: { decor: [tree] } }));
    expect(parsed.formatVersion).toBe(5);
    expect(parsed.data.decor).toEqual([tree]);
    const fence = { ...tree, id: 'd2', kind: 'fence', shape: { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 3, y: 0 }], thickness: 0.1 } };
    expect(decorV6(fence)).toEqual(fence);
    // A version 6 file is refused by an app that reads version 5 only.
    expect(() => parse(fileText({ formatVersion: 6 }), { currentVersion: 5 })).toThrow(MESSAGES.newer);
  });

  it('reads a version 6 file: species get their spacing, beds and crops their places', () => {
    const leek = { id: 'species-leek', updatedAt: 3, name: 'Poireau', notes: '' };
    const own = { id: 'sp-own', updatedAt: 3, name: 'Oca', notes: '' };
    const bed = { id: 'b1', updatedAt: 1, code: 'A1' };
    const crop = { id: 'p1', updatedAt: 1, bedId: 'b1', plantCount: 6 };
    const parsed = parse(fileText({ formatVersion: 6, data: { species: [leek, own], beds: [bed], plantings: [crop] } }));
    expect(parsed.formatVersion).toBe(6);
    expect(parsed.data.species).toEqual([
      { ...leek, plantSpacing: 12, rowSpacing: 30, spacingSource: expect.stringContaining('guides'), periods: null },
      { ...own, plantSpacing: null, rowSpacing: null, spacingSource: '', periods: null },
    ]);
    expect(parsed.data.beds).toEqual([{ ...bed, grid: null }]);
    expect(parsed.data.plantings).toEqual([{ ...crop, slots: [] }]);
    // Values already there are kept.
    const changed = { ...leek, plantSpacing: 15, rowSpacing: 35, spacingSource: 'Mon expérience' };
    expect(speciesV7(changed)).toEqual(changed);
    expect(bedV7({ ...bed, grid: { rows: 3 } })).toEqual({ ...bed, grid: { rows: 3 } });
    expect(plantingV7({ ...crop, slots: [2] })).toEqual({ ...crop, slots: [2] });
    expect(() => parse(fileText({ formatVersion: 7 }), { currentVersion: 6 })).toThrow(MESSAGES.newer);
  });

  it('reads a version 7 file: the periods are the advised ones, and nothing else changes', () => {
    const data = sampleSnapshot();
    const { periods: _periods, ...v7 } = { ...data.species[0]!, notes: 'Mes notes', plantSpacing: 55, spacingSource: 'Moi' };
    const parsed = parse(fileText({ formatVersion: 7, data: { ...data, species: [v7] } }));
    expect(parsed.formatVersion).toBe(7);
    expect(parsed.data).toEqual({ ...data, species: [{ ...v7, periods: null }] });
    // Periods already chosen are kept, also when written and read again.
    const own = { ...v7, periods: { germinate: [], cover: [2], sow: [], plant: [5], harvest: [9, 10] } };
    expect(speciesV8(own)).toEqual(own);
    const species = [own] as typeof data.species;
    expect(parse(serialize({ ...data, species }, changedAt, '1.2.0')).data.species).toEqual(species);
    expect(() => parse(fileText({ formatVersion: 8 }), { currentVersion: 7 })).toThrow(MESSAGES.newer);
  });

  it('refuses an older file when a migration step is missing', () => {
    const text = fileText({ formatVersion: 1 });
    expect(() => parse(text, { migrations: {}, currentVersion: 3 })).toThrow(MESSAGES.damaged);
  });
});
