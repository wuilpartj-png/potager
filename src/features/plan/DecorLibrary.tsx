import { useState } from 'react';
import { searchDecor, type DecorType } from '../../domain/decor.ts';
import type { DecorKind } from '../../domain/model.ts';

/** Type of the data dragged from the library onto the plan. */
export const DECOR_DRAG_TYPE = 'application/x-potager-decor';

interface Props {
  /** The object waiting to be placed with a click, if any. */
  placing: DecorKind | null;
  onPlace: (kind: DecorKind | null) => void;
}

/** Step 2 › library of objects (mockup: Amenager, left column): drag one onto the plan, or click it then the plan. */
export function DecorLibrary({ placing, onPlace }: Props) {
  const [query, setQuery] = useState('');
  const types = searchDecor(query);
  const groups = [...new Set(types.map((t) => t.group))];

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
          {types
            .filter((t) => t.group === group)
            .map((type) => (
              <LibraryItem key={type.kind} type={type} pressed={placing === type.kind} onPlace={onPlace} />
            ))}
        </div>
      ))}
      {types.length === 0 && <p className="hint">Aucun objet ne correspond.</p>}
    </div>
  );
}

function LibraryItem({ type, pressed, onPlace }: { type: DecorType; pressed: boolean; onPlace: (kind: DecorKind | null) => void }) {
  return (
    <button
      type="button"
      className="decor-library__item"
      aria-pressed={pressed}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(DECOR_DRAG_TYPE, type.kind);
        event.dataTransfer.effectAllowed = 'copy';
      }}
      onClick={() => onPlace(pressed ? null : type.kind)}
    >
      <span className={`decor-swatch decor-swatch--${type.kind}`} aria-hidden="true" />
      {type.label}
    </button>
  );
}
