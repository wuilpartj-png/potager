import { describe, expect, it } from 'vitest';
import type { Harvest, Planting, SowingBatch } from './model.ts';
import { calendarEvents, dayBefore, timelineRows, type TimelineData } from './timeline.ts';

const batch: SowingBatch = {
  id: 'b1',
  updatedAt: 1,
  varietyId: 'v-tom',
  sownOn: '2026-03-10',
  place: 'indoors',
  container: 'pots',
  seedsSown: 10,
  toTransplant: true,
  transplantedOn: '2026-04-05',
  plantsTransplanted: 8,
  losses: 0,
  notes: '',
};
const planting = (p: Partial<Planting>): Planting => ({
  id: 'p1',
  updatedAt: 1,
  varietyId: 'v-tom',
  bedId: 'bed1',
  origin: 'batch',
  batchId: 'b1',
  startOn: '2026-05-20',
  endOn: '2026-10-01',
  share: 'whole',
  plantCount: 8,
  placedDespiteAlert: false,
  slots: [],
  ...p,
});
const harvest = (id: string, on: string): Harvest => ({ id, updatedAt: 1, plantingId: 'p1', harvestedOn: on, quantity: 1, unit: 'kg', note: '' });

const data = (over: Partial<TimelineData> = {}): TimelineData => ({
  plantings: [planting({})],
  batches: [batch],
  harvests: [harvest('h1', '2026-07-15'), harvest('h2', '2026-09-20')],
  beds: [{ id: 'bed1', updatedAt: 1, gardenId: null, code: 'A1', width: 1, length: 4, position: { x: 0, y: 0 }, rotation: 0, archived: false, replacesBedIds: [], grid: null }],
  varieties: [{ id: 'v-tom', updatedAt: 1, speciesId: 's-tom', name: 'Cœur de bœuf', notes: '' }],
  species: [
    {
      id: 's-tom',
      updatedAt: 1,
      name: 'Tomate',
      latinName: '',
      familyId: 'f-sol',
      kind: 'fruit',
      demand: 'high',
      perennial: false,
      icon: 'tomato',
      notes: '',
      plantSpacing: null,
      rowSpacing: null,
      spacingSource: '', periods: null,
    },
  ],
  families: [{ id: 'f-sol', updatedAt: 1, commonName: 'Solanacées', botanicalName: '', returnYears: 4, returnSource: '', colorKey: 'solanaceae' }],
  ...over,
});

describe('frise (Gantt)', () => {
  it('pépinière, en place puis récoltes pour une tomate semée', () => {
    const [row] = timelineRows(data(), 2026, '2026-12-12');
    expect(row?.name).toBe('Tomate Cœur de bœuf');
    expect(row?.bedCode).toBe('A1');
    expect(row?.phases).toEqual([
      { kind: 'nursery', from: '2026-03-10', to: '2026-05-19' },
      { kind: 'growing', from: '2026-05-20', to: '2026-07-14' },
      { kind: 'harvest', from: '2026-07-15', to: '2026-10-01' },
    ]);
  });
  it("une culture sans fin ni récolte va jusqu'à aujourd'hui", () => {
    const [row] = timelineRows(data({ plantings: [planting({ endOn: null })], harvests: [] }), 2026, '2026-08-01');
    expect(row?.phases.at(-1)).toEqual({ kind: 'growing', from: '2026-05-20', to: '2026-08-01' });
  });
  it("un semis pas encore placé reste en pépinière jusqu'à aujourd'hui", () => {
    const rows = timelineRows(data({ plantings: [], harvests: [] }), 2026, '2026-04-01');
    expect(rows).toEqual([expect.objectContaining({ bedCode: null, phases: [{ kind: 'nursery', from: '2026-03-10', to: '2026-04-01' }] })]);
  });
  it("une culture prévue garde sa date, et n'est plus prévue le jour venu", () => {
    const planned = data({ plantings: [planting({ batchId: null, startOn: '2027-05-10', endOn: null })], batches: [], harvests: [] });
    expect(timelineRows(planned, 2026, '2026-12-28')).toEqual([]);
    expect(timelineRows(planned, 2027, '2026-12-28')[0]).toMatchObject({ plannedOn: '2027-05-10', phases: [{ kind: 'growing', from: '2027-05-10', to: '2027-05-10' }] });
    expect(timelineRows(planned, 2027, '2027-05-10')[0]?.plannedOn).toBeNull();
  });
  it("coupe à l'année demandée", () => {
    const garlic = planting({ id: 'p2', batchId: null, startOn: '2025-10-20', endOn: '2026-07-01' });
    const rows = timelineRows(data({ plantings: [garlic], batches: [], harvests: [] }), 2026, '2026-12-12');
    expect(rows[0]?.phases).toEqual([{ kind: 'growing', from: '2026-01-01', to: '2026-07-01' }]);
    expect(timelineRows(data(), 2024, '2026-12-12')).toEqual([]);
  });
  it('la veille passe les mois et les années', () => {
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
    expect(dayBefore('2026-01-01')).toBe('2025-12-31');
  });
});

describe('calendrier', () => {
  it('liste les étapes datées dans la période, dans l’ordre', () => {
    const events = calendarEvents(data(), '2026-03-01', '2026-07-31');
    expect(events.map((e) => `${e.on} ${e.kind}`)).toEqual(['2026-03-10 sowing', '2026-04-05 transplant', '2026-05-20 planting', '2026-07-15 harvest']);
  });
  it('une seule récolte par culture et par jour', () => {
    const events = calendarEvents(data({ harvests: [harvest('h1', '2026-07-15'), harvest('h3', '2026-07-15')] }), '2026-07-01', '2026-07-31');
    expect(events).toHaveLength(1);
  });
});
