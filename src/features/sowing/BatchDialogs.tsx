import { useEffect, useState } from 'react';
import { recordLoss, saveBatch, transplantBatch, type Catalog, type CropChoice } from '../../data/index.ts';
import type { SowingBatch, SowingContainer, SowingPlace } from '../../domain/model.ts';
import { CONTAINER_LABELS, PLACE_LABELS, UNSPECIFIED_VARIETY, isIsoDate, todayIso } from '../../domain/sowing.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';
import { parseDecimal } from '../../ui/format.ts';
import { CropFields, firstSpeciesId } from './CropFields.tsx';

/** A whole number of plants or seeds, at least `min`; null otherwise. */
export function parseCount(text: string, min = 1): number | null {
  const value = parseDecimal(text);
  return value !== null && Number.isInteger(value) && value >= min && value <= 100_000 ? value : null;
}

interface BatchDialogProps {
  open: boolean;
  catalog: Catalog;
  /** The batch to change; a new one when undefined. */
  batch?: SowingBatch | undefined;
  /** savedId and the season of the batch when it was saved. */
  onClose: (saved?: { id: string; season: number }) => void;
}

/** "Nouveau semis" or "Modifier le lot". Notes are only asked for a new batch: the card edits them. */
export function BatchDialog({ open, catalog, batch, onClose }: BatchDialogProps) {
  const [crop, setCrop] = useState<CropChoice>({ speciesId: '', varietyName: '' });
  const [sownOn, setSownOn] = useState('');
  const [place, setPlace] = useState<SowingPlace>('indoors');
  const [container, setContainer] = useState<SowingContainer>('tray');
  const [seeds, setSeeds] = useState('');
  const [toTransplant, setToTransplant] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const variety = batch ? catalog.varieties.find((v) => v.id === batch.varietyId) : undefined;
    setCrop({
      speciesId: variety?.speciesId ?? firstSpeciesId(catalog),
      varietyName: variety && variety.name !== UNSPECIFIED_VARIETY ? variety.name : '',
    });
    setSownOn(batch?.sownOn ?? todayIso());
    setPlace(batch?.place ?? 'indoors');
    setContainer(batch?.container ?? 'tray');
    setSeeds(batch ? String(batch.seedsSown) : '');
    setToTransplant(batch?.toTransplant ?? true);
    setNotes(batch?.notes ?? '');
    setError(null);
    // The form starts again each time it opens.
  }, [open]);

  async function submit() {
    const seedsSown = parseCount(seeds);
    if (!crop.speciesId) return setError('Choisis une espèce.');
    if (!isIsoDate(sownOn)) return setError('Choisis la date du semis.');
    if (seedsSown === null) return setError('Tape le nombre de graines semées, par exemple 30.');
    setBusy(true);
    try {
      const id = await saveBatch({ ...crop, id: batch?.id, sownOn, place, container, seedsSown, toTransplant, notes: batch ? batch.notes : notes });
      onClose({ id, season: Number(sownOn.slice(0, 4)) });
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog
      open={open}
      title={batch ? 'Modifier le lot' : 'Nouveau semis'}
      submitLabel="Enregistrer"
      busy={busy}
      onSubmit={() => void submit()}
      onCancel={() => onClose()}
    >
      <CropFields catalog={catalog} value={crop} onChange={setCrop} />
      <div className="form-row">
        <label className="field">
          Date du semis
          <input className="input" type="date" value={sownOn} onChange={(event) => setSownOn(event.target.value)} />
        </label>
        <label className="field">
          Graines semées
          <input
            className="input"
            inputMode="numeric"
            value={seeds}
            placeholder="30"
            aria-invalid={error !== null && parseCount(seeds) === null}
            onChange={(event) => setSeeds(event.target.value)}
          />
        </label>
      </div>
      <div className="form-row">
        <label className="field">
          Lieu
          <select className="select" value={place} onChange={(event) => setPlace(event.target.value as SowingPlace)}>
            {Object.entries(PLACE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {capitalize(label)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Contenant
          <select className="select" value={container} onChange={(event) => setContainer(event.target.value as SowingContainer)}>
            {Object.entries(CONTAINER_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {capitalize(label)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={toTransplant} onChange={(event) => setToTransplant(event.target.checked)} />
        À repiquer avant la mise en place
      </label>
      {!batch && (
        <label className="field">
          Notes (facultatif)
          <textarea className="textarea" value={notes} maxLength={2000} onChange={(event) => setNotes(event.target.value)} />
        </label>
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}

interface TransplantDialogProps {
  batch: SowingBatch | null;
  /** Plants that can be transplanted: seeds sown minus losses. */
  suggested: number;
  onClose: () => void;
}

/** "Repiquer": the date and the number of plants transplanted (R9). */
export function TransplantDialog({ batch, suggested, onClose }: TransplantDialogProps) {
  const [on, setOn] = useState('');
  const [plants, setPlants] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!batch) return;
    setOn(batch.transplantedOn ?? todayIso());
    setPlants(String(batch.plantsTransplanted ?? Math.max(suggested, 0)));
    setError(null);
  }, [batch]);

  async function submit() {
    const count = parseCount(plants, 0);
    if (!batch) return;
    if (!isIsoDate(on)) return setError('Choisis la date du repiquage.');
    if (count === null) return setError('Tape le nombre de plants repiqués, par exemple 24.');
    setBusy(true);
    try {
      await transplantBatch(batch.id, on, count);
      onClose();
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog open={batch !== null} title="Repiquer le lot" submitLabel="Repiquer" busy={busy} onSubmit={() => void submit()} onCancel={onClose}>
      <div className="form-row">
        <label className="field">
          Date du repiquage
          <input className="input" type="date" value={on} onChange={(event) => setOn(event.target.value)} />
        </label>
        <label className="field">
          Plants repiqués
          <input className="input" inputMode="numeric" value={plants} onChange={(event) => setPlants(event.target.value)} />
        </label>
      </div>
      <p className="hint">Les plants qui n'ont pas levé ne comptent plus : ce nombre devient le compte du lot.</p>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}

/** "Noter une perte de plants" (R9): at most the plants that remain. */
export function LossDialog({ batch, remaining, onClose }: { batch: SowingBatch | null; remaining: number; onClose: () => void }) {
  const [plants, setPlants] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!batch) return;
    setPlants('');
    setError(null);
  }, [batch]);

  async function submit() {
    const count = parseCount(plants);
    if (!batch) return;
    if (count === null) return setError('Tape le nombre de plants perdus, par exemple 2.');
    if (count > remaining) return setError(`Il ne reste que ${remaining} ${remaining > 1 ? 'plants' : 'plant'} dans ce lot.`);
    setBusy(true);
    try {
      await recordLoss(batch.id, count);
      onClose();
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog open={batch !== null} title="Noter une perte de plants" submitLabel="Noter la perte" busy={busy} onSubmit={() => void submit()} onCancel={onClose}>
      <label className="field">
        Plants perdus
        <input className="input" inputMode="numeric" value={plants} placeholder="2" onChange={(event) => setPlants(event.target.value)} />
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
