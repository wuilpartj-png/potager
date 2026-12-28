import { emptySnapshot, type Snapshot } from './schema.ts';

/** Invented data for the tests (public repository: no real garden). */
export function sampleSnapshot(updatedAt = 1_000): Snapshot {
  const snapshot = emptySnapshot();
  snapshot.families.push({
    id: 'fam-solanaceae',
    updatedAt,
    commonName: 'Solanacées',
    botanicalName: 'Solanaceae',
    returnYears: 4,
    returnSource: 'Exemple de source',
    colorKey: 'solanaceae',
  });
  snapshot.species.push({
    id: 'sp-tomato',
    updatedAt,
    name: 'Tomate',
    latinName: 'Solanum lycopersicum',
    familyId: 'fam-solanaceae',
    kind: 'fruit',
    demand: 'high',
    perennial: false,
    icon: 'tomato',
    notes: '',
    plantSpacing: null,
    rowSpacing: null,
    spacingSource: '',
    periods: null,
  });
  snapshot.varieties.push({ id: 'var-1', updatedAt, speciesId: 'sp-tomato', name: 'Variété test', notes: '' });
  snapshot.gardens.push({
    id: 'garden-a',
    updatedAt,
    name: 'Potager A',
    position: { x: 2, y: 3 },
    width: 4,
    length: 6,
    rotation: 0,
    letter: 'A',
    layout: null,
  });
  snapshot.beds.push({
    id: 'bed-a1',
    updatedAt,
    gardenId: 'garden-a',
    code: 'A1',
    length: 4,
    width: 1.2,
    position: { x: 0, y: 0 },
    rotation: 0,
    archived: false,
    replacesBedIds: [],
    grid: null,
  });
  snapshot.plantings.push({
    id: 'pl-1',
    updatedAt,
    varietyId: 'var-1',
    bedId: 'bed-a1',
    origin: 'bought',
    batchId: null,
    startOn: '2026-05-20',
    endOn: null,
    share: 'half',
    plantCount: 6,
    placedDespiteAlert: false,
    slots: [],
  });
  snapshot.harvests.push({
    id: 'h-1',
    updatedAt,
    plantingId: 'pl-1',
    harvestedOn: '2026-08-02',
    quantity: 1.8,
    unit: 'kg',
    note: '',
  });
  return snapshot;
}
