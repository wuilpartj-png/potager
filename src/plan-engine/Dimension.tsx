import type { SVGProps } from 'react';
import { distance, type Point } from './geometry.ts';

interface Props extends Omit<SVGProps<SVGGElement>, 'offset'> {
  a: Point;
  b: Point;
  /** Meters, to the right of a → b on screen when positive (y pointing down); 0 draws on the segment itself. */
  offset: number;
  /** Text shown; the length ("6,40 m") by default. */
  label?: string | undefined;
  /** Meters per screen pixel: text and ticks keep the same size on screen. */
  px: number;
}

/**
 * A dimension line, as on an architect's plan (from "Plan du verger"): extension lines,
 * the line with its ticks, and the length written along it. Colors come from the CSS class.
 */
export function Dimension({ a, b, offset, label, px, className, ...rest }: Props) {
  const length = distance(a, b);
  if (length < 1e-6) return null;
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  const nx = -uy;
  const ny = ux;
  const side = offset < 0 ? -1 : 1;
  const a2 = { x: a.x + nx * offset, y: a.y + ny * offset };
  const b2 = { x: b.x + nx * offset, y: b.y + ny * offset };
  const gap = 4 * px * side;
  const beyond = 6 * px * side;
  const tick = 5 * px;
  let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (angle > 90.01) angle -= 180;
  if (angle < -90.01) angle += 180;
  const textSide = offset === 0 ? -1 : side;
  const tx = (a2.x + b2.x) / 2 + nx * 9 * px * textSide;
  const ty = (a2.y + b2.y) / 2 + ny * 9 * px * textSide;
  const text = label ?? `${length.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;

  return (
    <g className={`dimension ${className ?? ''}`} {...rest}>
      {offset !== 0 && (
        <>
          <line x1={a.x + nx * gap} y1={a.y + ny * gap} x2={a2.x + nx * beyond} y2={a2.y + ny * beyond} />
          <line x1={b.x + nx * gap} y1={b.y + ny * gap} x2={b2.x + nx * beyond} y2={b2.y + ny * beyond} />
        </>
      )}
      <line className="dimension__line" x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y} />
      <line
        className="dimension__tick"
        x1={a2.x - (ux + nx) * tick}
        y1={a2.y - (uy + ny) * tick}
        x2={a2.x + (ux + nx) * tick}
        y2={a2.y + (uy + ny) * tick}
      />
      <line
        className="dimension__tick"
        x1={b2.x - (ux + nx) * tick}
        y1={b2.y - (uy + ny) * tick}
        x2={b2.x + (ux + nx) * tick}
        y2={b2.y + (uy + ny) * tick}
      />
      {/* Wider invisible line: easier to click. */}
      <line className="dimension__hit" data-print="hide" x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y} strokeWidth={14 * px} />
      <text
        x={tx}
        y={ty}
        fontSize={12 * px}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(${angle} ${tx} ${ty})`}
        strokeWidth={3 * px}
      >
        {text}
      </text>
    </g>
  );
}
