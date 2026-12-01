import type { Table } from 'dexie';
import type { Bed, DecorItem, Garden, Terrain } from '../domain/model.ts';
import type { PotagerDatabase } from './db.ts';
import type { DataStore } from './store.ts';

/** The tables of the plan, as they are at one moment (to undo a change). */
export interface PlanData {
  terrain: Terrain[];
  decor: DecorItem[];
  gardens: Garden[];
  /** Archived beds included: they keep the history (R5, R13). */
  beds: Bed[];
}

const planTables = (db: PotagerDatabase): Table[] => [db.terrain, db.decor, db.gardens, db.beds];

/**
 * Changes of the plan, which can be undone and redone ("Annuler", "Rétablir").
 * Each change goes through commit(), like every change of the data. The history stays in
 * memory, for the time the app is open.
 */
export class PlanHistory {
  private undoStack: PlanData[] = [];
  private redoStack: PlanData[] = [];
  private readonly listeners = new Set<() => void>();
  private state = { canUndo: false, canRedo: false };
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly store: DataStore,
    private readonly limit = 50,
  ) {}

  /** Runs a change of the plan tables; it can then be undone. */
  change(apply: (db: PotagerDatabase, now: number) => Promise<void>): Promise<void> {
    return this.inTurn(async () => {
      const before = await this.read();
      await this.store.commit(planTables(this.store.db), (now) => apply(this.store.db, now));
      this.undoStack.push(before);
      if (this.undoStack.length > this.limit) this.undoStack.shift();
      this.redoStack = [];
      this.announce();
    });
  }

  undo(): Promise<void> {
    return this.inTurn(async () => {
      const previous = this.undoStack.pop();
      if (!previous) return;
      this.redoStack.push(await this.read());
      await this.write(previous);
      this.announce();
    });
  }

  redo(): Promise<void> {
    return this.inTurn(async () => {
      const next = this.redoStack.pop();
      if (!next) return;
      this.undoStack.push(await this.read());
      await this.write(next);
      this.announce();
    });
  }

  /**
   * One operation at a time: two quick changes must not both read the same "before"
   * (one "Annuler" would then remove both).
   */
  private inTurn(task: () => Promise<void>): Promise<void> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => {});
    return next;
  }

  /** After the data was replaced (file of the folder, restoration): the history no longer applies. */
  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.announce();
  }

  getState(): { canUndo: boolean; canRedo: boolean } {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async read(): Promise<PlanData> {
    const { db } = this.store;
    return db.transaction('r', planTables(db), async () => ({
      terrain: await db.terrain.toArray(),
      decor: await db.decor.toArray(),
      gardens: await db.gardens.toArray(),
      beds: await db.beds.toArray(),
    }));
  }

  private write(plan: PlanData): Promise<void> {
    const { db } = this.store;
    return this.store.commit(planTables(db), async () => {
      await db.terrain.clear();
      await db.terrain.bulkPut(plan.terrain);
      await db.decor.clear();
      await db.decor.bulkPut(plan.decor);
      await db.gardens.clear();
      await db.gardens.bulkPut(plan.gardens);
      await db.beds.clear();
      await db.beds.bulkPut(plan.beds);
    });
  }

  private announce(): void {
    this.state = { canUndo: this.undoStack.length > 0, canRedo: this.redoStack.length > 0 };
    this.listeners.forEach((listener) => listener());
  }
}
