import { useEffect, useRef, useState } from 'react';
import type { PlanBackground, Terrain } from '../../domain/model.ts';
import { Banner } from '../../ui/Banner.tsx';
import { formatMeters } from '../../ui/format.ts';

interface Props {
  terrain: Terrain | null;
  busy: boolean;
  moveBackground: boolean;
  onMoveBackground: (on: boolean) => void;
  onImport: (file: File) => void;
  /** Shows a change while a slider moves, without saving it. */
  onPreview: (background: PlanBackground | null) => void;
  onChange: (update: (background: PlanBackground) => PlanBackground) => void;
  onTraceReference: () => void;
  onEditReferenceLength: () => void;
  onAlignReference: (vertical: boolean) => void;
}

/** Step 1 › "Fond de plan" and "Échelle" (mockup: Terrain). */
export function TerrainPanel(props: Props) {
  const { terrain, busy, moveBackground, onMoveBackground, onImport, onPreview, onChange } = props;
  const background = terrain?.background ?? null;
  const fileInput = useRef<HTMLInputElement>(null);
  const [opacity, setOpacity] = useState(background?.opacity ?? 0.5);
  const [rotation, setRotation] = useState(String(Math.round(background?.rotation ?? 0)));

  useEffect(() => setOpacity(background?.opacity ?? 0.5), [background?.opacity]);
  useEffect(() => setRotation(String(Math.round((background?.rotation ?? 0) * 10) / 10)), [background?.rotation]);

  function commitOpacity() {
    onPreview(null);
    if (background && opacity !== background.opacity) onChange((b) => ({ ...b, opacity }));
  }

  function commitRotation() {
    const value = Number(rotation.replace(',', '.'));
    if (background && Number.isFinite(value) && value !== background.rotation) {
      onChange((b) => ({ ...b, rotation: ((((value + 180) % 360) + 360) % 360) - 180 }));
    }
  }

  return (
    <>
      <section className="plan-panel__section" aria-labelledby="background-title">
        <h2 id="background-title">Fond de plan</h2>
        {!background ? (
          <p className="hint">Importe une capture de ton terrain : une vue satellite, une photo du plan ou un PDF.</p>
        ) : (
          <>
            <p className="plan-panel__file">{background.file}</p>
            <label className="field">
              Visibilité du fond : {Math.round(opacity * 100)} %
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setOpacity(value);
                  onPreview({ ...background, opacity: value });
                }}
                onPointerUp={commitOpacity}
                onKeyUp={commitOpacity}
                onBlur={commitOpacity}
              />
            </label>
            <label className="field">
              Rotation du fond
              <span className="field__with-unit">
                <input
                  className="input"
                  inputMode="decimal"
                  value={rotation}
                  onChange={(event) => setRotation(event.target.value)}
                  onBlur={commitRotation}
                  onKeyDown={(event) => event.key === 'Enter' && commitRotation()}
                />
                <span>°</span>
              </span>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={background.visible} onChange={(e) => onChange((b) => ({ ...b, visible: e.target.checked }))} />
              Afficher le fond
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={moveBackground} onChange={(e) => onMoveBackground(e.target.checked)} />
              Déplacer le fond à la souris
            </label>
          </>
        )}
        <button
          type="button"
          className={background ? 'button' : 'button button--primary'}
          disabled={busy}
          onClick={() => fileInput.current?.click()}
        >
          {busy ? 'Lecture de la capture…' : background ? 'Remplacer la capture' : 'Importer une capture'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,.pdf,application/pdf"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onImport(file);
          }}
        />
      </section>

      <section className="plan-panel__section" aria-labelledby="scale-title">
        <h2 id="scale-title">Échelle</h2>
        {!background ? (
          <p className="hint">Importe d'abord une capture.</p>
        ) : !background.reference ? (
          <>
            <Banner tone="warn">Pas encore à l'échelle. Trace une ligne sur une longueur que tu connais.</Banner>
            <button type="button" className="button button--primary" onClick={props.onTraceReference}>
              Tracer la référence
            </button>
          </>
        ) : (
          <>
            <Banner tone="ok">
              <strong>Plan à l'échelle.</strong> Calé sur une longueur de {formatMeters(background.reference.length)} m.
            </Banner>
            <div className="button-row">
              <button type="button" className="button" onClick={props.onEditReferenceLength}>
                Changer la longueur
              </button>
              <button type="button" className="button" onClick={props.onTraceReference}>
                Retracer la référence
              </button>
            </div>
            <div className="button-row">
              <button type="button" className="button" onClick={() => props.onAlignReference(false)}>
                Référence horizontale
              </button>
              <button type="button" className="button" onClick={() => props.onAlignReference(true)}>
                Référence verticale
              </button>
            </div>
            <p className="hint">Ces deux boutons tournent le fond pour aligner la référence, par exemple le long d'une façade.</p>
          </>
        )}
      </section>
    </>
  );
}
