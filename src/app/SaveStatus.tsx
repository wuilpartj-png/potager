import { Link } from 'react-router';
import { useSyncStatus, type SyncStatus } from '../data/index.ts';
import { formatSavedTime } from '../ui/format.ts';
import { CheckCircleIcon, WarningIcon } from '../ui/icons.tsx';

/** Bottom of the menu: where the data is (DESIGN.md › Layout). R17: warns when it is only in the browser. */
export function SaveStatus() {
  const status = useSyncStatus();
  const { text, warning } = describe(status);
  const Icon = warning ? WarningIcon : CheckCircleIcon;

  return (
    <div className="save-status" role="status">
      {status.mode === 'starting' ? (
        <span>{text}</span>
      ) : warning ? (
        <Link to="/reglages" className="save-status__link">
          <Icon size={18} />
          <span>{text}</span>
        </Link>
      ) : (
        <span className="save-status__ok">
          <Icon size={18} />
          <span>{text}</span>
        </span>
      )}
    </div>
  );
}

function describe(status: SyncStatus): { text: string; warning: boolean } {
  switch (status.mode) {
    case 'starting':
      return { text: 'Recherche du dossier…', warning: false };
    case 'unsupported':
    case 'no-folder':
      return { text: 'Données dans ce navigateur seulement', warning: true };
    case 'needs-permission':
      return { text: "Accès au dossier à autoriser", warning: true };
    case 'error':
      return { text: 'Enregistrement en échec', warning: true };
    case 'connected':
      if (status.pending) return { text: 'Enregistrement en cours…', warning: false };
      return {
        text: status.lastSavedAt ? `Sauvé sur Drive ${formatSavedTime(status.lastSavedAt)}` : 'Sauvé sur Drive',
        warning: false,
      };
  }
}
