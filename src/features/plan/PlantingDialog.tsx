import { useEffect, useId, useState } from 'react';
import type { Catalog, CropChoice, Growing } from '../../data/index.ts';
import type { Id, PlantingOrigin, SowingBatch } from '../../domain/model.ts';
import { ORIGIN_LABELS, batchProgress, cropName, todayIso } from '../../domain/sowing.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';
import { formatDay, plural } from '../../ui/format.ts';
import { CropFields, firstSpeciesId } from '../sowing/CropFields.tsx';

/** The crop chosen in "Ajouter une culture", before choosing its bed. */
export interface CropToPlace {
  origin: PlantingOrigin;
  batchId: Id | null;
  /** A known variety, or a species and the typed name of a variety created when planting. */
  crop: { varietyId: Id } | CropChoice;
  /** "Tomate Cœur de bœuf". */
  name: string;
  /** Plants left in the batch (R9); null for a direct sowing or bought plants. */
  remaining: number | null;
}

/** A batch ready to be placed, with its plants left. */
export function batchToPlace(batch: SowingBatch, growing: Growing, catalog: Catalog): CropToPlace {
  const variety = catalog.varieties.find((v) => v.id === batch.varietyId);
  const species = variety && catalog.species.find((s) => s.id === variety.speciesId);
  return {
    origin: 'batch',
    batchId: batch.id,
    crop: { varietyId: batch.varietyId },
    name: cropName(species, variety),
    remaining: batchProgress(batch, growing.plantings).remaining,
  };
}

interface Props {
  open: boolean;
  catalog: Catalog;
  growing: Growing;
  onCancel: () => void;
  onChoose: (crop: CropToPlace) => void;
}

/** "Ajouter une culture": from a sowing batch, a direct sowing or bought plants (R10). */
export function PlantingDialog({ open, catalog, growing, onCancel, onChoose }: Props) {
  const name = useId();
  const season = Number(todayIso().slice(0, 4));
  const batches = growing.batches
    .map((batch) => batchToPlace(batch, growing, catalog))
    .filter((crop) => (crop.remaining ?? 0) > 0)
    .map((crop) => ({ crop, batch: growing.batches.find((b) => b.id === crop.batchId) as SowingBatch }))
    .sort((a, b) => b.batch.sownOn.localeCompare(a.batch.sownOn));
  const [origin, setOrigin] = useState<PlantingOrigin>('batch');
  const [batchId, setBatchId] = useState('');
  const [choice, setChoice] = useState<CropChoice>({ speciesId: '', varietyName: '' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setOrigin(batches.length > 0 ? 'batch' : 'direct');
    setBatchId(batches[0]?.batch.id ?? '');
    setChoice({ speciesId: firstSpeciesId(catalog), varietyName: '' });
    setError(null);
    // The form starts again each time it opens.
  }, [open]);

  function submit() {
    if (origin === 'batch') {
      const found = batches.find((b) => b.batch.id === batchId);
      if (!found) return setError('Choisis un lot de semis, ou une autre origine.');
      return onChoose(found.crop);
    }
    if (!choice.speciesId) return setError('Choisis une espèce.');
    const species = catalog.species.find((s) => s.id === choice.speciesId);
    const variety = choice.varietyName.trim() ? { name: choice.varietyName.trim() } : undefined;
    onChoose({ origin, batchId: null, crop: choice, name: cropName(species, variety), remaining: null });
  }

  return (
    <FormDialog open={open} title="Ajouter une culture" submitLabel="Choisir la planche" onSubmit={submit} onCancel={onCancel}>
      <fieldset className="choice-group">
        <legend>D'où viennent les plants</legend>
        {(['batch', 'direct', 'bought'] as const).map((value) => (
          <label key={value} className="checkbox">
            <input type="radio" name={name} value={value} checked={origin === value} onChange={() => setOrigin(value)} />
            {ORIGIN_LABELS[value]}
          </label>
        ))}
      </fieldset>
      {origin === 'batch' ? (
        batches.length > 0 ? (
          <label className="field">
            Lot de semis
            <select className="select" value={batchId} onChange={(event) => setBatchId(event.target.value)}>
              {batches.map(({ crop, batch }) => (
                <option key={batch.id} value={batch.id}>
                  {`${crop.name} · semé le ${formatDay(batch.sownOn, Number(batch.sownOn.slice(0, 4)) !== season)} · ${plural(crop.remaining ?? 0, 'plant', 'plants')}`}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="hint">Aucun lot n'a de plants à placer. Ajoute un semis dans l'écran Semis, ou choisis une autre origine.</p>
        )
      ) : (
        <CropFields catalog={catalog} value={choice} onChange={setChoice} />
      )}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}
