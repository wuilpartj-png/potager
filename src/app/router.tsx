import { createHashRouter } from 'react-router';
import { AppLayout } from './AppLayout.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { HomePage } from '../features/home/HomePage.tsx';
import { PlanPage } from '../features/plan/PlanPage.tsx';
import { SowingPage } from '../features/sowing/SowingPage.tsx';
import { HarvestsPage } from '../features/harvests/HarvestsPage.tsx';
import { RotationsPage } from '../features/rotations/RotationsPage.tsx';
import { TimelinePage } from '../features/timeline/TimelinePage.tsx';
import { CropsPage } from '../features/crops/CropsPage.tsx';
import { PlantPage } from '../features/crops/PlantPage.tsx';
import { SettingsPage } from '../features/settings/SettingsPage.tsx';

// Hash routing (…/potager/#/semis): works on GitHub Pages on reload and offline,
// with no server-side rewrite. Paths must match src/app/navigation.ts.
export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'plan', element: <PlanPage /> },
      { path: 'semis', element: <SowingPage /> },
      { path: 'recoltes', element: <HarvestsPage /> },
      { path: 'rotations', element: <RotationsPage /> },
      { path: 'frise', element: <TimelinePage /> },
      { path: 'catalogue', element: <CropsPage /> },
      { path: 'catalogue/:speciesId', element: <PlantPage /> },
      { path: 'reglages', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
