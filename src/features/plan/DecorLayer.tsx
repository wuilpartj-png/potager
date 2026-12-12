import type { ReactNode } from 'react';
import { lineLength, lineMiddle } from '../../domain/decor.ts';
import type { DecorItem, DecorKind } from '../../domain/model.ts';
import { Dimension } from '../../plan-engine/Dimension.tsx';
import { boundsOf } from '../../plan-engine/geometry.ts';
import { formatMeters } from '../../ui/format.ts';

/** Drawing order (DESIGN.md › Plan du jardin): ground, buildings, then trees, water and compost. */
const LAYER: Record<DecorKind, number> = {
  terrace: 0,
  path: 0,
  house: 1,
  shed: 1,
  greenhouse: 1,
  'deciduous-tree': 2,
  'fruit-tree': 2,
  conifer: 2,
  shrub: 2,
  hedge: 2,
  water: 2,
  compost: 2,
  fence: 2,
  text: 3,
  dimension: 3,
};

interface Props {
  items: DecorItem[];
  /** Which layers: the ground objects, or texts and dimensions drawn on top of everything. */
  layers: 'ground' | 'top';
  px: number;
  selected: ReadonlySet<string>;
  /** Objects can be clicked and dragged. */
  editable: boolean;
}

/** The decor on the plan, in meters. */
export function DecorLayer({ items, layers, px, selected, editable }: Props) {
  const shown = items
    .filter((item) => (layers === 'top' ? LAYER[item.kind] === 3 : LAYER[item.kind] < 3))
    .sort((a, b) => LAYER[a.kind] - LAYER[b.kind]);
  return (
    <g className={editable ? 'decor decor--editable' : 'decor'}>
      {shown.map((item) => (
        <DecorShape key={item.id} item={item} px={px} selected={selected.has(item.id)} editable={editable} />
      ))}
    </g>
  );
}

function DecorShape({ item, px, selected, editable }: { item: DecorItem; px: number; selected: boolean; editable: boolean }) {
  const { shape, position } = item;
  const handle = editable ? `decor-${item.id}` : undefined;

  if (shape.kind === 'segment') {
    const b = { x: position.x + shape.end.x, y: position.y + shape.end.y };
    return (
      <Dimension
        a={position}
        b={b}
        offset={shape.offset}
        px={px}
        label={item.name || undefined}
        className={selected ? 'decor-dimension decor-dimension--selected' : 'decor-dimension'}
        data-handle={handle}
      />
    );
  }

  let body: ReactNode = null;
  let half = { w: 0.5, h: 0.5 };
  if (shape.kind === 'polyline') {
    const { points } = shape;
    const box = boundsOf(points);
    const middle = lineMiddle(points);
    return (
      <g transform={`translate(${position.x} ${position.y}) rotate(${item.rotation})`} data-handle={handle} className="decor-fence">
        {/* Wide transparent line, on screen only: the fence is easy to catch with the mouse. */}
        {editable && <polyline className="decor-fence__hit" points={points.map((p) => `${p.x},${p.y}`).join(' ')} strokeWidth={14 * px} />}
        <polyline className="decor-fence__line" points={points.map((p) => `${p.x},${p.y}`).join(' ')} />
        {points.map((p, i) => (
          <circle key={i} className="decor-fence__post" cx={p.x} cy={p.y} r={2.5 * px} />
        ))}
        <text className="decor-name" x={middle.x} y={middle.y + 12 * px} fontSize={11 * px} textAnchor="middle" dominantBaseline="central" strokeWidth={3 * px}>
          {`${item.name ? `${item.name} · ` : ''}${formatMeters(lineLength(points))} m`}
        </text>
        {selected && box && (
          <rect className="decor-selection" x={box.x - 6 * px} y={box.y - 6 * px} width={box.w + 12 * px} height={box.h + 12 * px} />
        )}
        {selected &&
          editable &&
          points.map((p, i) => (
            <circle key={`h${i}`} className="plan-handle" data-handle={`fence-${item.id}-${i}`} cx={p.x} cy={p.y} r={6 * px} />
          ))}
      </g>
    );
  }
  if (shape.kind === 'circle') {
    const r = shape.radius;
    half = { w: r, h: r };
    body = <Round kind={item.kind} r={r} />;
  } else if (shape.kind === 'rect') {
    const { width: w, height: h } = shape;
    half = { w: w / 2, h: h / 2 };
    body =
      item.kind === 'text' ? (
        <text className="decor-text" x={0} y={0} fontSize={h} textAnchor="middle" dominantBaseline="central" strokeWidth={3 * px}>
          {item.name}
        </text>
      ) : (
        <Block kind={item.kind} w={w} h={h} />
      );
  }

  return (
    <g transform={`translate(${position.x} ${position.y}) rotate(${item.rotation})`} data-handle={handle}>
      {body}
      {item.name && item.kind !== 'text' && (
        <text className="decor-name" x={0} y={item.kind === 'house' ? 0 : half.h + 10 * px} fontSize={11 * px} textAnchor="middle" dominantBaseline="central" strokeWidth={3 * px}>
          {item.name}
        </text>
      )}
      {selected && (
        <rect
          className="decor-selection"
          x={-half.w - 4 * px}
          y={-half.h - 4 * px}
          width={2 * half.w + 8 * px}
          height={2 * half.h + 8 * px}
        />
      )}
    </g>
  );
}

/** Trees (two circles, DESIGN.md), water. */
function Round({ kind, r }: { kind: DecorKind; r: number }) {
  if (kind === 'water') return <circle className="decor-water" r={r} />;
  return (
    <g className={`decor-tree decor-tree--${kind}`}>
      <circle r={r} />
      <circle className="decor-tree__light" cx={-r * 0.2} cy={-r * 0.2} r={r * 0.6} />
      {kind === 'fruit-tree' && <circle className="decor-tree__fruit" cx={r * 0.25} cy={-r * 0.35} r={r * 0.12} />}
    </g>
  );
}

/** Buildings (roof in two slopes), hedges, paths, compost. */
function Block({ kind, w, h }: { kind: DecorKind; w: number; h: number }) {
  if (kind === 'house') {
    return (
      <g className="decor-house">
        <rect x={-w / 2} y={-h / 2} width={w} height={h / 2} />
        <rect className="decor-house__shade" x={-w / 2} y={0} width={w} height={h / 2} />
        <line x1={-w / 2} y1={0} x2={w / 2} y2={0} />
      </g>
    );
  }
  const radius = kind === 'hedge' ? Math.min(w, h) / 2 : 0;
  return <rect className={`decor-block decor-block--${kind}`} x={-w / 2} y={-h / 2} width={w} height={h} rx={radius} />;
}
