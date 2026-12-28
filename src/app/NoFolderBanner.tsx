import { useState } from 'react';
import { chooseFolder, useSyncStatus } from '../data/index.ts';
import { WarningIcon } from '../ui/icons.tsx';

/** Red strip on top of every screen as long as no backup folder is chosen (R17). It cannot be closed. */
export function NoFolderBanner() {
  const { mode } = useSyncStatus();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (mode !== 'no-folder' && mode !== 'unsupported') return null;

  async function choose() {
    setBusy(true);
    setFailed(false);
    try {
      await chooseFolder();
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
          : failed
            ? 'Ce dossier ne peut pas être utilisé. Choisis ou crée un dossier « Potager » dans Mon Drive.'
            : 'Choisis le dossier « Potager » de ton Google Drive.'}
      </p>
      {mode === 'no-folder' && (
        <button type="button" className="button" disabled={busy} onClick={() => void choose()}>
          Choisir le dossier
        </button>
      )}
    </div>
  );
}
