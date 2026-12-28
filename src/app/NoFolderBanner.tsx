import { useState } from 'react';
import { chooseFolder, giveFolderAccess, useSyncStatus } from '../data/index.ts';
import { WarningIcon } from '../ui/icons.tsx';

/**
 * Red strip on top of every screen as long as nothing is written to a backup folder (R17):
 * none chosen, or access to give back after a restart. It cannot be closed.
 */
export function NoFolderBanner() {
  const { mode } = useSyncStatus();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (mode !== 'no-folder' && mode !== 'unsupported' && mode !== 'needs-permission') return null;
  const needsAccess = mode === 'needs-permission';

  async function connect() {
    setBusy(true);
    setFailed(false);
    try {
      await (needsAccess ? giveFolderAccess() : chooseFolder());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="no-folder" role="alert">
      <WarningIcon size={24} />
      <p>
        <strong>Ton travail n'est pas sauvegardé : tu peux tout perdre.</strong>{' '}
        {mode === 'unsupported'
          ? "Ce navigateur ne sait pas écrire dans un dossier. Ouvre l'appli avec Chrome ou Edge sur ton PC."
          : needsAccess
            ? failed
              ? "L'accès n'a pas pu être rétabli. Ouvre les réglages et choisis à nouveau le dossier."
              : "L'appli doit retrouver l'accès au dossier. Clique, puis accepte dans la fenêtre du navigateur."
            : failed
              ? 'Ce dossier ne peut pas être utilisé. Choisis ou crée un dossier « Potager » dans Mon Drive.'
              : 'Choisis le dossier « Potager » de ton Google Drive.'}
      </p>
      {mode !== 'unsupported' && (
        <button type="button" className="button" disabled={busy} onClick={() => void connect()}>
          {needsAccess ? "Autoriser l'accès" : 'Choisir le dossier'}
        </button>
      )}
    </div>
  );
}
