/**
 * Astronomical season of a day, for the top bar (lot H). Fixed dates, no equinox computation:
 * spring from 20 March, summer from 21 June, autumn from 22 September, winter from 21 December.
 * Not the gardening season of R7 (a calendar year, see season.ts).
 */
import type { IsoDate } from './model.ts';

export type AstronomicalSeason = 'Printemps' | 'Été' | 'Automne' | 'Hiver';

export function astronomicalSeason(day: IsoDate): AstronomicalSeason {
  const monthDay = day.slice(5); // "MM-DD"
  if (monthDay >= '12-21' || monthDay < '03-20') return 'Hiver';
  if (monthDay < '06-21') return 'Printemps';
  if (monthDay < '09-22') return 'Été';
  return 'Automne';
}

/** Milliseconds from `now` to the next local midnight (when the date in the top bar changes). */
export function msUntilMidnight(now: number): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now;
}
