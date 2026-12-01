import { describe, expect, it } from 'vitest';
import { defaultCatalog, familyId } from './catalog.ts';
import { countLabel, filterSpecies, outOfRotation, returnLabel, speciesSummary, type SpeciesFilter } from './catalogView.ts';
import type { Variety } from './model.ts';

const { families, species } = defaultCatalog();
const all: SpeciesFilter = { query: '', familyId: null, kind: null, demand: null };
const varieties: Variety[] = [{ id: 'v1', updatedAt: 1, speciesId: 'species-carrot', name: 'Nantaise', notes: '' }];
const names = (filter: Partial<SpeciesFilter>) => filterSpecies(species, varieties, { ...all, ...filter }).map((s) => s.name);

describe('catalogue words', () => {
  it('says the return delay, or that the crop is out of rotation', () => {
    expect(returnLabel(4)).toBe('4 ans');
    expect(returnLabel(1)).toBe('1 an');
    expect(returnLabel(null)).toBe('Hors rotation');
  });

  it('sums up a species, and counts its varieties', () => {
    const tomato = species.find((s) => s.name === 'Tomate')!;
    const strawberry = species.find((s) => s.name === 'Fraisier')!;
    expect(speciesSummary(tomato)).toBe('Fruit · exigence forte');
    expect(speciesSummary(strawberry)).toBe('Fruit · vivace');
    expect(countLabel(0, 'variété', 'variétés')).toBe('Aucune variété');
    expect(countLabel(1, 'variété', 'variétés')).toBe('1 variété');
    expect(countLabel(3, 'variété', 'variétés')).toBe('3 variétés');
  });

  it('keeps perennial crops and families without delay out of rotation (R4)', () => {
    const strawberry = species.find((s) => s.name === 'Fraisier')!;
    const tomato = species.find((s) => s.name === 'Tomate')!;
    expect(outOfRotation(strawberry, families.find((f) => f.id === strawberry.familyId))).toBe(true);
    expect(outOfRotation(tomato, families.find((f) => f.id === tomato.familyId))).toBe(false);
  });
});

describe('filterSpecies', () => {
  it('sorts by name the French way', () => {
    const list = names({});
    expect(list.indexOf('Échalote')).toBeLessThan(list.indexOf('Fenouil'));
    expect(list.indexOf('Ail')).toBe(0);
  });

  it('searches the name, without accents or capitals, and the varieties', () => {
    expect(names({ query: 'mache' })).toEqual(['Mâche']);
    expect(names({ query: 'nantaise' })).toEqual(['Carotte']);
    expect(names({ query: 'solanum' })).toEqual(['Aubergine', 'Pomme de terre', 'Tomate']);
  });

  it('filters by family, type and demand', () => {
    expect(names({ familyId: familyId('cucurbitaceae') })).toEqual(['Concombre', 'Courge', 'Courgette', 'Potimarron', 'Potiron']);
    expect(names({ query: 'scarole' })).toEqual(['Chicorée (frisée, scarole)']);
    expect(names({ query: 'chou vert' })).toEqual(['Chou de Milan (chou vert)']);
    expect(names({ kind: 'legume', familyId: familyId('fabaceae') })).toHaveLength(4);
    expect(names({ familyId: familyId('alliaceae'), demand: 'medium' })).toEqual(['Poireau']);
  });
});
