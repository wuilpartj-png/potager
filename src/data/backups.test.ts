import { describe, expect, it } from 'vitest';
import { listBackups, safetyCopyPath, startOfWeek, writeWeeklyBackup } from './backups.ts';
import { MemoryFolder } from './memoryFolder.ts';

const at = (text: string) => new Date(text).getTime();

describe('startOfWeek', () => {
  it('is the Monday at midnight, local time', () => {
    expect(startOfWeek(at('2026-12-03T20:00:00'))).toBe(at('2026-11-30T00:00:00')); // Thursday
    expect(startOfWeek(at('2026-12-06T23:59:00'))).toBe(at('2026-11-30T00:00:00')); // Sunday
    expect(startOfWeek(at('2026-11-30T00:00:00'))).toBe(at('2026-11-30T00:00:00')); // Monday
  });
});

describe('weekly copies', () => {
  it('writes the first copy of the week, then nothing until next week', async () => {
    const folder = new MemoryFolder();
    expect(await writeWeeklyBackup(folder, 'v1', at('2026-12-01T14:00:00'), 8)).toBe(
      'sauvegardes/potager-2026-12-01.json',
    );
    expect(await writeWeeklyBackup(folder, 'v2', at('2026-12-06T21:00:00'), 8)).toBeNull();
    expect(await writeWeeklyBackup(folder, 'v3', at('2026-12-07T08:00:00'), 8)).toBe(
      'sauvegardes/potager-2026-12-07.json',
    );
    expect(folder.files.get('sauvegardes/potager-2026-12-01.json')).toBe('v1');
    expect(folder.files.get('sauvegardes/potager-2026-12-07.json')).toBe('v3');
  });

  it('keeps only the most recent weekly copies, never the safety copies', async () => {
    const folder = new MemoryFolder();
    folder.files.set('sauvegardes/potager-2026-11-02.json', 'a');
    folder.files.set('sauvegardes/potager-2026-11-09.json', 'b');
    folder.files.set('sauvegardes/potager-2026-11-16.json', 'c');
    folder.files.set(safetyCopyPath('avant-restauration', at('2026-10-01T10:00:00')), 'safe');
    folder.files.set('sauvegardes/notes.txt', 'not ours');

    await writeWeeklyBackup(folder, 'd', at('2026-11-23T09:00:00'), 2);

    expect([...folder.files.keys()].sort()).toEqual([
      'sauvegardes/notes.txt',
      'sauvegardes/potager-2026-10-01-1000-avant-restauration.json',
      'sauvegardes/potager-2026-11-16.json',
      'sauvegardes/potager-2026-11-23.json',
    ]);
  });
});

describe('listBackups', () => {
  it('lists weekly and safety copies, most recent first, and ignores other files', async () => {
    const folder = new MemoryFolder();
    folder.files.set('sauvegardes/potager-2026-11-23.json', '');
    folder.files.set('sauvegardes/potager-2026-11-30-0815-navigateur.json', '');
    folder.files.set('sauvegardes/potager-2026-11-16.json', '');
    folder.files.set('sauvegardes/potager-2026-11-30-0815-inconnu.json', '');
    folder.files.set('sauvegardes/photo.jpg', '');
    folder.files.set('potager.json', '');

    expect(await listBackups(folder)).toEqual([
      { path: 'sauvegardes/potager-2026-11-30-0815-navigateur.json', kind: 'navigateur', date: at('2026-11-30T08:15:00') },
      { path: 'sauvegardes/potager-2026-11-23.json', kind: 'weekly', date: at('2026-11-23T00:00:00') },
      { path: 'sauvegardes/potager-2026-11-16.json', kind: 'weekly', date: at('2026-11-16T00:00:00') },
    ]);
  });

  it('is empty without a "sauvegardes" folder', async () => {
    expect(await listBackups(new MemoryFolder())).toEqual([]);
  });
});
