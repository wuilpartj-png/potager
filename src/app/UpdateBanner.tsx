import { useState } from 'react';
import { installUpdate, useUpdateReady } from './registerServiceWorker.ts';

/** Shown when a new version is waiting. The page reloads only on click. */
export function UpdateBanner() {
  const ready = useUpdateReady();
  const [busy, setBusy] = useState(false);
  if (!ready) return null;

  return (
    <div className="banner banner--info update-banner" role="status">
      <p>
        <strong>Une nouvelle version de l'appli est prête.</strong> Mets à jour quand tu as fini ta
        saisie.
      </p>
      <button
        type="button"
        className="button button--primary"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void installUpdate();
        }}
      >
        Mettre à jour
      </button>
    </div>
  );
}
