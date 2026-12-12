import { describe, expect, it } from 'vitest';
import { defaultCatalog } from './catalog.ts';

const { families, species } = defaultCatalog();

describe('starting catalogue', () => {
  it('has the 11 families of the table and the 3 added later, with their default delay (R6)', () => {
    const delays = Object.fromEntries(families.map((f) => [f.commonName, f.returnYears]));
    expect(delays).toEqual({
      Solanacées: 4,
      Brassicacées: 4,
      Fabacées: 4,
      Alliacées: 4,
      Apiacées: 4,
      Cucurbitacées: 3,
      Chénopodiacées: 3,
      Astéracées: 2,
      Valérianacées: 2,
      Poacées: 4,
      Rosacées: null,
      Asparagacées: null,
      Convolvulacées: 3,
      Portulacacées: 2,
    });
  });

  it('gives each family its current botanical name and what the sources say', () => {
    const alliaceae = families.find((f) => f.commonName === 'Alliacées');
    expect(alliaceae?.botanicalName).toBe('Amaryllidacées');
    expect(families.every((f) => f.returnSource.length > 0)).toBe(true);
    expect(new Set(families.map((f) => f.colorKey)).size).toBe(families.length);
  });

  it('has the common species, each in a family of the catalogue', () => {
    const familyIds = new Set(families.map((f) => f.id));
    expect(species.length).toBeGreaterThanOrEqual(30);
    expect(species.every((s) => familyIds.has(s.familyId))).toBe(true);
    const names = species.map((s) => s.name);
    for (const name of ['Tomate', 'Pomme de terre', 'Carotte', 'Ail', 'Oignon', 'Courgette', 'Laitue', 'Mâche', 'Fraisier']) {
      expect(names).toContain(name);
    }
  });

  it('uses fixed, unique ids, so that it can be added again without duplicates', () => {
    const ids = [...families, ...species].map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(defaultCatalog()).toEqual(defaultCatalog());
  });

  it('keeps perennial crops in a family out of rotation (R4)', () => {
    const strawberry = species.find((s) => s.name === 'Fraisier');
    expect(strawberry?.perennial).toBe(true);
    expect(families.find((f) => f.id === strawberry?.familyId)?.returnYears).toBeNull();
  });
});
