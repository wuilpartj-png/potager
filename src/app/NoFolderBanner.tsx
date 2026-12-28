import { useState } from 'react';
import { chooseFolder, folderSync, giveFolderAccess, useSyncStatus } from '../data/index.ts';
import { WarningIcon } from '../ui/icons.tsx';
import { showsSaveError } from './saveError.ts';

/**
 * Red strip on top of every screen as long as nothing is written to a backup folder (R17):
 * none chosen, access to give back after a restart, or saves that fail. It cannot be closed.
 */
export function NoFolderBanner() {
  const status = useSyncStatus();
  const { mode } = status;
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const saveErrorNow = showsSaveError(saveError, status);
  if (saveErrorNow !== saveError) setSaveError(saveErrorNow);
  if (saveErrorNow) return <SaveErrorStrip />;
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

/**
 * A folder is chosen but writing to it fails (moved, renamed, Google Drive stopped). The text does
 * not change with the automatic tries, so that a screen reader does not read it again and again.
 */
function SaveErrorStrip() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function attempt(action: () => Promise<unknown>) {
    setBusy(true);
    setFailed(false);
    try {
      // False: the window to choose a folder was closed.
      if ((await action()) !== false && folderSync.getStatus().mode === 'error') setFailed(true);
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
        <strong>Ton travail n'est plus copié dans ton dossier de sauvegarde.</strong>{' '}
        {failed
          ? "L'enregistrement échoue toujours. Choisis à nouveau le dossier « Potager » de ton Google Drive."
          : 'Vérifie que Google Drive est lancé et que le dossier « Potager » existe toujours.'}
      </p>
      <button type="button" className="button" disabled={busy} onClick={() => void attempt(() => folderSync.saveNow())}>
        Réessayer
      </button>
      <button type="button" className="button" disabled={busy} onClick={() => void attempt(chooseFolder)}>
        Choisir le dossier
      </button>
    </div>
  );
}
