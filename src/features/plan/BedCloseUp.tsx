import { useEffect, useId, useRef, useState } from 'react';
import { VegetableGlyph, VegetableIcon } from '../../assets/vegetables.tsx';
import type { Catalog } from '../../data/index.ts';
import { freeSlots, slotLines, slotPositions } from '../../domain/bedSlots.ts';
import { byName, searchKey } from '../../domain/catalogView.ts';
import { clashesAmong } from '../../domain/companions.ts';
import type { Bed, Id, Planting } from '../../domain/model.ts';
import { plural } from '../../ui/format.ts';
import { SPECIES_DRAG_TYPE } from './BedSlotsPanel.tsx';
import { iconOf } from './SlotsLayer.tsx';

interface Props {
  /** The chosen bed, with the places it shows (withShownGrid). */
  bed: Bed;
  catalog: Catalog;
  used: Map<number, Planting>;
  /** Crops in place on a share of the bed, without places: « Tomate (1/2 planche) ». */
  wholeBed: string[];
  busy: boolean;
  /** Icon of the vegetable dragged from the library, for the preview on the place. */
  draggedIcon: string | null;
  onPlant: (speciesId: Id, slot: number) => void;
  /** Vegetable chosen (in the library or by a click on a planted one): its neighbours show on the right. */
  selectedSpeciesId: Id | null;
  onSelectSpecies: (speciesId: Id) => void;
  onClose: () => void;
}

/** Height of the drawing of the bed: lower on a small screen, never squeezed by the alerts. */
const HEIGHT = 'clamp(120px, 24vh, 190px)';

/**
 * The chosen bed, large, under the plan: its planting holes in rows, the vegetables in them. A press
 * on an empty hole opens the list of vegetables to plant there; a vegetable of the library dropped
 * on a hole snaps to its center.
 */
export function BedCloseUp({ bed, catalog, used, wholeBed, busy, draggedIcon, onPlant, selectedSpeciesId, onSelectSpecies, onClose }: Props) {
  const [picking, setPicking] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => setPicking(null), [bed.id]);

  const grid = bed.grid;
  // Length across the screen, turned (never mirrored) like on the plan: the end of the bed that is on
  // the left of the plan is on the left here too. A point (x, y) of the bed is drawn at (sy·y, sx·x).
  const sy = Math.sin((bed.rotation * Math.PI) / 180) > 1e-6 ? -1 : 1;
  const sx = -sy;
  const frame = 0.06;
  const w = bed.length + 2 * frame;
  const h = bed.width + 2 * frame;
  const spacing = grid ? Math.min(grid.rowSpacing, grid.plantSpacing) / 100 : 0;
  const hole = spacing * 0.28;
  const plant = spacing * 0.44;
  const free = grid ? freeSlots(grid, used).length : 0;
  const speciesOf = (planting: Planting) => {
    const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
    return catalog.species.find((s) => s.id === variety?.speciesId) ?? null;
  };
  // Neighbours that do not get on: both are ringed in red, and the reason is written under the bed.
  const clashes = clashesAmong([...used.values()].map((p) => speciesOf(p)?.icon ?? ''));
  const clashing = new Set(clashes.flatMap((c) => [c.a, c.b]));
  const nameOf = (icon: string) => catalog.species.find((s) => s.icon === icon)?.name ?? icon;

  return (
    <section className="bed-closeup card" aria-labelledby="bed-closeup-title">
      <header className="bed-closeup__head">
        <div>
          <h2 id="bed-closeup-title">Planche {bed.code}</h2>
          {grid && (
            <p className="caption">
              {plural(grid.rows, 'rang', 'rangs')} de {plural(grid.perRow, 'plant', 'plants')} · {grid.plantSpacing} cm entre les plants ·{' '}
              {free === 0 ? 'aucun emplacement libre' : plural(free, 'emplacement libre', 'emplacements libres')}
            </p>
          )}
          {/* Leaves its room to the alert, when there is one. */}
          {grid && clashes.length === 0 && <p className="caption">Clique sur un trou pour y planter un légume, ou sur un légume pour voir ses bons voisins.</p>}
        </div>
        <button type="button" className="button" onClick={onClose}>
          Fermer
        </button>
      </header>
      {wholeBed.length > 0 && <p className="bed-closeup__note">Aussi en place, sans emplacement précis : {wholeBed.join(', ')}.</p>}
      {!grid ? (
        <p className="hint">Cette planche est trop grande pour être découpée en emplacements.</p>
      ) : (
        <>
          <svg
            className="bed-closeup__svg"
            viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}
            style={{ width: `min(100%, calc(${HEIGHT} * ${w / h}))`, aspectRatio: `${w} / ${h}` }}
            role="group"
            aria-label={`Emplacements de la planche ${bed.code}`}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHover(null);
            }}
          >
            <rect className="bed-closeup__frame" x={-w / 2} y={-h / 2} width={w} height={h} rx={frame} />
            <rect className="bed-closeup__soil" x={-bed.length / 2} y={-bed.width / 2} width={bed.length} height={bed.width} rx={frame / 2} />
            {slotLines(grid).map(([x1, y1, x2, y2], i) => (
              <line key={i} className="bed-closeup__line" x1={sy * y1} y1={sx * x1} x2={sy * y2} y2={sx * x2} />
            ))}
            {slotPositions(grid).map((raw, index) => {
              const s = { x: sx * raw.x, y: sy * raw.y };
              const planting = used.get(index);
              if (planting) {
                const sp = speciesOf(planting);
                const bad = Boolean(sp && clashing.has(sp.icon));
                const chosen = Boolean(sp && sp.id === selectedSpeciesId);
                const label = `Emplacement ${index + 1} : ${sp?.name ?? 'occupé'}${bad ? ', mauvais voisinage' : ''}`;
                return (
                  <g
                    key={index}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    aria-pressed={chosen}
                    className="bed-closeup__plant"
                    onClick={() => sp && onSelectSpecies(sp.id)}
                    onKeyDown={(event) => {
                      if ((event.key === 'Enter' || event.key === ' ') && sp) {
                        event.preventDefault();
                        onSelectSpecies(sp.id);
                      }
                    }}
                  >
                    <VegetableGlyph icon={iconOf(catalog, planting)} cx={s.y} cy={s.x} r={plant} />
                    {chosen && <circle className="bed-closeup__chosen" cx={s.y} cy={s.x} r={plant * 1.12} />}
                    {bad && <circle className="bed-closeup__clash" cx={s.y} cy={s.x} r={plant * 1.25} />}
                  </g>
                );
              }
              const lit = picking === index || hover === index;
              return (
                <g
                  key={index}
                  role="button"
                  tabIndex={0}
                  aria-label={`Emplacement ${index + 1} : vide, planter ici`}
                  className={lit ? 'bed-closeup__hole bed-closeup__hole--lit' : 'bed-closeup__hole'}
                  onClick={() => setPicking(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setPicking(index);
                    }
                  }}
                  onDragOver={(event) => {
                    if (!event.dataTransfer.types.includes(SPECIES_DRAG_TYPE)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'copy';
                    setHover(index);
                  }}
                  onDrop={(event) => {
                    const speciesId = event.dataTransfer.getData(SPECIES_DRAG_TYPE);
                    if (!speciesId) return;
                    event.preventDefault();
                    setHover(null);
                    onPlant(speciesId, index);
                  }}
                >
                  {/* The whole cell catches the pointer: the vegetable snaps to the hole from anywhere in it. */}
                  <rect
                    className="bed-closeup__cell"
                    x={s.y - grid.plantSpacing / 200}
                    y={s.x - grid.rowSpacing / 200}
                    width={grid.plantSpacing / 100}
                    height={grid.rowSpacing / 100}
                  />
                  <circle className="bed-closeup__ring" cx={s.y} cy={s.x} r={plant} />
                  <circle className="bed-closeup__dot" cx={s.y} cy={s.x} r={hole} />
                  {hover === index && draggedIcon ? (
                    <g className="bed-slots__ghost">
                      <VegetableGlyph icon={draggedIcon} cx={s.y} cy={s.x} r={plant} />
                    </g>
                  ) : (
                    <path className="bed-closeup__plus" d={`M${s.y - hole * 0.5} ${s.x}h${hole}M${s.y} ${s.x - hole * 0.5}v${hole}`} />
                  )}
                </g>
              );
            })}
          </svg>
          {clashes.length > 0 && (
            <div className="bed-closeup__clashes" role="status">
              <ul>
                {clashes.map((c) => (
                  <li key={`${c.a}-${c.b}`}>
                    <strong>
                      Mauvais voisinage, {nameOf(c.a).toLowerCase()} et {nameOf(c.b).toLowerCase()}
                    </strong>{' '}
                    : {c.reason} Éloigne-les si tu peux.
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <PickDialog
        slot={picking}
        catalog={catalog}
        busy={busy}
        onPick={(speciesId) => {
          if (picking !== null) onPlant(speciesId, picking);
          setPicking(null);
        }}
        onCancel={() => setPicking(null)}
      />
    </section>
  );
}

interface PickProps {
  slot: number | null;
  catalog: Catalog;
  busy: boolean;
  onPick: (speciesId: Id) => void;
  onCancel: () => void;
}

/** "Planter sur l'emplacement 5": the vegetables, with a search, in a modal window. */
function PickDialog({ slot, catalog, busy, onPick, onCancel }: PickProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [filter, setFilter] = useState('');
  const open = slot !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setFilter('');
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const key = searchKey(filter);
  const list = [...catalog.species].sort(byName).filter((s) => !key || searchKey(s.name).includes(key));

  return (
    <dialog
      ref={ref}
      className="dialog pick-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId}>Planter sur l'emplacement {slot === null ? '' : slot + 1}</h2>
      <div className="dialog__body">
        <label className="field">
          Chercher un légume
          <input className="input" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} autoFocus />
        </label>
        <ul className="veg-library pick-dialog__list" aria-label="Légume à planter">
          {list.map((s) => (
            <li key={s.id}>
              <button type="button" className="veg-library__item" title={s.name} disabled={busy} onClick={() => onPick(s.id)}>
                <VegetableIcon icon={s.icon} size={44} />
                <span className="veg-library__name">{s.name}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="hint">Aucun légume ne porte ce nom.</li>}
        </ul>
      </div>
      <div className="button-row dialog__actions">
        <button type="button" className="button" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </dialog>
  );
}
