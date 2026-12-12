import { useEffect, useState } from 'react';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { updateBed, type Catalog } from '../../data/index.ts';
import { MAX_SLOTS, freeSlots, gridOverflows, proposeGrid, slotCount, spreadGrid } from '../../domain/bedSlots.ts';
import { byName, searchKey } from '../../domain/catalogView.ts';
import type { Bed, BedGrid, Id, Planting } from '../../domain/model.ts';
import { plural } from '../../ui/format.ts';
import { parseCount } from '../sowing/BatchDialogs.tsx';

/** Data type of a species dragged from the library onto the plan. */
export const SPECIES_DRAG_TYPE = 'application/x-potager-species';

interface Props {
  bed: Bed;
  catalog: Catalog;
  /** Crops in place on the bed, by place. */
  used: Map<number, Planting>;
  /** Species chosen in the library. */
  speciesId: Id | null;
  onSpecies: (speciesId: Id) => void;
  busy: boolean;
  /** "Placer": plants of the species on the first free places. */
  onPlace: (speciesId: Id, slots: number[]) => void;
}

interface GridText {
  rows: string;
  perRow: string;
  rowSpacing: string;
  plantSpacing: string;
}

const toText = (grid: BedGrid): GridText => ({
  rows: String(grid.rows),
  perRow: String(grid.perRow),
  rowSpacing: String(grid.rowSpacing),
  plantSpacing: String(grid.plantSpacing),
});

/**
 * Lot P2, a bed chosen in Cultiver: its places (rows, plants per row, spacing), the vegetable library
 * to drag onto the places, and "x plants de …" to fill the free places.
 */
export function BedSlotsPanel({ bed, catalog, used, speciesId, onSpecies, busy, onPlace }: Props) {
  const species = catalog.species.find((s) => s.id === speciesId) ?? null;
  const proposal = proposeGrid(bed, species);
  const [text, setText] = useState<GridText>(() => toText(bed.grid ?? proposal));
  const [filter, setFilter] = useState('');
  const [count, setCount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const free = bed.grid ? freeSlots(bed.grid, used) : [];

  useEffect(() => {
    setText(toText(bed.grid ?? proposeGrid(bed, species)));
    setError(null);
  }, [bed.id, bed.grid]);
  useEffect(() => setCount(free.length ? String(free.length) : ''), [bed.id, speciesId, free.length]);

  const typed = {
    rows: parseCount(text.rows),
    perRow: parseCount(text.perRow),
    rowSpacing: parseCount(text.rowSpacing),
    plantSpacing: parseCount(text.plantSpacing),
  };
  const grid: BedGrid | null =
    typed.rows && typed.perRow && typed.rowSpacing && typed.plantSpacing
      ? { rows: typed.rows, perRow: typed.perRow, rowSpacing: typed.rowSpacing, plantSpacing: typed.plantSpacing }
      : null;
  const changed = grid !== null && JSON.stringify(grid) !== JSON.stringify(bed.grid);
  const lost = grid ? [...used.keys()].filter((slot) => slot >= slotCount(grid)).length : 0;

  /** Rows or plants per row typed: the spacing follows, spread over the bed. */
  function setCounts(patch: Partial<GridText>) {
    const next = { ...text, ...patch };
    const rows = parseCount(next.rows);
    const perRow = parseCount(next.perRow);
    if (rows && perRow) {
      const spread = spreadGrid(bed, rows, perRow);
      next.rowSpacing = String(spread.rowSpacing);
      next.plantSpacing = String(spread.plantSpacing);
    }
    setText(next);
  }

  async function saveGrid() {
    if (!grid) return setError('Tape des nombres entiers : rangs, plants par rang et écarts en centimètres.');
    if (slotCount(grid) > MAX_SLOTS) return setError(`Au plus ${MAX_SLOTS} emplacements par planche.`);
    setError(null);
    await updateBed(bed.id, (b) => ({ ...b, grid }));
  }

  function place() {
    if (!species) return setError('Choisis un légume dans la liste.');
    const n = parseCount(count);
    if (!n) return setError('Tape un nombre de plants, par exemple 10.');
    if (free.length === 0) return setError('Plus aucun emplacement libre sur cette planche.');
    setError(n > free.length ? `Il ne reste que ${plural(free.length, 'emplacement libre', 'emplacements libres')} : ils sont tous remplis.` : null);
    onPlace(species.id, free.slice(0, n));
  }

  const key = searchKey(filter);
  const list = [...catalog.species].sort(byName).filter((s) => !key || searchKey(s.name).includes(key));
  const name = species?.name.toLowerCase() ?? '';

  return (
    <>
      <h3 className="crop-panel__title">Légumes</h3>
      <p className="hint">Glisse un légume sur un rond de la planche, ou choisis-le puis indique le nombre de plants.</p>
      <label className="field">
        Chercher un légume
        <input className="input" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </label>
      <ul className="veg-library" aria-label="Bibliothèque des légumes">
        {list.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="veg-library__item"
              draggable
              aria-pressed={s.id === speciesId}
              onDragStart={(event) => {
                event.dataTransfer.setData(SPECIES_DRAG_TYPE, s.id);
                event.dataTransfer.setData('text/plain', s.name);
                event.dataTransfer.effectAllowed = 'copy';
                onSpecies(s.id);
              }}
              onClick={() => {
                onSpecies(s.id);
                setError(null);
              }}
            >
              <VegetableIcon icon={s.icon} size={40} />
              {s.name}
            </button>
          </li>
        ))}
      </ul>
      {bed.grid && (
        <div className="form-row">
          <label className="field">
            Nombre de plants
            <input className="input" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
          </label>
          <button type="button" className="button button--primary" disabled={busy || !species} onClick={place}>
            {species && parseCount(count) ? `Placer ${plural(parseCount(count) as number, 'plant', 'plants')} de ${name}` : `Placer des plants${species ? ` de ${name}` : ''}`}
          </button>
        </div>
      )}
      <h3 className="crop-panel__title">Emplacements</h3>
      {bed.grid ? (
        <p className="caption">
          {plural(bed.grid.rows, 'rang', 'rangs')} de {plural(bed.grid.perRow, 'plant', 'plants')} · {free.length === 0 ? 'aucun emplacement libre' : plural(free.length, 'emplacement libre', 'emplacements libres')}
        </p>
      ) : (
        <p className="hint">Découpe la planche en emplacements pour y poser des légumes.</p>
      )}
      {species && (
        <p className="caption">
          Pour {name} : {plural(proposal.rows, 'rang', 'rangs')} de {plural(proposal.perRow, 'plant', 'plants')} ({proposal.plantSpacing} cm entre
          les plants, {proposal.rowSpacing} cm entre les rangs).{' '}
          <button type="button" className="button" onClick={() => setText(toText(proposal))}>
            Reprendre cette proposition
          </button>
        </p>
      )}
      <div className="slot-form">
        <label className="field">
          Rangs
          <input className="input" inputMode="numeric" value={text.rows} onChange={(e) => setCounts({ rows: e.target.value })} />
        </label>
        <label className="field">
          Plants par rang
          <input className="input" inputMode="numeric" value={text.perRow} onChange={(e) => setCounts({ perRow: e.target.value })} />
        </label>
        <label className="field">
          Entre les rangs (cm)
          <input className="input" inputMode="numeric" value={text.rowSpacing} onChange={(e) => setText({ ...text, rowSpacing: e.target.value })} />
        </label>
        <label className="field">
          Entre les plants (cm)
          <input className="input" inputMode="numeric" value={text.plantSpacing} onChange={(e) => setText({ ...text, plantSpacing: e.target.value })} />
        </label>
      </div>
      {grid && gridOverflows(bed, grid) && <p className="field__warn">Avec ces écarts, les emplacements dépassent de la planche.</p>}
      {lost > 0 && (
        <p className="field__warn">
          {changed
            ? `${plural(lost, 'plant posé sort', 'plants posés sortent')} de la grille : ils ne se verront plus sur le plan.`
            : `${plural(lost, 'plant posé est', 'plants posés sont')} hors de la grille, donc invisible${lost > 1 ? 's' : ''} sur le plan. Ajoute des rangs ou des plants par rang pour ${lost > 1 ? 'les' : 'le'} retrouver.`}
        </p>
      )}
      {(changed || !bed.grid) && (
        <button type="button" className="button button--strong-border" onClick={() => void saveGrid()}>
          {bed.grid ? 'Enregistrer les emplacements' : 'Découper en emplacements'}
        </button>
      )}

      <div aria-live="polite">
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
