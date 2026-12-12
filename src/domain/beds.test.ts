import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT, followGarden, newGarden, newLoneBed, nextGardenLetter, recutBeds, splitGarden } from './beds.ts';
import type { Bed, Garden } from './model.ts';

const garden: Garden = {
  id: 'g1',
  updatedAt: 0,
  name: 'Potager carré',
  position: { x: 10, y: 20 },
  width: 6.4,
  length: 5.4,
  rotation: 0,
  letter: 'A',
  layout: null,
};

const bed = (id: string, x: number, archived = false): Bed => ({
  id,
  updatedAt: 0,
  gardenId: 'g1',
  code: id,
  width: 1.2,
  length: 5,
  position: { x, y: 20 },
  rotation: 0,
  archived,
  replacesBedIds: [],
  grid: null,
});

describe('gardens and beds', () => {
  it('gives each new garden the next free letter, never P (lone beds)', () => {
    expect(nextGardenLetter([])).toBe('A');
    const letters = 'ABCDEFGHIJKLMNO'.split('').map((letter) => ({ ...garden, letter }));
    expect(nextGardenLetter(letters)).toBe('Q');
    expect(newGarden([garden], { x: 1, y: 2 })).toMatchObject({ name: 'Potager B', letter: 'B', width: 4, length: 6 });
  });

  it('cuts a garden into beds side by side, as in the mockup: 4 beds of 1,20 × 5,00 m, A1 to A4', () => {
    const result = splitGarden(garden, DEFAULT_LAYOUT);
    expect(result.fits).toBe(true);
    expect(result.needed).toBe(6);
    expect(result.available).toBe(6);
    expect(result.beds.map((b) => b.code)).toEqual(['A1', 'A2', 'A3', 'A4']);
    expect(result.beds.every((b) => b.width === 1.2 && b.length === 5)).toBe(true);
    expect(result.beds.map((b) => b.position.x)).toEqual([7.6, 9.2, 10.8, 12.4]);
  });

  it('cuts horizontally, turning the beds, and in a turned garden', () => {
    const horizontal = splitGarden(garden, { ...DEFAULT_LAYOUT, direction: 'horizontal', count: 3 });
    expect(horizontal.beds[0]).toMatchObject({ length: 6, rotation: 90, position: { x: 10, y: 18.4 } });
    const turned = splitGarden({ ...garden, rotation: 90 }, DEFAULT_LAYOUT);
    expect(turned.beds[0]).toMatchObject({ rotation: 90, position: { x: 10, y: 17.6 } });
  });

  it('says when the beds do not fit', () => {
    const result = splitGarden(garden, { ...DEFAULT_LAYOUT, count: 5 });
    expect(result.fits).toBe(false);
    expect(result.needed).toBe(7.6);
  });

  it('archives the old beds and links each new bed to the ones it covers (R5, R13)', () => {
    const current = [bed('old-1', 8), bed('old-2', 12), bed('gone', 30, true)];
    const { archived, created } = recutBeds(garden, current, splitGarden(garden, { ...DEFAULT_LAYOUT, count: 2, bedWidth: 2.8 }));
    expect(archived.map((b) => [b.id, b.archived])).toEqual([
      ['old-1', true],
      ['old-2', true],
    ]);
    expect(created.map((b) => b.replacesBedIds)).toEqual([['old-1'], ['old-2']]);
    expect(created.every((b) => b.gardenId === 'g1' && !b.archived)).toBe(true);
  });

  it('moves and turns the beds with their garden', () => {
    const moved = followGarden(garden, { position: { x: 12, y: 20 }, rotation: 90 }, [bed('b', 11)]);
    expect(moved[0]).toMatchObject({ position: { x: 12, y: 21 }, rotation: 90 });
  });

  it('numbers lone beds P1, P2…', () => {
    const p1 = { ...newLoneBed([], { x: 0, y: 0 }), updatedAt: 0 };
    expect(p1.code).toBe('P1');
    expect(newLoneBed([p1], { x: 0, y: 0 }).code).toBe('P2');
  });
});
