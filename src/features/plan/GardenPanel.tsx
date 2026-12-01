import { useEffect, useState } from 'react';
import { DEFAULT_LAYOUT, splitGarden } from '../../domain/beds.ts';
import type { BedLayout, Garden } from '../../domain/model.ts';
import { formatMeters } from '../../ui/format.ts';
import { NumberField } from './NumberField.tsx';

interface Props {
  garden: Garden;
  /** Beds of the garden now. */
  bedCount: number;
  onChange: (update: (garden: Garden) => Garden) => void;
  onCut: (layout: BedLayout) => void;
  onRemove: () => void;
}

/** Step 2 › the selected garden and its cut into beds (mockup: Amenager, right panel). */
export function GardenPanel({ garden, bedCount, onChange, onCut, onRemove }: Props) {
  const [name, setName] = useState(garden.name);
  const [layout, setLayout] = useState<BedLayout>(garden.layout ?? DEFAULT_LAYOUT);
  useEffect(() => setName(garden.name), [garden.id, garden.name]);
  useEffect(() => setLayout(garden.layout ?? DEFAULT_LAYOUT), [garden.id, garden.layout]);

  const result = splitGarden(garden, layout);
  const first = result.beds[0];
  const last = result.beds[result.beds.length - 1];

  function commitName() {
    const value = name.trim();
    if (!value) return setName(garden.name);
    if (value !== garden.name) onChange((g) => ({ ...g, name: value }));
  }

  return (
    <section className="plan-panel__section" aria-label="Zone de potager sélectionnée">
      <p className="plan-panel__kicker">Zone de potager sélectionnée</p>
      <div className="field">
        <label htmlFor="garden-name">Nom</label>
        <input
          id="garden-name"
          className="input"
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => event.key === 'Enter' && commitName()}
        />
      </div>
      <div className="plan-panel__pair">
        <NumberField label="Largeur" unit="m" min={0.5} value={garden.width} onCommit={(width) => onChange((g) => ({ ...g, width }))} />
        <NumberField label="Longueur" unit="m" min={0.5} value={garden.length} onCommit={(length) => onChange((g) => ({ ...g, length }))} />
      </div>
      <NumberField
        label="Rotation"
        unit="°"
        decimals={0}
        value={garden.rotation}
        onCommit={(rotation) => onChange((g) => ({ ...g, rotation: ((((rotation + 180) % 360) + 360) % 360) - 180 }))}
      />

      <div className="garden-cut">
        <h2>Découper en planches</h2>
        <div className="segmented garden-cut__direction" role="group" aria-label="Sens des planches">
          <button type="button" aria-pressed={layout.direction === 'vertical'} onClick={() => setLayout({ ...layout, direction: 'vertical' })}>
            Verticales
          </button>
          <button type="button" aria-pressed={layout.direction === 'horizontal'} onClick={() => setLayout({ ...layout, direction: 'horizontal' })}>
            Horizontales
          </button>
        </div>
        <div className="plan-panel__pair">
          <NumberField label="Nombre" unit="" decimals={0} min={1} value={layout.count} onCommit={(count) => setLayout({ ...layout, count: Math.round(count) })} />
          <NumberField label="Largeur planche" unit="m" min={0.2} value={layout.bedWidth} onCommit={(bedWidth) => setLayout({ ...layout, bedWidth })} />
          <NumberField label="Passe-pied" unit="m" min={0} value={layout.pathWidth} onCommit={(pathWidth) => setLayout({ ...layout, pathWidth })} />
          <NumberField label="Bordure" unit="m" min={0} value={layout.border} onCommit={(border) => setLayout({ ...layout, border })} />
        </div>
        {result.fits && first && last ? (
          <p className="garden-cut__result" role="status">
            Résultat : <strong>
              {result.beds.length} {result.beds.length > 1 ? 'planches' : 'planche'} de {formatMeters(first.width)} ×{' '}
              {formatMeters(first.length)} m
            </strong>
            , codes {first.code}
            {result.beds.length > 1 ? ` à ${last.code}` : ''}.
          </p>
        ) : (
          <p className="garden-cut__result garden-cut__result--warn" role="status">
            Ça ne rentre pas : ces planches demandent {formatMeters(result.needed)} m, le potager en offre{' '}
            {formatMeters(Math.max(result.available, 0))}. Réduis le nombre, la largeur ou le passe-pied.
          </p>
        )}
        <button type="button" className="button" disabled={!result.fits} onClick={() => onCut(layout)}>
          {bedCount ? 'Redécouper' : 'Découper'}
        </button>
        {bedCount > 0 && <p className="hint">Les planches actuelles sont archivées avec leur historique, puis remplacées.</p>}
      </div>

      <button type="button" className="link-button link-button--danger" onClick={onRemove}>
        Supprimer ce potager
      </button>
    </section>
  );
}
