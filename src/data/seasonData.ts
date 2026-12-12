import { PREFERENCES_ID, defaultPreferences, type Id, type IsoDate } from '../domain/model.ts';
import { currentSeason, seasonEnd } from '../domain/season.ts';
import { seasonOf } from '../domain/rotation.ts';
import type { DataStore } from './store.ts';

/**
 * R15 "Ouvrir la saison" (lot 6b), in one change: the next season becomes the current one, and the
 * crops the user chose not to carry over end on the last day of the season left. The others, with
 * no end date, go on by themselves (domain/season.ts). The current season is read again in the
 * change (another tab may have opened it already). Refuses, without writing, a season that is not
 * the next one, or more than one season ahead of today. Returns the number of crops ended.
 */
export async function openSeason(store: DataStore, season: number, endIds: Id[], today: IsoDate): Promise<number> {
  const { db } = store;
  return store.commit([db.settings, db.plantings], async (now) => {
    const prefs = await store.getPreferences();
    const current = currentSeason(prefs.openedSeason, today);
    if (season !== current + 1 || season > seasonOf(today) + 1) throw new RangeError('Invalid season');
    await db.settings.put({ ...defaultPreferences(), ...prefs, id: PREFERENCES_ID, openedSeason: season, updatedAt: now });
    const end = seasonEnd(current);
    let ended = 0;
    for (const id of endIds) {
      const planting = await db.plantings.get(id);
      // Only a crop still in place, with no end date, can end on that day; the others are left as they are.
      if (!planting || planting.endOn !== null || planting.startOn > end) continue;
      await db.plantings.put({ ...planting, endOn: end, updatedAt: now });
      ended++;
    }
    return ended;
  });
}
