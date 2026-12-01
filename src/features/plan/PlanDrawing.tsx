import type { Plan } from '../../data/index.ts';
import type { DrawContext } from '../../plan-engine/PlanCanvas.tsx';

/** The garden on the plan, in meters: outline of the land. Background, decor and gardens come next. */
export function PlanDrawing({ plan }: { plan: Plan; ctx: DrawContext }) {
  const outline = plan.terrain?.outline ?? [];
  return (
    <g>
      {outline.length >= 3 && (
        <polygon className="plan-outline" points={outline.map((p) => `${p.x},${p.y}`).join(' ')} />
      )}
    </g>
  );
}
