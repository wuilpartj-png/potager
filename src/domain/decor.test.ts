import { describe, expect, it } from 'vitest';
import { DECOR_TYPES, decorLabel, lineLength, lineMiddle, newDecor, newDimension, newFence, newText, searchDecor } from './decor.ts';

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

describe('fences (lot P1)', () => {
  it('centers a fence on its box and keeps its points relative, with its length', () => {
    const fence = newFence([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 10, y: 3 }]);
    expect(fence.kind).toBe('fence');
    expect(fence.position).toEqual({ x: 5, y: 1.5 });
    expect(fence.shape).toEqual({
      kind: 'polyline',
      points: [{ x: -5, y: -1.5 }, { x: -1, y: -1.5 }, { x: -1, y: 1.5 }, { x: 5, y: 1.5 }],
      thickness: 0.1,
    });
    expect(lineLength([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }])).toBe(7);
    expect(lineMiddle([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }])).toEqual({ x: 3.5, y: 0 });
    expect(decorLabel({ ...fence, updatedAt: 0 })).toBe('Clôture');
  });
});
