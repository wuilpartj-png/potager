import { describe, expect, it } from 'vitest';
import { DECOR_TYPES, decorLabel, newDecor, newDimension, newText, searchDecor } from './decor.ts';

describe('decor library', () => {
  it('has the objects of the mockup, in three groups', () => {
    expect(DECOR_TYPES.map((t) => t.label)).toEqual([
      'Arbre feuillu',
      'Arbre fruitier',
      'Conifère',
      'Arbuste',
      'Haie',
      'Maison',
      'Abri',
      'Serre',
      'Terrasse',
      'Cuve, mare',
      'Compost',
      'Allée, clôture',
    ]);
    expect(new Set(DECOR_TYPES.map((t) => t.group)).size).toBe(3);
  });

  it('finds an object by its name or a common word, without accents', () => {
    expect(searchDecor('pommier').map((t) => t.label)).toEqual(['Arbre fruitier']);
    expect(searchDecor('allee').map((t) => t.label)).toEqual(['Allée, clôture']);
    expect(searchDecor('')).toHaveLength(DECOR_TYPES.length);
  });

  it('creates objects, texts and dimensions where asked', () => {
    const tree = newDecor('fruit-tree', { x: 3, y: 4 });
    expect(tree).toMatchObject({ kind: 'fruit-tree', position: { x: 3, y: 4 }, shape: { kind: 'circle', radius: 2 }, name: '' });
    expect(decorLabel({ ...tree, updatedAt: 0 })).toBe('Arbre fruitier');
    expect(decorLabel({ ...tree, name: 'Reinette', updatedAt: 0 })).toBe('Reinette');

    const text = newText('Haie de charmes', { x: 0, y: 0 });
    expect(text).toMatchObject({ kind: 'text', name: 'Haie de charmes', shape: { kind: 'rect', height: 0.8 } });

    const dimension = newDimension({ x: 1, y: 1 }, { x: 4, y: 5 });
    expect(dimension).toMatchObject({ kind: 'dimension', position: { x: 1, y: 1 }, shape: { kind: 'segment', end: { x: 3, y: 4 }, offset: 1 } });
  });
});
