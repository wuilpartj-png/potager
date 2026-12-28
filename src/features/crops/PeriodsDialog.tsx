import { useEffect, useState } from 'react';
import { updateSpecies } from '../../data/index.ts';
import { PERIOD_KINDS, PERIOD_LABELS, periodsToStore, speciesPeriods, type PeriodKind, type SpeciesPeriods } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT_MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const NONE: SpeciesPeriods = { germinate: [], cover: [], sow: [], plant: [], harvest: [] };

/** "Modifier les périodes": the months of each action, to tick (lot S). */
export function PeriodsDialog({ open, species, onClose }: { open: boolean; species: Species; onClose: () => void }) {
  const [months, setMonths] = useState<SpeciesPeriods>(NONE);
  const [busy, setBusy] = useState(false);

  // Start from the periods in use each time the window opens.
  useEffect(() => {
    if (open) setMonths(speciesPeriods(species) ?? NONE);
  }, [open]); // only on opening

  function toggle(kind: PeriodKind, month: number) {
    const on = months[kind].includes(month);
    setMonths({ ...months, [kind]: on ? months[kind].filter((m) => m !== month) : [...months[kind], month] });
  }

  async function submit() {
    setBusy(true);
    try {
      await updateSpecies(species.id, { periods: periodsToStore(species.id, months) });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog
      open={open}
      title={`Périodes : ${species.name.toLowerCase()}`}
      submitLabel="Enregistrer"
      busy={busy}
      onSubmit={() => void submit()}
      onCancel={onClose}
    >
      <p className="hint">Coche les mois de chaque action. Laisse vide ce que tu ne fais pas pour ce légume.</p>
      {PERIOD_KINDS.map((kind) => (
        <fieldset key={kind} className="month-picker">
          <legend>{PERIOD_LABELS[kind]}</legend>
          {MONTHS.map((name, i) => (
            <label key={name} className={`month-picker__month month-picker__month--${kind}`}>
              <input type="checkbox" checked={months[kind].includes(i + 1)} aria-label={name} onChange={() => toggle(kind, i + 1)} />
              <span aria-hidden="true">{SHORT_MONTHS[i]}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </FormDialog>
  );
}
