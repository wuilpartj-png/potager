import type { Plan } from '../../data/index.ts';
import type { PlanBackground } from '../../domain/model.ts';
import { imageToWorld } from '../../plan-engine/background.ts';
import { Dimension } from '../../plan-engine/Dimension.tsx';
import { cornerName, distance, signedArea, type Point } from '../../plan-engine/geometry.ts';
import type { DrawContext } from '../../plan-engine/PlanCanvas.tsx';
import { formatMeters } from '../../ui/format.ts';

interface Props {
  plan: Plan;
  ctx: DrawContext;
  /** The outline as shown now (a corner may be moving); the stored one when undefined. */
  outline?: Point[] | undefined;
  /** The background as shown now (it may be moving). */
  background: PlanBackground | null;
  backgroundUrl: string | null;
  /** The background can be dragged. */
  backgroundMovable: boolean;
  /** Points of the line being drawn, and the pointer. */
  draft: Point[];
  hover: Point | null;
  /** Handles of the reference and of the outline can be dragged. */
  editable: boolean;
  selectedCorner: number | null;
}

/** The garden on the plan, in meters: background, outline of the land. */
export function PlanDrawing(props: Props) {
  const { plan, ctx, background, backgroundUrl, backgroundMovable, draft, hover, editable, selectedCorner } = props;
  const { px } = ctx;
  const outline = props.outline ?? plan.terrain?.outline ?? [];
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

      {outline.length >= 3 && (
        <Outline outline={outline} px={px} editable={editable} selectedCorner={selectedCorner} />
      )}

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
            <circle key={i} cx={p.x} cy={p.y} r={(i === 0 && draft.length >= 3 ? 9 : 5) * px} className={i === 0 ? 'first' : undefined} />
          ))}
          {hover && (
            <text x={hover.x + 10 * px} y={hover.y - 10 * px} fontSize={13 * px} strokeWidth={3 * px}>
              {formatMeters(distance(draft[draft.length - 1]!, hover))} m
            </text>
          )}
        </g>
      )}
    </g>
  );
}

/** The land: outline, corner names, measured sides (click to type a measure), handles. */
function Outline({ outline, px, editable, selectedCorner }: { outline: Point[]; px: number; editable: boolean; selectedCorner: number | null }) {
  const outside = signedArea(outline) > 0 ? -22 * px : 22 * px;
  return (
    <g>
      <polygon className="plan-outline" points={outline.map((p) => `${p.x},${p.y}`).join(' ')} />
      {outline.map((a, i) => (
        <Dimension
          key={`side-${i}`}
          className="plan-side"
          a={a}
          b={outline[(i + 1) % outline.length]!}
          offset={outside}
          px={px}
          data-handle={editable ? `side-${i}` : undefined}
        />
      ))}
      {outline.map((p, i) => (
        <text key={`name-${i}`} className="plan-corner-name" x={p.x + 8 * px} y={p.y - 8 * px} fontSize={12 * px} strokeWidth={3 * px}>
          {cornerName(i)}
        </text>
      ))}
      {editable &&
        outline.map((p, i) => (
          <circle
            key={`corner-${i}`}
            className={i === selectedCorner ? 'plan-handle plan-handle--selected' : 'plan-handle'}
            data-handle={`corner-${i}`}
            cx={p.x}
            cy={p.y}
            r={(i === selectedCorner ? 8 : 6) * px}
          />
        ))}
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
