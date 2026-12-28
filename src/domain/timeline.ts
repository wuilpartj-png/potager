import type { Bed, Family, Harvest, IsoDate, Planting, SowingBatch, Species, Variety } from './model.ts';
import { isPlanned } from './rotation.ts';
import { cropName } from './sowing.ts';

/**
 * Frise (lot 6c, Gantt) and Calendrier (lot 6e): the steps of every crop of a year, worked out from
 * what is already saved: sowing batches, crops placed on a bed and their harvests. Nothing new is
 * stored. "Conservation" has no data yet (no storage date in the file): it is left out.
 */

/** Nursery: from the sowing to the bed. Growing: on the bed, before the first harvest. Harvest: first to last harvest. */
export type PhaseKind = 'nursery' | 'growing' | 'harvest';

export interface Phase {
  kind: PhaseKind;
  from: IsoDate;
  /** Last day, included. */
  to: IsoDate;
}

export interface TimelineRow {
  id: string;
  name: string;
  /** Species of the crop, null if its variety is gone. */
  speciesId: string | null;
  /** Key of its picture, '' if its variety is gone. */
  icon: string;
  /** Family color key, for `family family--<key>`. */
  colorKey: string;
  /** Code of the bed, null for seeds still in the nursery. */
  bedCode: string | null;
  /** Day the crop is planned for, null once it is on its bed. */
  plannedOn: IsoDate | null;
  phases: Phase[];
}

export type EventKind = 'sowing' | 'transplant' | 'planting' | 'harvest' | 'end';

export interface CalendarEvent {
  on: IsoDate;
  kind: EventKind;
  name: string;
  colorKey: string;
}

export interface TimelineData {
  plantings: Planting[];
  batches: SowingBatch[];
  harvests: Harvest[];
  beds: Bed[];
  varieties: Variety[];
  species: Species[];
  families: Family[];
}

const min = (a: IsoDate, b: IsoDate) => (a < b ? a : b);
const max = (a: IsoDate, b: IsoDate) => (a > b ? a : b);

/** The day before, as "YYYY-MM-DD". */
export function dayBefore(iso: IsoDate): IsoDate {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function lookup(data: TimelineData) {
  const variety = new Map(data.varieties.map((v) => [v.id, v]));
  const species = new Map(data.species.map((s) => [s.id, s]));
  const family = new Map(data.families.map((f) => [f.id, f]));
  return (varietyId: string) => {
    const v = variety.get(varietyId);
    const s = v ? species.get(v.speciesId) : undefined;
    return { name: cropName(s, v), speciesId: s?.id ?? null, icon: s?.icon ?? '', colorKey: (s && family.get(s.familyId)?.colorKey) ?? 'unknown' };
  };
}

/** Rows of the Frise for a year: one per crop placed on a bed, one per batch not placed yet. Sorted by start. */
export function timelineRows(data: TimelineData, year: number, today: IsoDate): TimelineRow[] {
  const crop = lookup(data);
  const first = `${year}-01-01`;
  const last = `${year}-12-31`;
  const bedCode = new Map(data.beds.map((b) => [b.id, b.code]));
  const batchById = new Map(data.batches.map((b) => [b.id, b]));
  const harvestsOf = new Map<string, IsoDate[]>();
  for (const h of data.harvests) harvestsOf.set(h.plantingId, [...(harvestsOf.get(h.plantingId) ?? []), h.harvestedOn]);

  const rows: TimelineRow[] = [];
  const placedBatches = new Set<string>();

  for (const p of data.plantings) {
    const phases: Phase[] = [];
    const batch = p.batchId ? batchById.get(p.batchId) : undefined;
    if (batch) placedBatches.add(batch.id);
    if (batch && batch.sownOn < p.startOn) phases.push({ kind: 'nursery', from: batch.sownOn, to: dayBefore(p.startOn) });
    const days = [...(harvestsOf.get(p.id) ?? [])].sort();
    // A crop without an end goes on until today; a planned one only shows its first day.
    const end = p.endOn ?? max(today, p.startOn);
    const firstHarvest = days[0];
    if (firstHarvest && firstHarvest > p.startOn) phases.push({ kind: 'growing', from: p.startOn, to: dayBefore(firstHarvest) });
    if (!firstHarvest) phases.push({ kind: 'growing', from: p.startOn, to: end });
    if (firstHarvest) phases.push({ kind: 'harvest', from: max(firstHarvest, p.startOn), to: max(days[days.length - 1] as IsoDate, p.endOn ?? firstHarvest) });
    const { name, speciesId, icon, colorKey } = crop(p.varietyId);
    rows.push({ id: p.id, name, speciesId, icon, colorKey, bedCode: bedCode.get(p.bedId) ?? null, plannedOn: isPlanned(p, today) ? p.startOn : null, phases });
  }

  for (const b of data.batches) {
    if (placedBatches.has(b.id)) continue;
    const { name, speciesId, icon, colorKey } = crop(b.varietyId);
    rows.push({ id: b.id, name, speciesId, icon, colorKey, bedCode: null, plannedOn: null, phases: [{ kind: 'nursery', from: b.sownOn, to: max(today, b.sownOn) }] });
  }

  return rows
    .map((row) => ({
      ...row,
      phases: row.phases.filter((ph) => ph.to >= first && ph.from <= last).map((ph) => ({ ...ph, from: max(ph.from, first), to: min(ph.to, last) })),
    }))
    .filter((row) => row.phases.length > 0)
    .sort((a, b) => (a.phases[0] as Phase).from.localeCompare((b.phases[0] as Phase).from) || a.name.localeCompare(b.name, 'fr'));
}

/** Dated steps for the Calendrier, between two days included, sorted by day. */
export function calendarEvents(data: TimelineData, from: IsoDate, to: IsoDate): CalendarEvent[] {
  const crop = lookup(data);
  const plantingById = new Map(data.plantings.map((p) => [p.id, p]));
  const events: CalendarEvent[] = [];
  const add = (on: IsoDate | null, kind: EventKind, varietyId: string) => {
    if (on && on >= from && on <= to) {
      const { name, colorKey } = crop(varietyId);
      events.push({ on, kind, name, colorKey });
    }
  };
  for (const b of data.batches) {
    add(b.sownOn, 'sowing', b.varietyId);
    add(b.transplantedOn, 'transplant', b.varietyId);
  }
  for (const p of data.plantings) {
    add(p.startOn, 'planting', p.varietyId);
    add(p.endOn, 'end', p.varietyId);
  }
  // Several harvests of one crop on one day: a single step.
  const seen = new Set<string>();
  for (const h of data.harvests) {
    const p = plantingById.get(h.plantingId);
    if (!p || seen.has(`${p.id}/${h.harvestedOn}`)) continue;
    seen.add(`${p.id}/${h.harvestedOn}`);
    add(h.harvestedOn, 'harvest', p.varietyId);
  }
  const order: EventKind[] = ['sowing', 'transplant', 'planting', 'harvest', 'end'];
  return events.sort((a, b) => a.on.localeCompare(b.on) || order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name, 'fr'));
}
