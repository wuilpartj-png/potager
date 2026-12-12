import { describe, expect, it } from 'vitest';
import { menuItems, navItems } from './navigation.ts';

describe('menu', () => {
  it('shows the screens in order, the timeline as « Calendrier » (lots 6c and 6e)', () => {
    expect(menuItems.map((item) => item.label)).toEqual([
      'Accueil',
      'Plan',
      'Semis',
      'Récoltes',
      'Rotations',
      'Calendrier',
      'Catalogue',
      'Réglages',
    ]);
    expect(navItems.some((item) => item.path === '/frise')).toBe(true);
  });
});
