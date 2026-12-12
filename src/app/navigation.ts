import type { PictoName } from '../assets/pictos.tsx';

export interface NavItem {
  /** Route path, shown after `#` in the address bar. */
  path: string;
  /** Menu label (from the mockup). */
  label: string;
  /** Colored pictogram, understood without reading (src/assets/pictos.tsx). */
  picto: PictoName;
  /** Screen not finished yet: kept out of the menu, still reachable by its address (lot C). */
  hidden?: true;
}

/** Main menu, in the mockup's order. */
export const navItems: readonly NavItem[] = [
  { path: '/', label: 'Accueil', picto: 'home' },
  { path: '/plan', label: 'Plan', picto: 'plan' },
  { path: '/semis', label: 'Semis', picto: 'sowing' },
  { path: '/recoltes', label: 'Récoltes', picto: 'harvest' },
  { path: '/rotations', label: 'Rotations', picto: 'rotation' },
  { path: '/frise', label: 'Calendrier', picto: 'timeline' },
  { path: '/catalogue', label: 'Catalogue', picto: 'catalogue' },
  { path: '/reglages', label: 'Réglages', picto: 'settings' },
];

/** Items shown in the menu: the finished screens only. */
export const menuItems: readonly NavItem[] = navItems.filter((item) => !item.hidden);
