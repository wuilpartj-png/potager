import { useState, type ReactNode } from 'react';
import { chooseFolder, folderSync, giveFolderAccess, useSyncStatus, type SyncStatus } from '../../data/index.ts';
import { CheckCircleIcon, InfoIcon, WarningIcon } from '../../ui/icons.tsx';
import { formatSavedTime, formatSize } from '../../ui/format.ts';

const PICK_PROBLEM = "Ce dossier ne peut pas être utilisé. Choisis ou crée un dossier « Potager » dans Mon Drive.";

/** Settings › "Où sont tes données": the Drive folder and the state of the automatic saving. */
export function StorageCard() {
  const status = useSyncStatus();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch {
      setProblem(PICK_PROBLEM);
    } finally {
      setBusy(false);
    }
  }

  const connected = status.mode === 'connected' || status.mode === 'error';

  return (
    <section className="card" aria-labelledby="storage-title">
      <h2 id="storage-title">Où sont tes données</h2>
      <StatusBanner status={status} />
      {problem && <Banner tone="alert">{problem}</Banner>}

      {status.folderName && (
        <p>
          Dossier choisi : <strong>{status.folderName}</strong>. Pour être à l'abri, il doit se trouver dans
          Google Drive.
        </p>
      )}

      {connected && (
        <ul className="file-list">
          <li>
            <strong>potager.json</strong>
            <span className="hint">
              toutes les données{status.fileSize !== null && ` · ${formatSize(status.fileSize)}`}
            </span>
          </li>
        </ul>
      )}

      {status.mode === 'no-folder' && (
        <p className="hint">
          Dans la fenêtre qui s'ouvre, va dans Google Drive, puis Mon Drive. Crée ou choisis le dossier
          « Potager », puis accepte que l'appli modifie ses fichiers.
        </p>
      )}

      {status.mode !== 'unsupported' && status.mode !== 'starting' && (
        <div className="button-row">
          {status.mode === 'no-folder' && (
            <button type="button" className="button button--primary" disabled={busy} onClick={() => run(chooseFolder)}>
              Choisir le dossier
            </button>
          )}
          {status.mode === 'needs-permission' && (
            <button type="button" className="button button--primary" disabled={busy} onClick={() => run(giveFolderAccess)}>
              Autoriser l'accès
            </button>
          )}
          {status.mode !== 'no-folder' && (
            <button type="button" className="button button--strong-border" disabled={busy} onClick={() => run(chooseFolder)}>
              Changer de dossier
            </button>
          )}
          {connected && (
            <button type="button" className="button" disabled={busy} onClick={() => run(() => folderSync.saveNow())}>
              {status.mode === 'error' ? 'Réessayer' : 'Enregistrer maintenant'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function StatusBanner({ status }: { status: SyncStatus }) {
  const saved = status.lastSavedAt !== null ? formatSavedTime(status.lastSavedAt) : null;
  switch (status.mode) {
    case 'starting':
      return <Banner tone="info">Recherche du dossier Potager…</Banner>;
    case 'unsupported':
      return (
        <Banner tone="warn">
          <strong>Tes données sont seulement dans ce navigateur.</strong> Il ne sait pas écrire dans un
          dossier : ouvre l'appli avec Chrome ou Edge sur ton PC.
        </Banner>
      );
    case 'no-folder':
      return (
        <Banner tone="warn">
          <strong>Tes données sont seulement dans ce navigateur.</strong> Choisis le dossier Potager de ton
          Google Drive pour les mettre à l'abri.
        </Banner>
      );
    case 'needs-permission':
      return (
        <Banner tone="warn">
          <strong>L'appli doit retrouver l'accès au dossier.</strong> Clique sur « Autoriser l'accès », puis
          accepte dans la fenêtre du navigateur.
        </Banner>
      );
    case 'error':
      return (
        <Banner tone="alert">
          <strong>Enregistrement en échec.</strong> {status.message}
        </Banner>
      );
    case 'connected':
      return (
        <Banner tone="ok">
          <strong>Enregistrement automatique actif.</strong>{' '}
          {status.pending ? 'Enregistrement en cours…' : saved ? `Dernier enregistrement ${saved}.` : null}
        </Banner>
      );
  }
}

function Banner({ tone, children }: { tone: 'ok' | 'info' | 'warn' | 'alert'; children: ReactNode }) {
  const Icon = tone === 'ok' ? CheckCircleIcon : tone === 'info' ? InfoIcon : WarningIcon;
  return (
    <div className={`banner banner--${tone}`} role={tone === 'alert' ? 'alert' : 'status'}>
      <Icon className="banner__icon" size={22} />
      <p>{children}</p>
    </div>
  );
}
