import { useEffect, useState } from 'react';
import { decorLabel, lineLength } from '../../domain/decor.ts';
import { formatMeters } from '../../ui/format.ts';
import type { DecorItem } from '../../domain/model.ts';
import { NumberField } from './NumberField.tsx';

interface Props {
  item: DecorItem;
  onChange: (update: (item: DecorItem) => DecorItem) => void;
  onRemove: () => void;
}

/** Step 2 › settings of the selected object (mockup: Amenager, right panel). */
export function DecorPanel({ item, onChange, onRemove }: Props) {
  const { shape } = item;
  const isText = item.kind === 'text';
  const isDimension = item.kind === 'dimension';
  const isFence = shape.kind === 'polyline';
  const [name, setName] = useState(item.name);
  useEffect(() => setName(item.name), [item.id, item.name]);

  function commitName() {
    const value = name.trim();
    if (isText && !value) return setName(item.name); // a text cannot be empty
    if (value !== item.name) onChange((i) => ({ ...i, name: value }));
  }

  return (
    <section className="plan-panel__section" aria-labelledby="decor-title">
      <p className="plan-panel__kicker">Objet sélectionné</p>
      <h2 id="decor-title">{decorLabel(item)}</h2>

      <div className="field">
        <label htmlFor="decor-name">{isText ? 'Texte' : isDimension ? 'Texte affiché (vide : la longueur)' : 'Nom'}</label>
        <input
          id="decor-name"
          className="input"
          value={name}
          maxLength={80}
          placeholder={isText || isDimension ? undefined : 'Reinette, abri à outils…'}
          onChange={(event) => setName(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => event.key === 'Enter' && commitName()}
        />
      </div>

      {shape.kind === 'circle' && (
        <NumberField
          label="Diamètre"
          unit="m"
          min={0.2}
          value={shape.radius * 2}
          onCommit={(diameter) => onChange((i) => ({ ...i, shape: { kind: 'circle', radius: diameter / 2 } }))}
        />
      )}
      {shape.kind === 'rect' && !isText && (
        <div className="plan-panel__pair">
          <NumberField
            label="Largeur"
            unit="m"
            min={0.1}
            value={shape.width}
            onCommit={(width) => onChange((i) => ({ ...i, shape: { ...shape, width } }))}
          />
          <NumberField
            label="Longueur"
            unit="m"
            min={0.1}
            value={shape.height}
            onCommit={(height) => onChange((i) => ({ ...i, shape: { ...shape, height } }))}
          />
        </div>
      )}
      {shape.kind === 'rect' && isText && (
        <NumberField
          label="Taille des lettres"
          unit="m"
          min={0.1}
          value={shape.height}
          onCommit={(height) => onChange((i) => ({ ...i, shape: { ...shape, height, width: (i.name.length || 1) * height * 0.55 } }))}
        />
      )}
      {shape.kind === 'segment' && (
        <NumberField
          label="Écart de la cote"
          unit="m"
          value={shape.offset}
          onCommit={(offset) => onChange((i) => ({ ...i, shape: { ...shape, offset } }))}
        />
      )}
      {shape.kind === 'polyline' && (
        <p>
          Longueur : <strong>{formatMeters(lineLength(shape.points))} m</strong>, en {shape.points.length - 1}{' '}
          {shape.points.length > 2 ? 'segments' : 'segment'}.
        </p>
      )}
      {!isDimension && shape.kind !== 'circle' && (
        <NumberField
          label="Rotation"
          unit="°"
          decimals={0}
          value={item.rotation}
          onCommit={(rotation) => onChange((i) => ({ ...i, rotation: ((((rotation + 180) % 360) + 360) % 360) - 180 }))}
        />
      )}

      <p className="hint">
        {isFence
          ? 'Glisse un point rond pour le déplacer, la clôture pour la déplacer toute. Suppr l’enlève.'
          : "Glisse l'objet sur le plan pour le déplacer. Suppr l'enlève."}
      </p>
      <button type="button" className="link-button link-button--danger" onClick={onRemove}>
        Supprimer {isDimension ? 'cette cote' : isText ? 'ce texte' : isFence ? 'cette clôture' : 'cet objet'}
      </button>
    </section>
  );
}
