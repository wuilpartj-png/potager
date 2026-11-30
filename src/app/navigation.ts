import type { ComponentType, SVGProps } from 'react';
import {
  CatalogueIcon,
  HarvestIcon,
  HomeIcon,
  PlanIcon,
  RotationIcon,
  SettingsIcon,
  SowingIcon,
  TimelineIcon,
} from '../ui/icons.tsx';

export interface NavItem {
  /** Route path, shown after `#` in the address bar. */
  path: string;
  /** Menu label (from the mockup). */
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/** Main menu, in the mockup's order. */
export const navItems: readonly NavItem[] = [
  { path: '/', label: 'Accueil', icon: HomeIcon },
  { path: '/plan', label: 'Plan', icon: PlanIcon },
  { path: '/semis', label: 'Semis', icon: SowingIcon },
  { path: '/recoltes', label: 'Récoltes', icon: HarvestIcon },
  { path: '/rotations', label: 'Rotations', icon: RotationIcon },
  { path: '/frise', label: 'Frise', icon: TimelineIcon },
  { path: '/catalogue', label: 'Catalogue', icon: CatalogueIcon },
  { path: '/reglages', label: 'Réglages', icon: SettingsIcon },
];
