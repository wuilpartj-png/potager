import { describe, expect, it } from 'vitest';
import { astronomicalSeason, msUntilMidnight } from './astronomicalSeason.ts';

describe('astronomicalSeason', () => {
  it('end criterion of lot H: autumn on 19 December, winter on 21 December', () => {
    expect(astronomicalSeason('2026-12-19')).toBe('Automne');
    expect(astronomicalSeason('2026-12-20')).toBe('Automne');
    expect(astronomicalSeason('2026-12-21')).toBe('Hiver');
  });

  it('changes on the fixed dates of each season', () => {
    expect(astronomicalSeason('2027-01-01')).toBe('Hiver');
    expect(astronomicalSeason('2027-03-19')).toBe('Hiver');
    expect(astronomicalSeason('2027-03-20')).toBe('Printemps');
    expect(astronomicalSeason('2027-06-20')).toBe('Printemps');
    expect(astronomicalSeason('2027-06-21')).toBe('Été');
    expect(astronomicalSeason('2027-09-21')).toBe('Été');
    expect(astronomicalSeason('2027-09-22')).toBe('Automne');
  });
});

describe('msUntilMidnight', () => {
  it('counts to the next local midnight', () => {
    expect(msUntilMidnight(new Date(2026, 11, 20, 23, 59, 0).getTime())).toBe(60_000);
    expect(msUntilMidnight(new Date(2026, 11, 21, 0, 0, 0).getTime())).toBe(24 * 3600 * 1000);
  });
});
