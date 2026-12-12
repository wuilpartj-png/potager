import { describe, expect, it } from 'vitest';
import { menuItems, navItems } from './navigation.ts';

describe('menu', () => {
  it('hides the unfinished timeline and keeps the other screens in order (lot C)', () => {
    expect(menuItems.map((item) => item.label)).toEqual([
      'Accueil',
      'Plan',
      'Semis',
      'Récoltes',
      'Rotations',
      'Catalogue',
      'Réglages',
    ]);
    expect(navItems.some((item) => item.path === '/frise')).toBe(true);
  });
});
