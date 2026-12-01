import { useEffect, useState } from 'react';
import { cornerName, distance, perimeter, polygonArea, type Point } from '../../plan-engine/geometry.ts';
import { formatMeters, parseDecimal } from '../../ui/format.ts';

interface Props {
  outline: Point[];
  northAngle: number;
  /** Index of the selected corner, if any. */
  selectedCorner: number | null;
  onDraw: () => void;
  onSideLength: (side: number, length: number) => void;
  onAddCorner: (after: number) => void;
  onRemoveCorner: (corner: number) => void;
  onNorth: (degrees: number) => void;
  onNext: () => void;
}

/** Step 1 › "Contour mesuré" (mockup: Terrain): measured sides, area, north. */
export function OutlinePanel({ outline, northAngle, selectedCorner, onDraw, onSideLength, onAddCorner, onRemoveCorner, onNorth, onNext }: Props) {
  const closed = outline.length >= 3;
  const [north, setNorth] = useState(String(northAngle));
  useEffect(() => setNorth(String(northAngle)), [northAngle]);

  function commitNorth() {
    const value = parseDecimal(north);
    if (value !== null && value !== northAngle) onNorth(((((value + 180) % 360) + 360) % 360) - 180);
    else setNorth(String(northAngle));
  }

  return (
    <>
      <section className="plan-panel__section" aria-labelledby="outline-title">
        <h2 id="outline-title">Contour mesuré</h2>
        {!closed ? (
          <>
            <p className="hint">Trace le contour : clique chaque coin du terrain sur la capture, dans l'ordre.</p>
            <button type="button" className="button button--primary" onClick={onDraw}>
              Tracer le contour
            </button>
          </>
        ) : (
          <>
            <p className="hint">Remplace chaque longueur par ta mesure : les coins suivants suivent.</p>
            <ul className="outline-sides">
              {outline.map((a, i) => (
                <SideField
                  key={i}
                  label={`${cornerName(i)} → ${cornerName((i + 1) % outline.length)}`}
                  length={distance(a, outline[(i + 1) % outline.length]!)}
                  onLength={(length) => onSideLength(i, length)}
                />
              ))}
            </ul>
            <p className="outline-sides__total">
              Surface ≈ <strong>{Math.round(polygonArea(outline)).toLocaleString('fr-FR')} m²</strong> · périmètre{' '}
              {formatMeters(perimeter(outline), 1)} m
            </p>
            {selectedCorner !== null && selectedCorner < outline.length && (
              <div className="outline-corner">
                <p>
                  <strong>Coin {cornerName(selectedCorner)}</strong>
                </p>
                <div className="button-row">
                  <button type="button" className="button" onClick={() => onAddCorner(selectedCorner)}>
                    Ajouter un coin après
                  </button>
                  <button type="button" className="button" disabled={outline.length <= 3} onClick={() => onRemoveCorner(selectedCorner)}>
                    Supprimer ce coin
                  </button>
                </div>
              </div>
            )}
            <button type="button" className="button" onClick={onDraw}>
              Redessiner le contour
            </button>
          </>
        )}
        <label className="field">
          Direction du nord
          <span className="field__with-unit">
            <input
              className="input"
              inputMode="decimal"
              value={north}
              onChange={(event) => setNorth(event.target.value)}
              onBlur={commitNorth}
              onKeyDown={(event) => event.key === 'Enter' && commitNorth()}
            />
            <span>°</span>
          </span>
        </label>
        <p className="hint">0° : le nord est en haut du plan. Tourne la flèche si ta capture n'est pas orientée au nord.</p>
      </section>

      <button type="button" className="button button--accent" onClick={onNext}>
        Étape suivante : potagers et décor
      </button>
    </>
  );
}

function SideField({ label, length, onLength }: { label: string; length: number; onLength: (length: number) => void }) {
  const [text, setText] = useState(formatMeters(length));
  useEffect(() => setText(formatMeters(length)), [length]);

  function commit() {
    const value = parseDecimal(text);
    if (value !== null && value > 0 && Math.abs(value - length) > 0.004) onLength(value);
    else setText(formatMeters(length));
  }

  return (
    <li>
      <label className="field-inline">
        {label}
        <span className="field__with-unit outline-sides__field">
          <input
            className="input"
            inputMode="decimal"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => event.key === 'Enter' && commit()}
          />
          <span>m</span>
        </span>
      </label>
    </li>
  );
}
