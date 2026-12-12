import { usePageTitle } from '../../ui/usePageTitle.ts';
import { Picto } from '../../assets/pictos.tsx';
import { BackupsCard } from './BackupsCard.tsx';
import { PreferencesCard } from './PreferencesCard.tsx';
import { SeasonCard } from './SeasonCard.tsx';
import { StorageCard } from './StorageCard.tsx';
import './settings.css';

export function SettingsPage() {
  usePageTitle('Réglages');
  return (
    <>
      <h1 tabIndex={-1} className="page-title">
        <Picto name="settings" size={40} />
        Réglages
      </h1>
      <div className="card-grid">
        <StorageCard />
        <BackupsCard />
        <SeasonCard />
        <PreferencesCard />
      </div>
    </>
  );
}
