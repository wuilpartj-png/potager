import { describe, expect, it } from 'vitest';
import type { Bed, DecorItem, Garden } from './model.ts';
import {
  applyEdit,
  copyItems,
  idsInBox,
  moveItems,
  normalizeSelection,
  pasteItems,
  removeItems,
  rotateItems,
  selectionBox,
  type PlanItems,
} from './planEdit.ts';

const tree = (id: string, x: number, y: number): DecorItem => ({
  id,
  updatedAt: 0,
  kind: 'fruit-tree',
  shape: { kind: 'circle', radius: 2 },
  position: { x, y },
  rotation: 0,
  name: '',
});
const house: DecorItem = { id: 'house', updatedAt: 0, kind: 'house', shape: { kind: 'rect', width: 10, height: 8 }, position: { x: 15, y: 9 }, rotation: 0, name: '' };
const garden: Garden = { id: 'g1', updatedAt: 0, name: 'Potager A', position: { x: 5, y: 30 }, width: 4, length: 6, rotation: 0, letter: 'A', layout: null };
const bed = (id: string, code: string, x: number, gardenId: string | null = 'g1'): Bed => ({
  id,
  updatedAt: 0,
  gardenId,
  code,
  width: 1.2,
  length: 5,
  position: { x, y: 30 },
  rotation: 0,
  archived: false,
  replacesBedIds: ['old'],
  grid: null,
});

const items: PlanItems = {
  decor: [tree('t1', 0, 0), tree('t2', 6, 0), house],
  gardens: [garden],
  beds: [bed('b1', 'A1', 4), bed('b2', 'A2', 6), bed('p1', 'P1', 20, null)],
};

describe('editing a selection of the plan', () => {
  it('leaves out the beds of a selected garden and unknown ids', () => {
    expect(normalizeSelection(items, ['g1', 'b1', 'p1', 'nope'])).toEqual(['g1', 'p1']);
  });

  it('gives the box of the selection and selects what is inside a rectangle', () => {
    expect(selectionBox(items, ['t1', 't2'])).toEqual({ x: -2, y: -2, w: 10, h: 4 });
    expect(idsInBox(items, { x: -3, y: -3, w: 12, h: 6 }).sort()).toEqual(['t1', 't2']);
    expect(idsInBox(items, { x: 0, y: 25, w: 10, h: 10 })).toEqual(['g1']);
  });

  it('copies two trees and pastes them shifted, with new ids', () => {
    const clip = copyItems(items, ['t1', 't2']);
    const { edit, ids } = pasteItems(items, clip, { x: 1, y: 1 });
    expect(edit.decor!.map((d) => d.position)).toEqual([{ x: 1, y: 1 }, { x: 7, y: 1 }]);
    expect(ids).toHaveLength(2);
    expect(ids).not.toContain('t1');
    expect(applyEdit(items, edit).decor).toHaveLength(5);
  });

  it('pastes a garden with the next letter, its beds renamed, without history', () => {
    const { edit, ids } = pasteItems(items, copyItems(items, ['g1']), { x: 10, y: 0 });
    expect(edit.gardens![0]).toMatchObject({ letter: 'B', name: 'Potager B', position: { x: 15, y: 30 } });
    expect(edit.beds!.map((b) => b.code)).toEqual(['B1', 'B2']);
    expect(edit.beds!.every((b) => b.gardenId === edit.gardens![0]!.id && b.replacesBedIds.length === 0)).toBe(true);
    expect(ids).toEqual([edit.gardens![0]!.id]);
  });

  it('pastes a bed copied alone into its garden, with the next free code', () => {
    const { edit } = pasteItems(items, copyItems(items, ['b2', 'p1']), { x: 0, y: 0 });
    expect(edit.beds!.map((b) => b.code)).toEqual(['A3', 'P2']);
  });

  it('removes objects and gardens; beds are archived, never deleted (R5)', () => {
    const edit = removeItems(items, ['t1', 'g1', 'p1']);
    expect(edit.removeDecor).toEqual(['t1']);
    expect(edit.removeGardens).toEqual(['g1']);
    expect(edit.beds!.map((b) => [b.id, b.archived])).toEqual([
      ['p1', true],
      ['b1', true],
      ['b2', true],
    ]);
  });

  it('moves a garden with its beds', () => {
    const edit = moveItems(items, ['g1', 't1'], { x: 2, y: -1 });
    expect(edit.gardens![0]!.position).toEqual({ x: 7, y: 29 });
    expect(edit.beds!.map((b) => b.position)).toEqual([{ x: 6, y: 29 }, { x: 8, y: 29 }]);
    expect(edit.decor![0]!.position).toEqual({ x: 2, y: -1 });
  });

  it('turns a group of 45° around its center; each object turns on itself', () => {
    const edit = rotateItems(items, ['t1', 't2'], { x: 3, y: 0 }, 45);
    const [a, b] = edit.decor!;
    expect(a!.rotation).toBe(45);
    expect(a!.position.x).toBeCloseTo(3 - 3 * Math.SQRT1_2);
    expect(a!.position.y).toBeCloseTo(-3 * Math.SQRT1_2);
    expect(b!.position.y).toBeCloseTo(3 * Math.SQRT1_2);
  });

  it('turns a garden and its beds, and keeps angles between -180 and 180', () => {
    const edit = rotateItems(items, ['g1'], garden.position, -90);
    expect(edit.gardens![0]!.rotation).toBe(-90);
    expect(edit.beds!.map((b) => b.rotation)).toEqual([-90, -90]);
    expect(rotateItems(items, ['t1'], { x: 0, y: 0 }, 270).decor![0]!.rotation).toBe(-90);
    expect(edit.beds![0]!.position.x).toBeCloseTo(5);
    expect(edit.beds![0]!.position.y).toBeCloseTo(31);
  });

  it('copies and turns a fence: its points stay relative, its box follows', () => {
    const fence: DecorItem = {
      id: 'f1',
      updatedAt: 0,
      kind: 'fence',
      shape: { kind: 'polyline', points: [{ x: -2, y: 0 }, { x: 2, y: 0 }], thickness: 0.1 },
      position: { x: 10, y: 10 },
      rotation: 0,
      name: '',
    };
    const withFence = { ...items, decor: [...items.decor, fence] };
    expect(selectionBox(withFence, ['f1'])).toEqual({ x: 8, y: 10, w: 4, h: 0 });
    const turned = applyEdit(withFence, rotateItems(withFence, ['f1'], fence.position, 90));
    const box = selectionBox(turned, ['f1'])!;
    expect(box.x).toBeCloseTo(10);
    expect(box.h).toBeCloseTo(4);
    const { edit } = pasteItems(withFence, copyItems(withFence, ['f1']), { x: 1, y: 1 });
    expect(edit.decor![0]).toMatchObject({ kind: 'fence', position: { x: 11, y: 11 }, shape: fence.shape });
  });

  it('puts cut things back with their ids: a bed keeps its history (R5)', () => {
    const clip = copyItems(items, ['g1', 'p1']);
    const after = applyEdit(items, removeItems(items, ['g1', 'p1']));
    const { edit, ids } = pasteItems(after, clip, { x: 0, y: 0 }, true);
    expect(edit.gardens!.map((g) => [g.id, g.letter])).toEqual([['g1', 'A']]);
    expect(edit.beds!.map((b) => [b.id, b.code, b.archived, b.replacesBedIds])).toEqual([
      ['p1', 'P1', false, ['old']],
      ['b1', 'A1', false, ['old']],
      ['b2', 'A2', false, ['old']],
    ]);
    expect(ids.sort()).toEqual(['g1', 'p1']);
    // Still on the plan (a copy, not a cut): new things.
    expect(pasteItems(items, clip, { x: 0, y: 0 }, true).edit.gardens![0]!.id).not.toBe('g1');
  });

  it('gives a dimension the box of its offset line too', () => {
    const dimension: DecorItem = { ...house, id: 'dim', kind: 'dimension', shape: { kind: 'segment', end: { x: 4, y: 0 }, offset: 1 }, position: { x: 0, y: 0 } };
    expect(selectionBox({ ...items, decor: [dimension] }, ['dim'])).toEqual({ x: 0, y: 0, w: 4, h: 1 });
  });
});
