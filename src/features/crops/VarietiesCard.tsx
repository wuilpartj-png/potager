import { useState } from 'react';
import { deleteVariety, saveVariety } from '../../data/index.ts';
import { searchKey } from '../../domain/catalogView.ts';
import type { Species, Variety } from '../../domain/model.ts';
import { Banner } from '../../ui/Banner.tsx';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { FormDialog } from '../../ui/FormDialog.tsx';

interface Draft {
  id?: string;
  name: string;
  notes: string;
}

/** Plant page › "Variétés": add, rename, note, delete (lot 2). Last sowing comes with lot 4. */
export function VarietiesCard({ species, varieties }: { species: Species; varieties: Variety[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Variety | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function open(next: Draft) {
    setMessage(null);
    setError(null);
    setDraft(next);
  }

  async function save() {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) return setError('Donne un nom à la variété.');
    const twin = varieties.find((v) => v.id !== draft.id && searchKey(v.name) === searchKey(name));
    if (twin) return setError(`La variété ${twin.name} existe déjà pour cette plante.`);
    setBusy(true);
    try {
      await saveVariety({ id: draft.id, speciesId: species.id, name, notes: draft.notes.trim() });
      setDraft(null);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!toDelete) return;
    setBusy(true);
    try {
      const deleted = await deleteVariety(toDelete.id);
      if (!deleted) setMessage(`${toDelete.name} a des semis ou des cultures : la variété reste, avec son historique.`);
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  }

  return (
    <section className="card" aria-labelledby="varieties-title">
      <div className="card__head">
        <h2 id="varieties-title">Variétés ({varieties.length})</h2>
        <button type="button" className="button" onClick={() => open({ name: '', notes: '' })}>
          Ajouter une variété
        </button>
      </div>

      {varieties.length === 0 ? (
        <p className="hint">Aucune variété pour l'instant. Ajoute celles que tu sèmes ou que tu achètes en plants.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Variété</th>
              <th scope="col">Mes notes</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {varieties.map((variety) => (
              <tr key={variety.id}>
                <td>
                  <strong>{variety.name}</strong>
                </td>
                <td>{variety.notes}</td>
                <td>
                  <div className="button-row varieties__actions">
                    <button
                      type="button"
                      className="button"
                      aria-label={`Modifier ${variety.name}`}
                      onClick={() => open({ id: variety.id, name: variety.name, notes: variety.notes })}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="button"
                      aria-label={`Supprimer ${variety.name}`}
                      onClick={() => {
                        setMessage(null);
                        setToDelete(variety);
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {message && <Banner tone="warn">{message}</Banner>}

      <FormDialog
        open={draft !== null}
        title={draft?.id ? 'Modifier la variété' : `Ajouter une variété de ${species.name.toLowerCase()}`}
        submitLabel="Enregistrer"
        busy={busy}
        onSubmit={() => void save()}
        onCancel={() => setDraft(null)}
      >
        <label className="field">
          Nom de la variété
          <input
            className="input"
            value={draft?.name ?? ''}
            placeholder="Cœur de bœuf"
            maxLength={80}
            aria-invalid={error !== null}
            aria-describedby={error ? 'variety-error' : undefined}
            onChange={(event) => draft && setDraft({ ...draft, name: event.target.value })}
          />
        </label>
        {error && (
          <p id="variety-error" className="field__error">
            {error}
          </p>
        )}
        <label className="field">
          Mes notes
          <textarea
            className="textarea"
            value={draft?.notes ?? ''}
            placeholder="Précoce, bonne en coulis"
            maxLength={1000}
            onChange={(event) => draft && setDraft({ ...draft, notes: event.target.value })}
          />
        </label>
      </FormDialog>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer cette variété ?"
        confirmLabel="Supprimer"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setToDelete(null)}
      >
        <p>La variété {toDelete?.name} et ses notes seront supprimées.</p>
      </ConfirmDialog>
    </section>
  );
}
