import type { Plan } from '../../data/index.ts';
import type { PlanBackground } from '../../domain/model.ts';
import { imageToWorld } from '../../plan-engine/background.ts';
import { Dimension } from '../../plan-engine/Dimension.tsx';
import type { Point } from '../../plan-engine/geometry.ts';
import type { DrawContext } from '../../plan-engine/PlanCanvas.tsx';
import { formatMeters } from '../../ui/format.ts';

interface Props {
  plan: Plan;
  ctx: DrawContext;
  /** The background as shown now (it may be moving). */
  background: PlanBackground | null;
  backgroundUrl: string | null;
  /** The background can be dragged. */
  backgroundMovable: boolean;
  /** Points of the line being drawn, and the pointer. */
  draft: Point[];
  hover: Point | null;
  /** Reference handles can be dragged. */
  editable: boolean;
}

/** The garden on the plan, in meters: background, outline of the land. */
export function PlanDrawing({ plan, ctx, background, backgroundUrl, backgroundMovable, draft, hover, editable }: Props) {
  const { px } = ctx;
  const outline = plan.terrain?.outline ?? [];
  const reference = background?.reference;

  return (
    <g>
      {background && backgroundUrl && background.visible && (
        <image
          href={backgroundUrl}
          x={0}
          y={0}
          width={background.width}
          height={background.height}
          preserveAspectRatio="none"
          opacity={background.opacity}
          transform={`translate(${background.x} ${background.y}) rotate(${background.rotation}) scale(${1 / background.pixelsPerMeter})`}
          data-handle={backgroundMovable ? 'background' : undefined}
          className={backgroundMovable ? 'plan-background plan-background--movable' : 'plan-background'}
        />
      )}

      {outline.length >= 3 && <polygon className="plan-outline" points={outline.map((p) => `${p.x},${p.y}`).join(' ')} />}

      {background && reference && background.visible && (
        <ReferenceLine
          a={imageToWorld(background, reference.a)}
          b={imageToWorld(background, reference.b)}
          length={reference.length}
          px={px}
          editable={editable}
        />
      )}

      {draft.length > 0 && (
        <g className="plan-draft">
          <polyline points={[...draft, ...(hover ? [hover] : [])].map((p) => `${p.x},${p.y}`).join(' ')} />
          {draft.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={5 * px} />
          ))}
        </g>
      )}
    </g>
  );
}

function ReferenceLine({ a, b, length, px, editable }: { a: Point; b: Point; length: number; px: number; editable: boolean }) {
  return (
    <g className="plan-reference">
      <Dimension a={a} b={b} offset={0} px={px} label={`Réf. ${formatMeters(length)} m`} />
      {editable &&
        (['a', 'b'] as const).map((key) => {
          const p = key === 'a' ? a : b;
          return <circle key={key} className="plan-handle plan-handle--reference" data-handle={`ref-${key}`} cx={p.x} cy={p.y} r={7 * px} />;
        })}
    </g>
  );
}
