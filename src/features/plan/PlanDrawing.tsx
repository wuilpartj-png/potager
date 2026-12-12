import type { Plan } from '../../data/index.ts';
import type { Id, PlanBackground } from '../../domain/model.ts';
import { applyEdit, type PlanEdit } from '../../domain/planEdit.ts';
import { imageToWorld } from '../../plan-engine/background.ts';
import { Dimension } from '../../plan-engine/Dimension.tsx';
import { cornerName, distance, signedArea, type Point } from '../../plan-engine/geometry.ts';
import type { DrawContext } from '../../plan-engine/PlanCanvas.tsx';
import { formatMeters } from '../../ui/format.ts';
import { DecorLayer } from './DecorLayer.tsx';
import { GardenLayer } from './GardenLayer.tsx';

interface Props {
  plan: Plan;
  ctx: DrawContext;
  step: 'terrain' | 'decor';
  /** The outline as shown now (a corner may be moving); the stored one when undefined. */
  outline?: Point[] | undefined;
  /** Things being moved or turned, shown in place of the stored ones. */
  preview?: PlanEdit | null | undefined;
  /** The background as shown now (it may be moving). */
  background: PlanBackground | null;
  backgroundUrl: string | null;
  /** The background can be dragged. */
  backgroundMovable: boolean;
  /** Points of the line being drawn, and the pointer. */
  draft: Point[];
  hover: Point | null;
  /** Handles can be dragged and objects clicked (selection tool). */
  editable: boolean;
  selectedCorner: number | null;
  /** Ids of the selected objects, gardens and beds. */
  selected: readonly Id[];
  /** Drawing for the PDF: measured sides of the land, no handles, no reference line. */
  print?: boolean | undefined;
}

/**
 * The garden on the plan, in meters, in the order of DESIGN.md: background, land, ground
 * objects, buildings, trees… then texts and dimensions, then what is being edited.
 */
export function PlanDrawing(props: Props) {
  const { plan, ctx, step, background, backgroundUrl, backgroundMovable, draft, hover, editable } = props;
  const { px } = ctx;
  const outline = props.outline ?? plan.terrain?.outline ?? [];
  const reference = background?.reference;
  const { decor, gardens, beds } = props.preview ? applyEdit(plan, props.preview) : plan;
  const decorEditable = editable && step === 'decor';
  const selected = new Set(props.selected);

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

      <DecorLayer items={decor} layers="ground" px={px} selected={selected} editable={decorEditable} />
      <GardenLayer gardens={gardens} beds={beds} px={px} selected={selected} editable={decorEditable} />
      <DecorLayer items={decor} layers="top" px={px} selected={selected} editable={decorEditable} />

      {(step === 'terrain' || props.print) && outline.length >= 3 && (
        <OutlineDetails outline={outline} px={px} editable={editable && !props.print} selectedCorner={props.selectedCorner} />
      )}

      {step === 'terrain' && !props.print && background && reference && background.visible && (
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

/** Measured sides (click to type a measure), corner names and handles of the land. */
function OutlineDetails({ outline, px, editable, selectedCorner }: { outline: Point[]; px: number; editable: boolean; selectedCorner: number | null }) {
  const outside = signedArea(outline) > 0 ? -22 * px : 22 * px;
  return (
    <g>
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
