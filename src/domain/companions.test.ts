import { describe, expect, it } from 'vitest';
import { badNeighbours, clash, clashesAmong, goodNeighbours } from './companions.ts';

describe('associations de cultures', () => {
  it('propose le basilic et la carotte à la tomate', () => {
    expect(goodNeighbours('tomato')).toEqual(expect.arrayContaining(['basil', 'carrot']));
  });
  it('marche dans les deux sens', () => {
    expect(goodNeighbours('basil')).toContain('tomato');
    expect(clash('potato', 'tomato')).toMatch(/mildiou/);
    expect(clash('tomato', 'potato')).toMatch(/mildiou/);
  });
  it("un mauvais voisin n'est jamais aussi recommandé", () => {
    const bad = new Set(badNeighbours('tomato').map((b) => b.icon));
    expect(goodNeighbours('tomato').some((g) => bad.has(g))).toBe(false);
  });
  it('trouve les paires fâchées sur une planche', () => {
    expect(clashesAmong(['tomato', 'basil', 'fennel', 'tomato'])).toHaveLength(1);
    expect(clashesAmong(['tomato', 'carrot'])).toEqual([]);
  });
});
