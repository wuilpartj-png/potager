import { useEffect, useState } from 'react';
import type { Bed } from '../../domain/model.ts';
import { NumberField } from './NumberField.tsx';

interface Props {
  bed: Bed;
  /** Name of its garden, or null for a bed alone. */
  gardenName: string | null;
  /** Codes used by the other beds: a code stays unique. */
  otherCodes: string[];
  onChange: (update: (bed: Bed) => Bed) => void;
  onArchive: () => void;
}

/** Step 2 › the selected bed: code and size; taking it off archives it (R5). */
export function BedPanel({ bed, gardenName, otherCodes, onChange, onArchive }: Props) {
  const [code, setCode] = useState(bed.code);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setCode(bed.code);
    setError(null);
  }, [bed.id, bed.code]);

  function commitCode() {
    const value = code.trim().toUpperCase();
    if (!value) return setCode(bed.code);
    if (value === bed.code) return setCode(value);
    if (otherCodes.includes(value)) return setError(`Le code ${value} est déjà pris.`);
    setError(null);
    onChange((b) => ({ ...b, code: value }));
  }

  return (
    <section className="plan-panel__section" aria-labelledby="bed-title">
      <p className="plan-panel__kicker">{gardenName ? `Planche de ${gardenName}` : 'Planche seule'}</p>
      <h2 id="bed-title">Planche {bed.code}</h2>
      <label className="field">
        Code
        <input
          className="input"
          value={code}
          maxLength={8}
          aria-invalid={error !== null}
          aria-describedby={error ? 'bed-code-error' : undefined}
          onChange={(event) => setCode(event.target.value)}
          onBlur={commitCode}
          onKeyDown={(event) => event.key === 'Enter' && commitCode()}
        />
      </label>
      {error && (
        <p id="bed-code-error" className="field__error">
          {error}
        </p>
      )}
      <div className="plan-panel__pair">
        <NumberField label="Largeur" unit="m" min={0.2} value={bed.width} onCommit={(width) => onChange((b) => ({ ...b, width }))} />
        <NumberField label="Longueur" unit="m" min={0.2} value={bed.length} onCommit={(length) => onChange((b) => ({ ...b, length }))} />
      </div>
      <NumberField
        label="Rotation"
        unit="°"
        decimals={0}
        value={bed.rotation}
        onCommit={(rotation) => onChange((b) => ({ ...b, rotation: ((((rotation + 180) % 360) + 360) % 360) - 180 }))}
      />
      <p className="hint">Une planche ne bouge pas une fois cultivée : la retirer l'archive avec son historique (règle R5).</p>
      <button type="button" className="link-button link-button--danger" onClick={onArchive}>
        Retirer cette planche
      </button>
    </section>
  );
}
