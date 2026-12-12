import type { ReactNode } from 'react';
import { decorType, lineLength, lineMiddle } from '../../domain/decor.ts';
import type { DecorItem, DecorKind, Point } from '../../domain/model.ts';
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
        <Fence points={points} px={px} />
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
    body = <Round kind={item.kind} r={r} shadow={shadowOffset(item.rotation)} px={px} />;
  } else if (shape.kind === 'rect') {
    const { width: w, height: h } = shape;
    half = { w: w / 2, h: h / 2 };
    body =
      item.kind === 'text' ? (
        <text className="decor-text" x={0} y={0} fontSize={h} textAnchor="middle" dominantBaseline="central" strokeWidth={3 * px}>
          {item.name}
        </text>
      ) : (
        <Block kind={item.kind} w={w} h={h} shadow={shadowOffset(item.rotation)} />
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

/** A small drawing of a library item, the same as on the plan (DecorLibrary). Long items show a piece of 3 times their width. */
export function DecorThumbnail({ kind, size = 24 }: { kind: DecorKind; size?: number }) {
  const shape = decorType(kind)?.shape;
  if (!shape || (shape.kind !== 'circle' && shape.kind !== 'rect')) return null;
  const h = shape.kind === 'circle' ? 2 * shape.radius : shape.height;
  const w = shape.kind === 'circle' ? h : Math.min(shape.width, 3 * h);
  const side = Math.max(w, h) * 1.2;
  return (
    <svg className="decor-thumbnail" width={size} height={size} viewBox={`${f(-side / 2)} ${f(-side / 2)} ${f(side)} ${f(side)}`} aria-hidden="true" focusable="false">
      {shape.kind === 'circle' ? (
        <Round kind={kind} r={shape.radius} shadow={shadowOffset(0)} px={side / size} />
      ) : (
        <Block kind={kind} w={w} h={h} shadow={shadowOffset(0)} />
      )}
    </svg>
  );
}

/** Direction of the shadows (down-right on the screen), in the object's own axes: the same light for every rotation. */
interface Dir {
  x: number;
  y: number;
}
function shadowOffset(rotation: number): Dir {
  const a = (-rotation * Math.PI) / 180;
  const x = 0.6;
  const y = 0.8;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

/** A copy of the silhouette, moved by d meters: no filter, so the PDF export keeps it. */
function Shadow({ dir, d, children }: { dir: Dir; d: number; children: ReactNode }) {
  return (
    <g className="decor-shadow" transform={`translate(${f(dir.x * d)} ${f(dir.y * d)})`}>
      {children}
    </g>
  );
}

const f = (value: number) => Math.round(value * 1000) / 1000;

/** Crown of a deciduous tree: lobes around a circle, all inside the radius (and the selection box). */
function lobes(r: number, n: number): string {
  const base = r * 0.86;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    const x = f(Math.cos(a) * base);
    const y = f(Math.sin(a) * base);
    d += i === 0 ? `M${x} ${y}` : ` A${f(r * 0.42)} ${f(r * 0.42)} 0 0 1 ${x} ${y}`;
  }
  return `${d}Z`;
}

/** Crown of a conifer: a star of needles. */
function star(r: number, n: number): string {
  let d = '';
  for (let i = 0; i < 2 * n; i++) {
    const a = (i / (2 * n)) * 2 * Math.PI;
    const rr = i % 2 ? r * 0.72 : r * 0.98;
    d += `${i ? 'L' : 'M'}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)}`;
  }
  return `${d}Z`;
}

/** Trees, shrubs and water, seen from above (DESIGN.md › Plan du jardin). */
function Round({ kind, r, shadow }: { kind: DecorKind; r: number; shadow: Dir; px: number }) {
  if (kind === 'water') {
    const pool = r - Math.max(0.08, r * 0.1);
    return (
      <g className="decor-water">
        <circle className="decor-water__rim" r={r} />
        <circle className="decor-water__pool" r={pool} />
        <path className="decor-water__glint" d={`M${f(-pool * 0.5)} ${f(-pool * 0.1)} q${f(pool * 0.25)} ${f(-pool * 0.15)} ${f(pool * 0.5)} 0`} />
        <path className="decor-water__glint" d={`M${f(-pool * 0.1)} ${f(pool * 0.3)} q${f(pool * 0.2)} ${f(-pool * 0.12)} ${f(pool * 0.4)} 0`} />
      </g>
    );
  }
  const d = Math.min(0.4, Math.max(0.08, r * 0.15));
  const trunk = <circle className="decor-tree__trunk" r={Math.max(0.06, r * 0.06)} />;
  if (kind === 'conifer') {
    const crown = star(r, 14);
    return (
      <g className="decor-tree decor-tree--conifer">
        <Shadow dir={shadow} d={d}>
          <path d={crown} />
        </Shadow>
        <path className="decor-tree__crown" d={crown} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = (i / 7) * 2 * Math.PI;
          return <line key={i} className="decor-tree__ray" x1={0} y1={0} x2={f(Math.cos(a) * r * 0.8)} y2={f(Math.sin(a) * r * 0.8)} />;
        })}
        {trunk}
      </g>
    );
  }
  if (kind === 'shrub') {
    const circles = (
      <>
        <circle cx={f(-r * 0.35)} cy={f(r * 0.15)} r={f(r * 0.6)} />
        <circle cx={f(r * 0.35)} cy={f(r * 0.2)} r={f(r * 0.55)} />
        <circle cx={0} cy={f(-r * 0.3)} r={f(r * 0.6)} />
      </>
    );
    const berry = Math.max(0.05, r * 0.08);
    return (
      <g className="decor-tree decor-tree--shrub">
        <Shadow dir={shadow} d={d}>
          {circles}
        </Shadow>
        <g className="decor-tree__crown">{circles}</g>
        {[
          [-0.2, -0.2],
          [0.3, 0.25],
          [-0.4, 0.35],
        ].map(([x, y], i) => (
          <circle key={i} className="decor-tree__berry" cx={f(x! * r)} cy={f(y! * r)} r={f(berry)} />
        ))}
      </g>
    );
  }
  const crown = lobes(r, kind === 'fruit-tree' ? 8 : 9);
  return (
    <g className={`decor-tree decor-tree--${kind}`}>
      <Shadow dir={shadow} d={d}>
        <path d={crown} />
      </Shadow>
      <path className="decor-tree__crown" d={crown} />
      <path className="decor-tree__light" d={lobes(r * 0.55, 7)} transform={`translate(${f(-r * 0.18)} ${f(-r * 0.2)})`} />
      {kind === 'fruit-tree' &&
        [
          [0.3, -0.3],
          [-0.35, 0.1],
          [0.1, 0.4],
          [0.45, 0.15],
          [-0.1, -0.45],
        ].map(([x, y], i) => <circle key={i} className="decor-tree__fruit" cx={f(x! * r)} cy={f(y! * r)} r={f(Math.max(0.08, r * 0.07))} />)}
      {trunk}
    </g>
  );
}

/** Lines across a rectangle every `step` meters (at most `max`), from its left or top side. */
function across(w: number, h: number, step: number, vertical: boolean, max = 80): ReactNode[] {
  const length = vertical ? w : h;
  const count = Math.min(max, Math.ceil(length / step) - 1);
  const lines: ReactNode[] = [];
  for (let i = 1; i <= count; i++) {
    const t = (vertical ? -w / 2 : -h / 2) + (i * length) / (count + 1);
    lines.push(vertical ? <line key={i} x1={f(t)} x2={f(t)} y1={-h / 2} y2={h / 2} /> : <line key={i} y1={f(t)} y2={f(t)} x1={-w / 2} x2={w / 2} />);
  }
  return lines;
}

/** Buildings, hedges, paths, compost: a material for each one. */
function Block({ kind, w, h, shadow }: { kind: DecorKind; w: number; h: number; shadow: Dir }) {
  const box = { x: -w / 2, y: -h / 2, width: w, height: h };
  if (kind === 'house') {
    // A hipped roof, ridge along the long side.
    if (h > w) {
      return (
        <g transform="rotate(90)">
          <Block kind={kind} w={h} h={w} shadow={{ x: shadow.y, y: -shadow.x }} />
        </g>
      );
    }
    const W = w / 2;
    const H = h / 2;
    const tiles: ReactNode[] = [];
    for (let t = 0.5; t < H - 0.2 && tiles.length < 160; t += 0.5) {
      tiles.push(
        <line key={`n${t}`} x1={f(-W + t)} x2={f(W - t)} y1={f(-H + t)} y2={f(-H + t)} />,
        <line key={`s${t}`} x1={f(-W + t)} x2={f(W - t)} y1={f(H - t)} y2={f(H - t)} />,
        <line key={`w${t}`} x1={f(-W + t)} x2={f(-W + t)} y1={f(-H + t)} y2={f(H - t)} />,
        <line key={`e${t}`} x1={f(W - t)} x2={f(W - t)} y1={f(-H + t)} y2={f(H - t)} />,
      );
    }
    const chimney = Math.min(0.7, h * 0.09);
    return (
      <g className="decor-house">
        <Shadow dir={shadow} d={0.35}>
          <rect {...box} />
        </Shadow>
        <path className="decor-house__north" d={`M${-W} ${-H}H${W}L${W - H} 0H${-W + H}Z`} />
        <path className="decor-house__south" d={`M${-W} ${H}H${W}L${W - H} 0H${-W + H}Z`} />
        <path className="decor-house__west" d={`M${-W} ${-H}L${-W + H} 0L${-W} ${H}Z`} />
        <path className="decor-house__east" d={`M${W} ${-H}L${W - H} 0L${W} ${H}Z`} />
        <g className="decor-house__tiles">{tiles}</g>
        <path className="decor-house__hips" d={`M${-W} ${-H}L${-W + H} 0L${-W} ${H}M${W} ${-H}L${W - H} 0L${W} ${H}`} />
        <line className="decor-house__ridge" x1={-W + H} x2={W - H} y1={0} y2={0} />
        <rect className="decor-house__chimney" x={f(w * 0.18)} y={f(-h * 0.32)} width={chimney} height={chimney} />
        <rect className="decor-edge decor-house__edge" {...box} />
      </g>
    );
  }
  if (kind === 'shed') {
    return (
      <g className="decor-shed">
        <Shadow dir={shadow} d={0.25}>
          <rect {...box} />
        </Shadow>
        <rect className="decor-shed__roof" {...box} />
        <rect className="decor-shed__light" x={box.x} y={box.y} width={w} height={h * 0.25} />
        <g className="decor-shed__planks">{across(w, h, 1 / 3, true)}</g>
        <rect className="decor-edge decor-shed__edge" {...box} />
      </g>
    );
  }
  if (kind === 'greenhouse') {
    return (
      <g className="decor-greenhouse">
        <Shadow dir={shadow} d={0.15}>
          <rect {...box} />
        </Shadow>
        <rect className="decor-greenhouse__glass" {...box} />
        <rect className="decor-greenhouse__shine" x={box.x} y={box.y} width={w} height={h / 2} />
        <g className="decor-greenhouse__frame">
          {across(w, h, 0.5, true)}
          <line className="decor-greenhouse__ridge" x1={-w / 2} x2={w / 2} y1={0} y2={0} />
        </g>
        <rect className="decor-edge decor-greenhouse__edge" {...box} />
      </g>
    );
  }
  if (kind === 'terrace') {
    return (
      <g className="decor-terrace">
        <rect className="decor-terrace__slabs" {...box} />
        <g className="decor-terrace__joints">
          {across(w, h, 1, true)}
          {across(w, h, 1, false)}
        </g>
        <rect className="decor-edge decor-terrace__edge" {...box} />
      </g>
    );
  }
  if (kind === 'compost') {
    const inset = Math.min(0.12, Math.min(w, h) * 0.15);
    return (
      <g className="decor-compost">
        <Shadow dir={shadow} d={0.12}>
          <rect {...box} />
        </Shadow>
        <rect className="decor-compost__frame" {...box} />
        <rect className="decor-compost__heap" x={box.x + inset} y={box.y + inset} width={w - 2 * inset} height={h - 2 * inset} />
        <rect className="decor-edge decor-compost__edge" {...box} />
      </g>
    );
  }
  if (kind === 'path') {
    // Gravel: rows of dots along the long side, darker borders on both long sides.
    const long = w >= h;
    const rows = Math.min(40, Math.max(1, Math.floor((long ? h : w) / 0.25)));
    const dots: ReactNode[] = [];
    for (let i = 0; i < rows; i++) {
      const t = (long ? -h / 2 : -w / 2) + ((i + 0.5) * (long ? h : w)) / rows;
      dots.push(long ? <line key={i} x1={-w / 2} x2={w / 2} y1={f(t)} y2={f(t)} /> : <line key={i} y1={-h / 2} y2={h / 2} x1={f(t)} x2={f(t)} />);
    }
    return (
      <g className="decor-path">
        <rect className="decor-path__gravel" {...box} />
        <g className="decor-path__dots">{dots}</g>
        <path className="decor-path__edge" d={long ? `M${-w / 2} ${-h / 2}H${w / 2}M${-w / 2} ${h / 2}H${w / 2}` : `M${-w / 2} ${-h / 2}V${h / 2}M${w / 2} ${-h / 2}V${h / 2}`} />
      </g>
    );
  }
  if (kind === 'hedge') {
    // A bumpy edge: shrubs side by side along the long side.
    if (h > w) {
      return (
        <g transform="rotate(90)">
          <Block kind={kind} w={h} h={w} shadow={{ x: shadow.y, y: -shadow.x }} />
        </g>
      );
    }
    const r = h / 2;
    const step = Math.max(r * 1.1, (w - 2 * r) / 120);
    const bumps: { x: number; y: number }[] = [];
    for (let x = -w / 2 + r, i = 0; x <= w / 2 - r + 1e-6; x += step, i++) bumps.push({ x: f(x), y: f((((i * 13) % 3) - 1) * h * 0.04) });
    if (bumps.length === 0) bumps.push({ x: 0, y: 0 });
    return (
      <g className="decor-hedge">
        <Shadow dir={shadow} d={0.2}>
          <rect {...box} rx={r} />
        </Shadow>
        <g className="decor-hedge__bushes">
          {bumps.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={f(r * 1.02)} />
          ))}
        </g>
        <g className="decor-hedge__light">
          {bumps.map((b, i) => (
            <circle key={i} cx={b.x} cy={f(b.y - r * 0.35)} r={f(r * 0.35)} />
          ))}
        </g>
      </g>
    );
  }
  return <rect className="decor-block" {...box} />;
}

/** A fence: a light rail on a dark line, slats, and square posts about every 2 m and at each corner. */
function Fence({ points, px }: { points: Point[]; px: number }) {
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');
  const posts: Point[] = [];
  for (let i = 1; i < points.length && posts.length < 400; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 2));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) posts.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  const size = 6 * px;
  return (
    <>
      <polyline className="decor-fence__line" points={line} />
      <polyline className="decor-fence__rail" points={line} />
      <polyline className="decor-fence__slats" points={line} />
      {posts.map((p, i) => (
        <rect key={i} className="decor-fence__post" x={f(p.x - size / 2)} y={f(p.y - size / 2)} width={f(size)} height={f(size)} />
      ))}
    </>
  );
}
