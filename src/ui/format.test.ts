import { describe, expect, it } from 'vitest';
import { formatDay, formatLongDate, formatMeters, formatSavedTime, formatShortSavedTime, formatSize, parseDecimal, plural } from './format.ts';

const at = (text: string) => new Date(text).getTime();

describe('formatShortSavedTime', () => {
  it('gives day, month and time, as in the top bar', () => {
    expect(formatShortSavedTime(new Date(2026, 11, 12, 15, 4).getTime())).toBe('le 12/12 à 15:04');
    expect(formatShortSavedTime(new Date(2027, 0, 3, 8, 30).getTime())).toBe('le 03/01 à 08:30');
  });
});

describe('formatSavedTime', () => {
  const now = at('2026-12-01T20:30:00');
  it('gives the time only for today', () => {
    expect(formatSavedTime(at('2026-12-01T14:02:00'), now)).toBe('à 14:02');
  });
  it('says yesterday', () => {
    expect(formatSavedTime(at('2026-11-30T09:05:00'), now)).toBe('hier à 09:05');
  });
  it('gives the date otherwise, with the year when it differs', () => {
    expect(formatSavedTime(at('2026-11-23T14:02:00'), now)).toBe('le 23 novembre à 14:02');
    expect(formatSavedTime(at('2025-11-23T14:02:00'), now)).toBe('le 23 novembre 2025 à 14:02');
    expect(formatSavedTime(at('2026-11-01T14:02:00'), now)).toBe('le 1er novembre à 14:02');
  });
});

describe('formatLongDate', () => {
  it('writes the weekday with a capital letter', () => {
    expect(formatLongDate(at('2026-11-23T10:00:00'))).toBe('Lundi 23 novembre 2026');
    expect(formatLongDate(at('2026-12-01T10:00:00'))).toBe('Mardi 1er décembre 2026');
  });
});

describe('formatSize', () => {
  it('uses Ko and Mo, French style', () => {
    expect(formatSize(190_000)).toBe('186 Ko');
    expect(formatSize(300)).toBe('1 Ko');
    expect(formatSize(1.2 * 1024 * 1024)).toBe('1,2 Mo');
  });
});

describe('formatMeters and parseDecimal', () => {
  it('writes and reads lengths the French way', () => {
    expect(formatMeters(6.4)).toBe('6,40');
    expect(formatMeters(13.125, 1)).toBe('13,1');
    expect(parseDecimal('6,40')).toBe(6.4);
    expect(parseDecimal(' 6.4 ')).toBe(6.4);
    expect(parseDecimal('12 500')).toBe(12500);
    expect(parseDecimal('six')).toBeNull();
    expect(parseDecimal('')).toBeNull();
  });
});

describe('formatDay', () => {
  it('writes a day the French way, with the year when asked', () => {
    expect(formatDay('2027-03-15')).toBe('15 mars');
    expect(formatDay('2027-04-01')).toBe('1er avril');
    expect(formatDay('2027-03-15', true)).toBe('15 mars 2027');
  });
});

describe('plural', () => {
  it('puts the word in the singular or the plural', () => {
    expect(plural(1, 'plant', 'plants')).toBe('1 plant');
    expect(plural(0, 'plant', 'plants')).toBe('0 plant');
    expect(plural(24, 'plant', 'plants')).toBe('24 plants');
  });
});
