import { describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import { VEGETABLE_ICONS } from './vegetables.tsx';

describe('vegetable pictograms', () => {
  it('has a drawing for every species of the starting catalogue', () => {
    const missing = defaultCatalog().species.filter((s) => !VEGETABLE_ICONS.includes(s.icon));
    expect(missing.map((s) => s.name)).toEqual([]);
  });
});
