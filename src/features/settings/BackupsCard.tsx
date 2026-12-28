import { useEffect, useRef, useState } from 'react';
import {
  FileFormatError,
  RestoreError,
  backupCopies,
  exportCopy,
  restoreBackup,
  restoreFile,
  updatePreferences,
  usePreferences,
  useSyncStatus,
  type BackupCopy,
  type RestoreResult,
} from '../../data/index.ts';
import { Banner, type BannerTone } from '../../ui/Banner.tsx';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { formatLongDate } from '../../ui/format.ts';

const KEEP_OPTIONS = [4, 8, 12, 26];
const SHOWN_COPIES = 10;

const KIND_LABELS: Record<Exclude<BackupCopy['kind'], 'weekly'>, string> = {
  'avant-restauration': 'avant une restauration',
  'avant-import': 'avant un import Excel',
  'avant-remplacement': 'fichier remplacé',
  navigateur: 'modifications du navigateur',
  illisible: 'fichier illisible',
};

interface PendingRestore {
  question: string;
  run: () => Promise<RestoreResult>;
}

/** Settings › "Copies de sécurité": weekly copies, export, restoration (R14). */
export function BackupsCard() {
  const status = useSyncStatus();
  const prefs = usePreferences();
  const [copies, setCopies] = useState<BackupCopy[]>([]);
  const [pending, setPending] = useState<PendingRestore | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: BannerTone; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const connected = status.mode === 'connected';

  // Reload the list after each save (a weekly copy may have been added).
  useEffect(() => {
    let alive = true;
    backupCopies()
      .then((list) => alive && setCopies(list.filter((copy) => copy.kind !== 'illisible')))
      .catch(() => alive && setCopies([]));
    return () => {
      alive = false;
    };
  }, [status.mode, status.folderName, status.lastSavedAt]);

  async function confirmRestore() {
    if (!pending) return;
    setBusy(true);
    try {
      const result = await pending.run();
      setFeedback({
        tone: 'ok',
        text: result.downloaded
          ? `Copie restaurée. L'état d'avant a été téléchargé : ${result.safetyCopy}.`
          : `Copie restaurée. L'état d'avant est gardé dans ${result.safetyCopy}.`,
      });
    } catch (error) {
      const text =
        error instanceof FileFormatError || error instanceof RestoreError
          ? error.message
          : "La restauration n'a pas marché. Rien n'a été remplacé.";
      setFeedback({ tone: 'alert', text });
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  function askFile(file: File | undefined) {
    if (!file) return;
    setFeedback(null);
    setPending({ question: `Restaurer le fichier ${file.name} ?`, run: () => restoreFile(file) });
  }

  return (
    <section className="card" aria-labelledby="backups-title">
      <h2 id="backups-title">Copies de sécurité</h2>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={prefs?.weeklyBackup ?? true}
          disabled={!prefs}
          onChange={(event) => void updatePreferences({ weeklyBackup: event.target.checked })}
        />
        Faire une copie datée chaque semaine
      </label>

      <div className="field-inline backups__keep">
        <label htmlFor="backups-keep">Garder</label>
        <select
          id="backups-keep"
          className="select"
          value={prefs?.backupsToKeep ?? 8}
          disabled={!prefs || !prefs.weeklyBackup}
          onChange={(event) => void updatePreferences({ backupsToKeep: Number(event.target.value) })}
        >
          {KEEP_OPTIONS.map((n) => (
            <option key={n} value={n}>
              les {n} dernières
            </option>
          ))}
        </select>
      </div>

      {connected ? (
        copies.length > 0 ? (
          <ul className="copy-list">
            {copies.slice(0, SHOWN_COPIES).map((copy) => (
              <li key={copy.path}>
                <span>{copyLabel(copy)}</span>
                <button
                  type="button"
                  className="button button--small"
                  disabled={busy}
                  onClick={() => {
                    setFeedback(null);
                    setPending({ question: `Restaurer la copie du ${copyLabel(copy, false)} ?`, run: () => restoreBackup(copy) });
                  }}
                >
                  Restaurer
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint">Aucune copie datée pour l'instant. La première arrive au prochain enregistrement.</p>
        )
      ) : (
        <p className="hint">Les copies datées vont dans le dossier Potager, une fois qu'il est choisi.</p>
      )}
      {copies.length > SHOWN_COPIES && (
        <p className="hint">Les {copies.length - SHOWN_COPIES} copies plus anciennes sont dans le dossier sauvegardes.</p>
      )}

      {feedback && <Banner tone={feedback.tone}>{feedback.text}</Banner>}

      <div className="button-row">
        <button type="button" className="button" disabled={busy} onClick={() => void exportCopy()}>
          Exporter une copie
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => fileInput.current?.click()}>
          Restaurer depuis un fichier
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            askFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>
      <p className="hint">
        Restaurer remplace les données actuelles. L'appli fait d'abord une copie de ce qui existe, pour
        pouvoir revenir en arrière.
      </p>

      <ConfirmDialog
        open={pending !== null}
        title="Remplacer les données actuelles ?"
        confirmLabel="Restaurer"
        busy={busy}
        onConfirm={() => void confirmRestore()}
        onCancel={() => setPending(null)}
      >
        <p>{pending?.question}</p>
        <p>L'appli garde d'abord une copie de l'état actuel. Tu pourras revenir en arrière.</p>
      </ConfirmDialog>
    </section>
  );
}

/** "Lundi 23 novembre 2026", or "Mardi 1 décembre 2026, 14:02 · avant une restauration". */
function copyLabel(copy: BackupCopy, capital = true): string {
  let date = formatLongDate(copy.date);
  if (!capital) date = date.charAt(0).toLowerCase() + date.slice(1);
  if (copy.kind === 'weekly') return date;
  const time = new Date(copy.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time} · ${KIND_LABELS[copy.kind]}`;
}
