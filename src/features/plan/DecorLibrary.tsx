import { useState } from 'react';
import { searchDecor } from '../../domain/decor.ts';
import type { DecorKind } from '../../domain/model.ts';
import { DecorThumbnail } from './DecorLayer.tsx';

/** Type of the data dragged from the library onto the plan. */
export const DECOR_DRAG_TYPE = 'application/x-potager-decor';

/** What the library can place: an object of the decor, a garden, or a bed alone. */
export type PlaceKind = DecorKind | 'garden' | 'bed';

interface LibraryEntry {
  kind: PlaceKind;
  label: string;
  group: string;
}

const GARDEN_ENTRIES: Array<LibraryEntry & { keywords: string }> = [
  { kind: 'garden', label: 'Zone de potager', group: 'Potager', keywords: 'potager carré planches' },
  { kind: 'bed', label: 'Planche seule', group: 'Potager', keywords: 'planche' },
];

export function placeLabel(kind: PlaceKind): string {
  return GARDEN_ENTRIES.find((e) => e.kind === kind)?.label ?? searchDecor('').find((t) => t.kind === kind)?.label ?? 'objet';
}

interface Props {
  /** The object waiting to be placed with a click, if any. */
  placing: PlaceKind | null;
  onPlace: (kind: PlaceKind | null) => void;
}

/** Step 2 › library (mockup: Amenager, left column): drag an item onto the plan, or click it then the plan. */
export function DecorLibrary({ placing, onPlace }: Props) {
  const [query, setQuery] = useState('');
  const key = query.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const entries: LibraryEntry[] = [
    ...searchDecor(query),
    ...GARDEN_ENTRIES.filter((e) => !key || `${e.label} ${e.keywords}`.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().includes(key)),
  ];
  const groups = [...new Set(entries.map((e) => e.group))];

  return (
    <div className="decor-library">
      <input
        type="search"
        className="input"
        placeholder="Pommier, serre…"
        aria-label="Chercher un objet"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {groups.map((group) => (
        <div key={group} role="group" aria-labelledby={`decor-group-${group}`}>
          <p id={`decor-group-${group}`} className="decor-library__group">
            {group}
          </p>
          <div className="decor-library__grid">
          {entries
            .filter((e) => e.group === group)
            .map((entry) => (
              <button
                key={entry.kind}
                type="button"
                className="decor-library__item"
                aria-pressed={placing === entry.kind}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(DECOR_DRAG_TYPE, entry.kind);
                  event.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => onPlace(placing === entry.kind ? null : entry.kind)}
              >
                <span className="decor-library__thumb" aria-hidden="true">
                  {entry.kind === 'garden' || entry.kind === 'bed' ? (
                    <span className={`decor-swatch decor-swatch--${entry.kind}`} />
                  ) : (
                    <DecorThumbnail kind={entry.kind} size={38} />
                  )}
                </span>
                {entry.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {entries.length === 0 && <p className="hint">Aucun objet ne correspond.</p>}
    </div>
  );
}
