import { useEffect, useState } from 'react';
import { PHOTO_LABELS, VEGETABLE_ICONS, VegetableIcon } from '../../assets/vegetables.tsx';
import { saveSpecies, type Catalog, type SpeciesInput } from '../../data/index.ts';
import { defaultCatalog } from '../../domain/catalog.ts';
import { DEMAND_LABELS, KIND_LABELS, byCommonName, searchKey } from '../../domain/catalogView.ts';
import type { Demand, Id, Species, SpeciesKind } from '../../domain/model.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';

/** Name of each pictogram, for screen readers: the species it was drawn for. */
const ICON_LABELS = new Map([
  ...Object.entries(PHOTO_LABELS),
  ...defaultCatalog().species.map((s) => [s.icon, s.name] as const),
]);
const LEAF_ICON = 'leaf';

interface Props {
  open: boolean;
  catalog: Catalog;
  /** The species to change; absent to add one. */
  species?: Species | undefined;
  onClose: (savedId?: Id) => void;
}

function emptyInput(catalog: Catalog): SpeciesInput {
  return {
    name: '',
    latinName: '',
    familyId: [...catalog.families].sort(byCommonName)[0]?.id ?? '',
    kind: 'leaf',
    demand: 'medium',
    perennial: false,
    icon: LEAF_ICON,
    notes: '',
    plantSpacing: null,
    rowSpacing: null,
    spacingSource: '',
    periods: null,
  };
}

/** "Ajouter une espèce" (catalogue) and "Modifier la fiche" (plant page). */
export function SpeciesDialog({ open, catalog, species, onClose }: Props) {
  const [input, setInput] = useState<SpeciesInput>(() => emptyInput(catalog));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Spacing as typed, in centimeters (lot P2); empty when not known. */
  const [spacing, setSpacing] = useState({ plant: '', row: '' });

  // Start from the sheet (or an empty one) each time the window opens.
  useEffect(() => {
    if (!open) return;
    setError(null);
    if (species) {
      const { id: _id, updatedAt: _updatedAt, ...rest } = species;
      setInput(rest);
      setSpacing({ plant: species.plantSpacing?.toString() ?? '', row: species.rowSpacing?.toString() ?? '' });
    } else {
      setInput(emptyInput(catalog));
      setSpacing({ plant: '', row: '' });
    }
  }, [open]); // only on opening

  const set = <K extends keyof SpeciesInput>(key: K, value: SpeciesInput[K]) => setInput({ ...input, [key]: value });

  async function submit() {
    const name = input.name.trim();
    if (!name) return setError('Donne un nom à la plante.');
    const twin = catalog.species.find((s) => s.id !== species?.id && searchKey(s.name) === searchKey(name));
    if (twin) return setError(`${twin.name} est déjà dans le catalogue.`);
    if (!catalog.families.some((f) => f.id === input.familyId)) return setError('Choisis la famille de la plante.');
    const plantSpacing = parseSpacing(spacing.plant);
    const rowSpacing = parseSpacing(spacing.row);
    if (plantSpacing === undefined || rowSpacing === undefined) {
      return setError("Tape l'espacement en centimètres, de 1 à 500, ou laisse vide.");
    }
    setBusy(true);
    try {
      const id = await saveSpecies({ ...input, plantSpacing, rowSpacing, spacingSource: input.spacingSource.trim(), id: species?.id });
      onClose(id);
    } finally {
      setBusy(false);
    }
  }

  const icons = [...VEGETABLE_ICONS, LEAF_ICON];

  return (
    <FormDialog
      open={open}
      title={species ? `Modifier la fiche ${species.name.toLowerCase()}` : 'Ajouter une espèce'}
      submitLabel="Enregistrer"
      busy={busy}
      onSubmit={() => void submit()}
      onCancel={() => onClose()}
    >
      <label className="field">
        Nom
        <input
          className="input"
          value={input.name}
          placeholder="Cerfeuil"
          maxLength={60}
          aria-invalid={error !== null}
          aria-describedby={error ? 'species-error' : undefined}
          onChange={(event) => set('name', event.target.value)}
        />
      </label>
      {error && (
        <p id="species-error" className="field__error">
          {error}
        </p>
      )}
      <label className="field">
        Nom latin (facultatif)
        <input
          className="input"
          value={input.latinName}
          placeholder="Anthriscus cerefolium"
          maxLength={80}
          onChange={(event) => set('latinName', event.target.value)}
        />
      </label>
      <label className="field">
        Famille
        <select className="select" value={input.familyId} onChange={(event) => set('familyId', event.target.value)}>
          {[...catalog.families].sort(byCommonName).map((family) => (
            <option key={family.id} value={family.id}>
              {family.commonName}
            </option>
          ))}
        </select>
      </label>
      <div className="species-form__row">
        <label className="field">
          Type
          <select className="select" value={input.kind} onChange={(event) => set('kind', event.target.value as SpeciesKind)}>
            {Object.entries(KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Exigence
          <select className="select" value={input.demand} onChange={(event) => set('demand', event.target.value as Demand)}>
            {Object.entries(DEMAND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label.charAt(0).toUpperCase() + label.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={input.perennial} onChange={(event) => set('perennial', event.target.checked)} />
        Vivace : reste en place plusieurs saisons, hors rotation
      </label>
      <div className="species-form__row">
        <label className="field">
          Entre les plants (cm)
          <input
            className="input"
            inputMode="numeric"
            value={spacing.plant}
            placeholder="30"
            onChange={(event) => setSpacing({ ...spacing, plant: event.target.value })}
          />
        </label>
        <label className="field">
          Entre les rangs (cm)
          <input
            className="input"
            inputMode="numeric"
            value={spacing.row}
            placeholder="40"
            onChange={(event) => setSpacing({ ...spacing, row: event.target.value })}
          />
        </label>
      </div>
      <label className="field">
        Source de l'espacement (facultatif)
        <input
          className="input"
          value={input.spacingSource}
          maxLength={200}
          onChange={(event) => set('spacingSource', event.target.value)}
        />
      </label>
      <fieldset className="species-form__icons">
        <legend>Pictogramme</legend>
        {icons.map((icon) => (
          <label key={icon} className="species-form__icon" title={ICON_LABELS.get(icon) ?? 'Feuille'}>
            <input
              type="radio"
              name="species-icon"
              value={icon}
              checked={input.icon === icon}
              aria-label={ICON_LABELS.get(icon) ?? 'Feuille'}
              onChange={() => set('icon', icon)}
            />
            <VegetableIcon icon={icon} size={36} />
          </label>
        ))}
      </fieldset>
    </FormDialog>
  );
}

/** Centimeters typed for a spacing: null when empty, undefined when it cannot be read. */
export function parseSpacing(text: string): number | null | undefined {
  const typed = text.trim();
  if (typed === '') return null;
  if (!/^\d+$/.test(typed)) return undefined;
  const value = Number(typed);
  return value >= 1 && value <= 500 ? value : undefined;
}
