import { useEffect, useRef, useState } from 'react';
import { addHarvest, useGrowing, useHarvests, usePreferences, type Catalog } from '../../data/index.ts';
import { UNITS, UNIT_LABELS, harvestError, lastUnit } from '../../domain/harvest.ts';
import type { HarvestUnit, IsoDate, Planting } from '../../domain/model.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';
import { formatDay, parseDecimal } from '../../ui/format.ts';
import './harvests.css';

interface Props {
  /** The crop harvested; null closes the dialog. */
  planting: Planting | null;
  name: string;
  catalog: Catalog;
  today: IsoDate;
  onClose: () => void;
}

/**
 * "Ajouter une récolte" from a bed (path 4 of the specification): the crop is known, the day stays
 * within its time on the bed (R11), the unit comes back from the last one of the species (R12).
 */
export function HarvestDialog({ planting, name, catalog, today, onClose }: Props) {
  const growing = useGrowing();
  const harvests = useHarvests();
  const preferences = usePreferences();
  const [date, setDate] = useState(today);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<HarvestUnit>('kg');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const quantityRef = useRef<HTMLInputElement>(null);
  const last = planting?.endOn && planting.endOn < today ? planting.endOn : today;

  useEffect(() => {
    if (!planting) return;
    setDate(last);
    setQuantity('');
    setNote('');
    setError(null);
    // The dialog is open by now (its own effect runs first): the quantity is what is typed first.
    quantityRef.current?.focus();
    const speciesId = catalog.varieties.find((v) => v.id === planting.varietyId)?.speciesId;
    setUnit(
      lastUnit(speciesId, { harvests: harvests ?? [], plantings: growing?.plantings ?? [], varieties: catalog.varieties }, preferences?.defaultUnit ?? 'kg'),
    );
    // Reset when another crop is chosen, not at each change of the data.
  }, [planting?.id]);

  async function submit() {
    if (!planting) return;
    const amount = parseDecimal(quantity);
    const problem = harvestError({ harvestedOn: date, quantity: amount }, today);
    if (problem) return setError(problem);
    // R11: the crop was on the bed that day.
    if (date < planting.startOn || (planting.endOn !== null && date > planting.endOn)) {
      return setError('Choisis un jour où la culture était en place.');
    }
    setBusy(true);
    try {
      await addHarvest({ plantingId: planting.id, harvestedOn: date, quantity: amount as number, unit, note });
      onClose();
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog open={planting !== null} title="Ajouter une récolte" submitLabel="Ajouter" busy={busy} onSubmit={() => void submit()} onCancel={onClose}>
      <p>
        {name}, en place depuis le {planting ? formatDay(planting.startOn, true) : ''}.
      </p>
      <label className="field">
        Date
        <input className="input" type="date" value={date} min={planting?.startOn} max={last} onChange={(event) => setDate(event.target.value)} />
      </label>
      <div className="form-row">
        <label className="field">
          Quantité
          <input
            className="input harvest-quantity"
            inputMode="decimal"
            autoComplete="off"
            value={quantity}
            ref={quantityRef}
            placeholder="1,8"
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
        <label className="field">
          Unité
          <select className="select" value={unit} onChange={(event) => setUnit(event.target.value as HarvestUnit)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABELS[u]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        Note
        <input className="input" value={note} autoComplete="off" onChange={(event) => setNote(event.target.value)} />
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}
