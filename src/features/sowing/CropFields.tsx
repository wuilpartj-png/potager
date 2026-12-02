import { useId } from 'react';
import type { Catalog, CropChoice } from '../../data/index.ts';
import { byName } from '../../domain/catalogView.ts';
import { UNSPECIFIED_VARIETY } from '../../domain/sowing.ts';

interface Props {
  catalog: Catalog;
  value: CropChoice;
  onChange: (value: CropChoice) => void;
}

/** Species and variety of a new batch or crop. The variety is typed: a new name creates it. */
export function CropFields({ catalog, value, onChange }: Props) {
  const listId = useId();
  const species = [...catalog.species].sort(byName);
  const varieties = catalog.varieties
    .filter((v) => v.speciesId === value.speciesId && v.name !== UNSPECIFIED_VARIETY)
    .sort(byName);

  return (
    <div className="crop-fields">
      <label className="field">
        Espèce
        <select
          className="select"
          value={value.speciesId}
          onChange={(event) => onChange({ speciesId: event.target.value, varietyName: '' })}
        >
          {species.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Variété (facultatif)
        <input
          className="input"
          list={listId}
          value={value.varietyName}
          placeholder={varieties[0]?.name ?? 'Cœur de bœuf'}
          maxLength={60}
          onChange={(event) => onChange({ ...value, varietyName: event.target.value })}
        />
        <datalist id={listId}>
          {varieties.map((v) => (
            <option key={v.id} value={v.name} />
          ))}
        </datalist>
      </label>
    </div>
  );
}

/** First species of the catalogue in alphabetical order, to start a form. */
export function firstSpeciesId(catalog: Catalog): string {
  return [...catalog.species].sort(byName)[0]?.id ?? '';
}
