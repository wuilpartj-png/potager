import { usePageTitle } from '../../ui/usePageTitle.ts';
import { SettingsIcon } from '../../ui/icons.tsx';
import { BackupsCard } from './BackupsCard.tsx';
import { ExcelCard } from './ExcelCard.tsx';
import { PreferencesCard } from './PreferencesCard.tsx';
import { SeasonCard } from './SeasonCard.tsx';
import { StorageCard } from './StorageCard.tsx';
import './settings.css';

export function SettingsPage() {
  usePageTitle('Réglages');
  return (
    <>
      <h1 tabIndex={-1} className="page-title">
        <SettingsIcon size={28} />
        Réglages
      </h1>
      <div className="card-grid">
        <StorageCard />
        <BackupsCard />
        <ExcelCard />
        <SeasonCard />
        <PreferencesCard />
      </div>
    </>
  );
}
