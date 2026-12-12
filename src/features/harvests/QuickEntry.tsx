import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { addHarvest, usePreferences, type Catalog, type Growing } from '../../data/index.ts';
import { UNITS, UNIT_LABELS, formatQuantity, harvestChoices, harvestError, lastUnit } from '../../domain/harvest.ts';
import type { Harvest, HarvestUnit } from '../../domain/model.ts';
import { parseDecimal } from '../../ui/format.ts';

interface Props {
  catalog: Catalog;
  growing: Growing;
  harvests: Harvest[];
  today: string;
}

/**
 * "Ajouter une récolte" (mockup: Recoltes): Enter adds the line and leaves the form ready for the
 * next one. The list offers only the crops in place on the chosen day (R11); the unit comes back
 * from the last one used for the species (R12).
 */
export function QuickEntry({ catalog, growing, harvests, today }: Props) {
  const preferences = usePreferences();
  const [date, setDate] = useState(today);
  const [plantingId, setPlantingId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<HarvestUnit>('kg');
  const [note, setNote] = useState('');
  const [error, setError] = useState<{ field: 'date' | 'crop' | 'quantity'; text: string } | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cropRef = useRef<HTMLSelectElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const choices = useMemo(() => harvestChoices({ ...catalog, beds: growing.beds, plantings: growing.plantings }, date), [catalog, growing, date]);
  const chosen = choices.find((c) => c.crop.planting.id === plantingId);

  // A crop no longer in place on the new day is unselected (R11).
  useEffect(() => {
    if (plantingId && !chosen) setPlantingId('');
  }, [plantingId, chosen]);

  function chooseCrop(id: string) {
    setPlantingId(id);
    const crop = choices.find((c) => c.crop.planting.id === id)?.crop;
    if (crop) setUnit(lastUnit(crop.species?.id, { harvests, plantings: growing.plantings, varieties: catalog.varieties }, preferences?.defaultUnit ?? 'kg'));
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    setDone(null);
    const amount = parseDecimal(quantity);
    const problem = harvestError({ harvestedOn: date, quantity: amount }, today);
    if (problem && problem.includes('date')) return fail('date', problem);
    if (!chosen) return fail('crop', choices.length ? 'Choisis la culture récoltée.' : "Aucune culture n'est en place ce jour-là.");
    if (problem || amount === null) return fail('quantity', problem ?? '');
    setBusy(true);
    // Ready for the next line at once, even before the save ends: a quick typist goes on without waiting.
    cropRef.current?.focus();
    try {
      await addHarvest({ plantingId: chosen.crop.planting.id, harvestedOn: date, quantity: amount, unit, note });
      setError(null);
      setDone(`Récolte ajoutée : ${chosen.label}, ${formatQuantity(amount, unit)}.`);
      setQuantity('');
      setNote('');
    } catch {
      fail('quantity', "Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  function fail(field: 'date' | 'crop' | 'quantity', text: string) {
    setError({ field, text });
    ({ date: dateRef, crop: cropRef, quantity: quantityRef })[field].current?.focus();
  }

  // Enter in a list (crop, unit) adds the line too, like in a text field.
  function onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && event.target instanceof HTMLSelectElement) {
      event.preventDefault();
      void submit();
    }
  }

  const errorId = 'harvest-entry-error';
  const describedBy = (field: 'date' | 'crop' | 'quantity') => (error?.field === field ? errorId : undefined);

  return (
    <section className="quick-entry" aria-labelledby="quick-entry-title">
      <h2 id="quick-entry-title">Ajouter une récolte</h2>
      <form className="quick-entry__form" onSubmit={(event) => void submit(event)} onKeyDown={onKeyDown} noValidate>
        <label className="field quick-entry__date">
          Date
          <input
            ref={dateRef}
            className="input"
            type="date"
            value={date}
            max={today}
            aria-invalid={error?.field === 'date'}
            aria-describedby={describedBy('date')}
            onChange={(event) => setDate(event.target.value)}
            onKeyDown={(event) => {
              // Chrome stops on the calendar button after the year: Tab goes straight to the crop (the calendar opens with Alt+Down).
              if (event.key === 'Tab' && !event.shiftKey) {
                event.preventDefault();
                cropRef.current?.focus();
              }
            }}
          />
        </label>
        <label className="field quick-entry__crop">
          Culture en place
          <span className="quick-entry__crop-row">
          {/* The chosen vegetable's picture: a native list cannot show one in its options. */}
          <VegetableIcon icon={choices.find((c) => c.crop.planting.id === plantingId)?.crop.species?.icon ?? ''} size={36} />
          <select
            ref={cropRef}
            className="select"
            value={plantingId}
            aria-invalid={error?.field === 'crop'}
            aria-describedby={describedBy('crop')}
            onChange={(event) => chooseCrop(event.target.value)}
            onKeyDown={(event) => {
              // Shift+Tab would land on the year of the date: back to the day, ready to type the next date.
              if (event.key === 'Tab' && event.shiftKey) {
                event.preventDefault();
                dateRef.current?.focus();
              }
            }}
          >
            <option value="">{choices.length ? 'Choisis une culture' : 'Aucune culture en place ce jour-là'}</option>
            {choices.map((choice) => (
              <option key={choice.crop.planting.id} value={choice.crop.planting.id}>
                {choice.label}
              </option>
            ))}
          </select>
          </span>
        </label>
        <label className="field quick-entry__quantity">
          Quantité
          <input
            ref={quantityRef}
            className="input harvest-quantity"
            inputMode="decimal"
            autoComplete="off"
            value={quantity}
            placeholder="1,8"
            aria-invalid={error?.field === 'quantity'}
            aria-describedby={describedBy('quantity')}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
        <label className="field quick-entry__unit">
          Unité
          <select className="select" value={unit} onChange={(event) => setUnit(event.target.value as HarvestUnit)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABELS[u]}
              </option>
            ))}
          </select>
        </label>
        <label className="field quick-entry__note">
          Note
          <input className="input" value={note} autoComplete="off" placeholder="Pour la soupe" onChange={(event) => setNote(event.target.value)} />
        </label>
        <button type="submit" className="button button--accent quick-entry__submit" disabled={busy}>
          Ajouter
        </button>
      </form>
      <div aria-live="polite">
        {error ? (
          <p id={errorId} className="field__error" role="alert">
            {error.text}
            {error.field === 'crop' && choices.length === 0 && (
              <>
                {' '}
                <Link to="/plan?mode=cultiver">Ouvrir le plan</Link>
              </>
            )}
          </p>
        ) : (
          done && <p className="quick-entry__done">{done}</p>
        )}
      </div>
      <p className="quick-entry__hint">
        Entrée ajoute la ligne et laisse le formulaire prêt pour la suivante. La liste ne propose que les cultures en place à cette
        date, et l'unité se souvient de la dernière utilisée pour chaque légume.
      </p>
    </section>
  );
}
