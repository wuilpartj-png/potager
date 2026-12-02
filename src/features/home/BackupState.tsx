import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { backupCopies, giveFolderAccess, usePreferences, useSyncStatus } from '../../data/index.ts';
import { todayIso } from '../../domain/sowing.ts';
import { Banner } from '../../ui/Banner.tsx';
import { formatDay, formatSavedTime } from '../../ui/format.ts';

/** Accueil › state of the saving (mockup: "Données à l'abri"). R17: warns when the data is only in the browser. */
export function BackupState() {
  const status = useSyncStatus();
  const preferences = usePreferences();
  const weekly = useLastWeeklyCopy(status.mode === 'connected' && preferences?.weeklyBackup === true, status.lastSavedAt);
  const settings = (
    <Link to="/reglages" className="home__link">
      Ouvrir les réglages
    </Link>
  );

  switch (status.mode) {
    case 'starting':
      return <Banner tone="info">Recherche du dossier Potager…</Banner>;
    case 'unsupported':
      return (
        <Banner tone="warn">
          <strong>Tes données sont seulement dans ce navigateur.</strong> Ouvre l'appli avec Chrome ou Edge sur ton PC.
        </Banner>
      );
    case 'no-folder':
      return (
        <Banner tone="warn">
          <strong>Tes données sont seulement dans ce navigateur.</strong> Choisis le dossier Potager pour les mettre à
          l'abri. {settings}
        </Banner>
      );
    case 'needs-permission':
      return (
        <Banner tone="warn">
          <strong>L'appli doit retrouver l'accès au dossier.</strong>{' '}
          <button type="button" className="link-button home__link" onClick={() => void giveFolderAccess()}>
            Autoriser l'accès
          </button>
        </Banner>
      );
    case 'error':
      return (
        <Banner tone="alert">
          <strong>Enregistrement en échec.</strong> {status.message} {settings}
        </Banner>
      );
    case 'connected': {
      const saved = status.pending
        ? 'Enregistrement en cours…'
        : status.lastSavedAt !== null
          ? `Enregistré sur Drive ${formatSavedTime(status.lastSavedAt)}.`
          : 'Enregistré sur Drive.';
      return (
        <Banner tone="ok">
          <strong>Données à l'abri.</strong> {saved}
          {weekly !== null && ` Copie de la semaine faite le ${formatDay(todayIso(weekly))}.`}
        </Banner>
      );
    }
  }
}

/** Date of the most recent weekly copy in "sauvegardes", or null. Read again after each save. */
function useLastWeeklyCopy(enabled: boolean, lastSavedAt: number | null): number | null {
  const [date, setDate] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) {
      setDate(null);
      return;
    }
    let alive = true;
    backupCopies()
      .then((copies) => {
        if (alive) setDate(copies.find((c) => c.kind === 'weekly')?.date ?? null);
      })
      .catch(() => {
        if (alive) setDate(null);
      });
    return () => {
      alive = false;
    };
  }, [enabled, lastSavedAt]);
  return date;
}
