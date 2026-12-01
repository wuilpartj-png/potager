import { describe, expect, it } from 'vitest';
import {
  CURRENT_FORMAT_VERSION,
  FileFormatError,
  MAX_FILE_BYTES,
  MESSAGES,
  parse,
  serialize,
} from './fileFormat.ts';
import { DATA_TABLES, emptySnapshot } from './schema.ts';
import { sampleSnapshot } from './testData.ts';

const changedAt = Date.parse('2026-12-01T14:02:00.000Z');

function fileText(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    app: 'mon-potager',
    formatVersion: CURRENT_FORMAT_VERSION,
    changedAt: '2026-12-01T14:02:00.000Z',
    appVersion: '0.2.0',
    data: emptySnapshot(),
    ...overrides,
  });
}

function refusal(text: string): string {
  try {
    parse(text);
  } catch (error) {
    expect(error).toBeInstanceOf(FileFormatError);
    return (error as Error).message;
  }
  throw new Error('the file was accepted');
}

describe('potager.json format', () => {
  it('reads back what it writes', () => {
    const data = sampleSnapshot();
    const parsed = parse(serialize(data, changedAt, '0.2.0'));
    expect(parsed).toEqual({ changedAt, formatVersion: CURRENT_FORMAT_VERSION, data });
  });

  it('writes the app name, the format version and every table', () => {
    const file = JSON.parse(serialize(emptySnapshot(), changedAt, '0.2.0'));
    expect(file.app).toBe('mon-potager');
    expect(file.formatVersion).toBe(2);
    expect(file.changedAt).toBe('2026-12-01T14:02:00.000Z');
    expect(Object.keys(file.data)).toEqual([...DATA_TABLES]);
  });

  it('refuses a file that is not JSON or not from the app', () => {
    expect(refusal('hello')).toBe(MESSAGES.notOurs);
    expect(refusal('[]')).toBe(MESSAGES.notOurs);
    expect(refusal(fileText({ app: 'other-app' }))).toBe(MESSAGES.notOurs);
  });

  it('refuses a file that is too big, before reading it', () => {
    expect(refusal(' '.repeat(MAX_FILE_BYTES + 1))).toBe(MESSAGES.tooBig);
  });

  it('refuses a file from a newer version of the app', () => {
    expect(refusal(fileText({ formatVersion: CURRENT_FORMAT_VERSION + 1 }))).toBe(MESSAGES.newer);
  });

  it('refuses damaged files', () => {
    expect(refusal(fileText({ formatVersion: 'one' }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ changedAt: 'yesterday' }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: [] }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: 'A1' } }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: [{ code: 'A1', updatedAt: 1 }] } }))).toBe(MESSAGES.damaged);
    expect(refusal(fileText({ data: { beds: [{ id: 'b', updatedAt: '1' }] } }))).toBe(MESSAGES.damaged);
    const twice = [
      { id: 'b', updatedAt: 1 },
      { id: 'b', updatedAt: 2 },
    ];
    expect(refusal(fileText({ data: { beds: twice } }))).toBe(MESSAGES.damaged);
  });

  it('fills missing tables and drops unknown ones', () => {
    const parsed = parse(fileText({ data: { beds: [{ id: 'b', updatedAt: 1 }], photos: [{}] } }));
    expect(parsed.data.beds).toHaveLength(1);
    expect(parsed.data.harvests).toEqual([]);
    expect(Object.keys(parsed.data)).toEqual([...DATA_TABLES]);
  });

  it('migrates an older file step by step', () => {
    // Pretend the app is at version 2, and version 1 named the beds "plots".
    const migrations = {
      1: (data: Record<string, unknown>) => {
        const { plots, ...rest } = data;
        return { ...rest, beds: plots };
      },
    };
    const text = fileText({ formatVersion: 1, data: { plots: [{ id: 'b', updatedAt: 1 }] } });
    const parsed = parse(text, { migrations, currentVersion: 2 });
    expect(parsed.formatVersion).toBe(1);
    expect(parsed.data.beds).toEqual([{ id: 'b', updatedAt: 1 }]);
  });

  it('reads a version 1 file: species get empty notes', () => {
    const { notes: _notes, ...tomato } = sampleSnapshot().species[0]!;
    const text = fileText({ formatVersion: 1, data: { species: [tomato] } });
    const parsed = parse(text);
    expect(parsed.formatVersion).toBe(1);
    expect(parsed.data.species).toEqual([{ ...tomato, notes: '' }]);
  });

  it('refuses an older file when a migration step is missing', () => {
    const text = fileText({ formatVersion: 1 });
    expect(() => parse(text, { migrations: {}, currentVersion: 3 })).toThrow(MESSAGES.damaged);
  });
});
