import { useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { planHistory, usePlan, usePlanHistory, type Plan } from '../../data/index.ts';
import { boundsOf, rectangleCorners, type Box, type Point } from '../../plan-engine/geometry.ts';
import { PlanCanvas, type PlanCanvasHandle } from '../../plan-engine/PlanCanvas.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { PlanDrawing } from './PlanDrawing.tsx';
import './plan.css';

type Mode = 'amenager' | 'cultiver';
type Step = 'terrain' | 'decor';

/** "Mon jardin" (mockup: Terrain, Amenager). Mode and step are in the address: #/plan?etape=decor. */
export function PlanPage() {
  usePageTitle('Plan');
  const plan = usePlan();
  const history = usePlanHistory();
  const [params, setParams] = useSearchParams();
  const canvas = useRef<PlanCanvasHandle>(null);

  const mode: Mode = params.get('mode') === 'cultiver' ? 'cultiver' : 'amenager';
  const step: Step = params.get('etape') === 'decor' ? 'decor' : 'terrain';
  const box = useMemo(() => (plan ? planBounds(plan) : null), [plan]);

  function go(next: { mode?: Mode; step?: Step }) {
    const m = next.mode ?? mode;
    const s = next.step ?? step;
    const search: Record<string, string> = {};
    if (m === 'cultiver') search.mode = m;
    if (s === 'decor') search.etape = s;
    setParams(search, { replace: true });
  }

  return (
    <div className="plan-page">
      <div className="plan-page__head">
        <h1 tabIndex={-1}>Mon jardin</h1>
        <div className="segmented" role="group" aria-label="Mode du plan">
          <button type="button" aria-pressed={mode === 'amenager'} onClick={() => go({ mode: 'amenager' })}>
            Aménager
          </button>
          <button type="button" aria-pressed={mode === 'cultiver'} onClick={() => go({ mode: 'cultiver' })}>
            Cultiver
          </button>
        </div>
        {mode === 'amenager' && (
          <ol className="plan-steps" aria-label="Étapes de l'aménagement">
            <li>
              <button type="button" aria-current={step === 'terrain' ? 'step' : undefined} onClick={() => go({ step: 'terrain' })}>
                <span className="plan-steps__number">1</span> Terrain
              </button>
            </li>
            <li>
              <button type="button" aria-current={step === 'decor' ? 'step' : undefined} onClick={() => go({ step: 'decor' })}>
                <span className="plan-steps__number">2</span> Potagers, arbres et décor
              </button>
            </li>
          </ol>
        )}
      </div>

      {mode === 'cultiver' ? (
        <p className="plan-page__later">Placer les cultures sur les planches arrive au lot 4. En attendant, dessine ton terrain dans « Aménager ».</p>
      ) : !plan ? (
        <p className="hint">Chargement du plan…</p>
      ) : (
        <div className="plan-layout">
          <div className="plan-tools" role="toolbar" aria-label="Outils du plan" aria-orientation="vertical">
            <button type="button" className="plan-tool" aria-pressed="true">
              Sélection
            </button>
            <hr />
            <button type="button" className="plan-tool" disabled={!history.canUndo} onClick={() => void planHistory.undo()}>
              Annuler
            </button>
            <button type="button" className="plan-tool" disabled={!history.canRedo} onClick={() => void planHistory.redo()}>
              Rétablir
            </button>
            <button type="button" className="plan-tool" onClick={() => canvas.current?.fit(box)}>
              Tout voir
            </button>
          </div>

          <div className="plan-center">
            <p className="plan-hint">Glisse le plan pour te déplacer. Molette, pincement ou boutons + et − pour zoomer.</p>
            <PlanCanvas
              handle={canvas}
              label="Plan du jardin"
              initialBox={box}
              northAngle={plan.terrain?.northAngle ?? 0}
            >
              {(ctx) => <PlanDrawing plan={plan} ctx={ctx} />}
            </PlanCanvas>
          </div>

          <aside className="plan-panel card" aria-label="Réglages de l'étape">
            {step === 'terrain' ? (
              <>
                <h2>Terrain</h2>
                <p className="hint">
                  Ici, tu importeras la capture de ton terrain, tu la mettras à l'échelle avec une mesure connue, puis tu
                  traceras le contour.
                </p>
              </>
            ) : (
              <>
                <h2>Potagers, arbres et décor</h2>
                <p className="hint">Ici, tu placeras la maison, les arbres, les potagers et leurs planches.</p>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

/** Everything drawn on the plan, to show it whole. */
function planBounds(plan: Plan): Box | null {
  const points: Point[] = [...(plan.terrain?.outline ?? [])];
  for (const g of plan.gardens) points.push(...rectangleCorners(g.position, g.width, g.length, g.rotation));
  for (const d of plan.decor) points.push(d.position);
  return boundsOf(points);
}
