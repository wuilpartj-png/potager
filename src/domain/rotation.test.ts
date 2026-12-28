import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';
import type { Bed, Planting, Variety } from './model.ts';
import { alertSentences, isPlanned, plantingSeasons, rotation, type RotationInput } from './rotation.ts';

const { families, species } = defaultCatalog();

const variety = (id: string, speciesKey: string): Variety => ({
  id,
  updatedAt: 0,
  speciesId: `species-${speciesKey}`,
  name: id,
  notes: '',
});

const varieties = [
  variety('tomato', 'tomato'),
  variety('potato', 'potato'),
  variety('cabbage', 'cabbage'),
  variety('strawberry', 'strawberry'),
];

const bed = (id: string, replacesBedIds: string[] = [], archived = false): Bed => ({
  id,
  updatedAt: 0,
  gardenId: 'g1',
  code: id,
  width: 1.2,
  length: 5,
  position: { x: 0, y: 0 },
  rotation: 0,
  archived,
  replacesBedIds,
  grid: null,
});

let count = 0;
const planting = (bedId: string, varietyId: string, startOn: string, endOn: string | null): Planting => ({
  id: `p${++count}`,
  updatedAt: 0,
  varietyId,
  bedId,
  origin: 'direct',
  batchId: null,
  startOn,
  endOn,
  share: 'whole',
  plantCount: null,
  placedDespiteAlert: false,
  slots: [],
});

function input(plantings: Planting[], beds: Bed[] = [bed('A1')]): RotationInput {
  return { beds, plantings, varieties, species, families, currentSeason: 2027 };
}

describe('crop rotation', () => {
  it('end criterion of lot 4: a tomato on a bed that bore a Solanaceae less than 4 years ago gives the alert', () => {
    const r = rotation(input([planting('A1', 'potato', '2024-04-10', '2024-08-20')]));
    expect(r.alertFor('A1', 'tomato', 2027)).toMatchObject({
      family: { commonName: 'Solanacées' },
      lastSeason: 2024,
      returnYears: 4,
      returnSeason: 2028,
    });
    expect(r.placement('A1', 'tomato', '2027-05-15').status).toBe('too-early');
    const alert = r.alertFor('A1', 'tomato', 2027)!;
    expect(alertSentences(alert, 'Tomate', 2027, 2027)).toEqual({
      title: 'Pas de tomate ici cette année.',
      detail: 'Des Solanacées y ont poussé en 2024. Attends 2028 pour y revenir.',
    });
  });

  it('words the alert for a past season, and elides before a vowel', () => {
    const r = rotation(input([planting('A1', 'potato', '2024-04-10', '2024-08-20')]));
    const alert = r.alertFor('A1', 'tomato', 2026)!;
    expect(alertSentences(alert, 'Aubergine', 2026, 2027).title).toBe("Pas d'aubergine ici en 2026.");
  });

  it('lets the family come back once its delay has passed (R2)', () => {
    const r = rotation(input([planting('A1', 'potato', '2023-04-10', '2023-08-20')]));
    expect(r.alertFor('A1', 'tomato', 2027)).toBeNull();
    expect(r.placement('A1', 'tomato', '2027-05-15')).toMatchObject({ status: 'free', alert: null, inPlace: [] });
  });

  it('only looks at past seasons, and gives the last one (R2)', () => {
    const r = rotation(
      input([
        planting('A1', 'tomato', '2023-05-15', '2023-10-01'),
        planting('A1', 'potato', '2025-04-10', '2025-08-20'),
        planting('A1', 'tomato', '2027-05-15', '2027-10-01'),
      ]),
    );
    expect(r.alertFor('A1', 'tomato', 2027)).toMatchObject({ lastSeason: 2025, returnSeason: 2029 });
    expect(r.alertFor('A1', 'cabbage', 2027)).toBeNull();
  });

  it('lists the families of a bed in a season and those to avoid next season (R1)', () => {
    const r = rotation(
      input([
        planting('A1', 'potato', '2027-04-10', '2027-07-20'),
        planting('A1', 'cabbage', '2027-07-25', '2027-11-30'),
      ]),
    );
    expect(r.families('A1', 2027).map((f) => f.commonName)).toEqual(['Solanacées', 'Brassicacées']);
    expect(r.blockedFamilies('A1', 2028).map((a) => [a.family.commonName, a.returnSeason])).toEqual([
      ['Brassicacées', 2031],
      ['Solanacées', 2031],
    ]);
  });

  it('counts a crop spanning two years in both seasons, and one still in place up to today (R7)', () => {
    expect(plantingSeasons({ startOn: '2025-10-15', endOn: '2026-06-30' }, 2027)).toEqual([2025, 2026]);
    expect(plantingSeasons({ startOn: '2026-10-15', endOn: null }, 2027)).toEqual([2026, 2027]);
    expect(plantingSeasons({ startOn: '2028-03-01', endOn: null }, 2027)).toEqual([2028]);

    const r = rotation(input([planting('A1', 'cabbage', '2026-10-15', null)]));
    const [crop] = r.crops('A1', 2027);
    expect(crop).toMatchObject({ fromBefore: true, goesOn: false, family: { commonName: 'Brassicacées' } });
    expect(r.crops('A1', 2026)[0]).toMatchObject({ fromBefore: false, goesOn: true });
  });

  it('keeps perennials out of rotation (R4)', () => {
    const r = rotation(
      input([
        planting('A1', 'strawberry', '2023-04-01', null),
        planting('A1', 'strawberry', '2026-04-01', '2026-09-01'),
      ]),
    );
    expect(r.crops('A1', 2026).every((c) => c.outOfRotation)).toBe(true);
    expect(r.families('A1', 2026)).toEqual([]);
    expect(r.blockedFamilies('A1', 2027)).toEqual([]);
    expect(r.alertFor('A1', 'strawberry', 2027)).toBeNull();
  });

  it('gives a new bed the history of the beds it replaces, at any depth (R5, R13)', () => {
    const beds = [bed('X1', [], true), bed('Y1', ['X1'], true), bed('A1', ['Y1', 'X2']), bed('X2', [], true)];
    const r = rotation(input([planting('X1', 'tomato', '2025-05-15', '2025-10-01')], beds));
    expect(r.lineage('A1').sort()).toEqual(['A1', 'X1', 'X2', 'Y1']);
    expect(r.alertFor('A1', 'potato', 2027)).toMatchObject({ lastSeason: 2025, returnSeason: 2029 });
    expect(r.alertFor('X2', 'potato', 2027)).toBeNull();
  });

  it('survives a loop in replacesBedIds', () => {
    const r = rotation(input([], [bed('A1', ['B1']), bed('B1', ['A1'])]));
    expect(r.lineage('A1').sort()).toEqual(['A1', 'B1']);
  });

  it('marks a bed with a crop in place on the day as occupied, but too early wins (R3: it never blocks)', () => {
    const r = rotation(
      input([
        planting('A1', 'cabbage', '2027-03-01', '2027-06-30'),
        planting('A1', 'potato', '2026-04-10', '2026-08-20'),
      ]),
    );
    const tooEarly = r.placement('A1', 'tomato', '2027-05-15');
    expect(tooEarly).toMatchObject({ status: 'too-early', alert: { lastSeason: 2026 } });
    expect(tooEarly.inPlace).toHaveLength(1);
    expect(r.placement('A1', 'cabbage', '2027-05-15')).toMatchObject({ status: 'occupied', alert: null });
    expect(r.placement('A1', 'strawberry', '2027-05-15')).toMatchObject({ status: 'occupied', alert: null });
    expect(r.placement('A1', 'strawberry', '2027-05-15').inPlace).toHaveLength(1);
    expect(r.placement('A1', 'strawberry', '2027-07-01').status).toBe('free');
  });
});

describe('isPlanned', () => {
  it('is true only after today: a crop planted today is in place', () => {
    const on = (startOn: string) => isPlanned({ startOn }, '2026-12-28');
    expect([on('2026-12-27'), on('2026-12-28'), on('2026-12-29')]).toEqual([false, false, true]);
  });
});
