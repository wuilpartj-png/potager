import { usePageTitle } from '../../ui/usePageTitle.ts';
import { BackupsCard } from './BackupsCard.tsx';
import { StorageCard } from './StorageCard.tsx';
import './settings.css';

export function SettingsPage() {
  usePageTitle('Réglages');
  return (
    <>
      <h1 tabIndex={-1}>Réglages</h1>
      <div className="card-grid">
        <StorageCard />
        <BackupsCard />
      </div>
      <p className="hint">L'ouverture d'une saison et l'assistant de démarrage arrivent au lot 6.</p>
    </>
  );
}
