import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TERRAIN_ID, type Terrain } from '../domain/model.ts';
import { PotagerDatabase } from './db.ts';
import { PlanHistory } from './planData.ts';
import { DataStore } from './store.ts';

let db: PotagerDatabase;
let store: DataStore;
let history: PlanHistory;
let clock = 1_000;

const terrain = (outline: Terrain['outline']): Terrain => ({
  id: TERRAIN_ID,
  updatedAt: clock,
  outline,
  background: null,
  northAngle: 0,
});

beforeEach(() => {
  db = new PotagerDatabase(`test-${crypto.randomUUID()}`);
  store = new DataStore(db, () => clock);
  history = new PlanHistory(store);
});

afterEach(async () => {
  await db.delete();
});

describe('PlanHistory', () => {
  it('records each change of the plan as a change of the data', async () => {
    let calls = 0;
    store.onChange(() => calls++);
    await history.change(async (database) => {
      await database.terrain.put(terrain([{ x: 0, y: 0 }]));
    });
    expect(await db.terrain.count()).toBe(1);
    expect(await store.lastChangeAt()).toBe(1_000);
    expect(calls).toBe(1);
    expect(history.getState()).toEqual({ canUndo: true, canRedo: false });
  });

  it('undoes and redoes the changes, in order', async () => {
    await history.change(async (database) => void (await database.terrain.put(terrain([{ x: 1, y: 1 }]))));
    await history.change(async (database) => void (await database.terrain.put(terrain([{ x: 2, y: 2 }]))));

    clock = 2_000;
    await history.undo();
    expect((await db.terrain.get(TERRAIN_ID))?.outline).toEqual([{ x: 1, y: 1 }]);
    expect(await store.lastChangeAt()).toBe(2_000); // undoing is a change too: it is saved
    await history.undo();
    expect(await db.terrain.count()).toBe(0);
    expect(history.getState()).toEqual({ canUndo: false, canRedo: true });

    await history.redo();
    await history.redo();
    expect((await db.terrain.get(TERRAIN_ID))?.outline).toEqual([{ x: 2, y: 2 }]);
  });

  it('keeps two quick changes apart: one undo removes only the last one', async () => {
    const shed = { id: 'd1', updatedAt: 0, kind: 'shed' as const, shape: { kind: 'rect' as const, width: 3, height: 2 }, position: { x: 0, y: 0 }, rotation: 0, name: '' };
    const first = history.change(async (database) => void (await database.decor.put(shed)));
    const second = history.change(async (database) => void (await database.decor.put({ ...shed, id: 'd2', kind: 'greenhouse' })));
    await Promise.all([first, second]);

    await history.undo();
    expect((await db.decor.toArray()).map((d) => d.id)).toEqual(['d1']);
  });

  it('forgets what could be redone after a new change, and everything after clear()', async () => {
    await history.change(async (database) => void (await database.terrain.put(terrain([]))));
    await history.undo();
    await history.change(async (database) => void (await database.decor.clear()));
    expect(history.getState().canRedo).toBe(false);
    history.clear();
    expect(history.getState()).toEqual({ canUndo: false, canRedo: false });
  });
});
