import type { Box, Point } from '../../plan-engine/geometry.ts';
import type { View } from '../../plan-engine/view.ts';

interface Props {
  /** Box around the selection; null when nothing is selected. */
  box: Box | null;
  /** Several things selected: their common box is drawn. */
  group: boolean;
  /** Handles to move and turn the selection. */
  handles: boolean;
  /** Magnetic construction lines while moving. */
  guides: { x: number | null; y: number | null } | null;
  /** Rectangle selection in progress. */
  marquee: Box | null;
  /** Angle shown while turning, in degrees. */
  turning: { at: Point; degrees: number } | null;
  px: number;
  view: View;
}

/** Selection frame, its two handles (cross arrows: move, round arrow: turn), magnetic lines, rectangle selection. */
export function SelectionLayer({ box, group, handles, guides, marquee, turning, px, view }: Props) {
  const top = box ? box.y - 30 * px : 0;
  const cx = box ? box.x + box.w / 2 : 0;
  return (
    <g>
      {guides?.x != null && <line className="plan-guide" x1={guides.x} y1={view.y} x2={guides.x} y2={view.y + view.h} />}
      {guides?.y != null && <line className="plan-guide" x1={view.x} y1={guides.y} x2={view.x + view.w} y2={guides.y} />}
      {box && group && <rect className="decor-selection" x={box.x - 6 * px} y={box.y - 6 * px} width={box.w + 12 * px} height={box.h + 12 * px} />}
      {box && handles && (
        <>
          <g className="plan-grip" data-handle="sel-move" transform={`translate(${cx - 26 * px} ${top}) scale(${px})`}>
            <title>Déplacer</title>
            <circle className="plan-grip__hit" r={22} />
            <circle className="plan-grip__disc" r={16} />
            <path className="plan-grip__icon" d="M0 -11 L4 -6 H1 V-1 H6 V-4 L11 0 L6 4 V1 H1 V6 H4 L0 11 L-4 6 H-1 V1 H-6 V4 L-11 0 L-6 -4 V-1 H-1 V-6 H-4 Z" />
          </g>
          <g className="plan-grip plan-grip--turn" data-handle="sel-rotate" transform={`translate(${cx + 26 * px} ${top}) scale(${px})`}>
            <title>Faire pivoter (Maj : par 15°)</title>
            <circle className="plan-grip__hit" r={22} />
            <circle className="plan-grip__disc" r={16} />
            <path className="plan-grip__arc" d="M7.5 -6 A9 9 0 1 0 9 3" />
            <path className="plan-grip__icon" d="M3.5 -10 L11 -9 L9 -2 Z" />
          </g>
        </>
      )}
      {turning && (
        <text className="plan-grip__angle" x={turning.at.x + 24 * px} y={turning.at.y - 12 * px} fontSize={13 * px} strokeWidth={3 * px}>
          {`${turning.degrees}°`}
        </text>
      )}
      {marquee && <rect className="plan-marquee" x={marquee.x} y={marquee.y} width={marquee.w} height={marquee.h} />}
    </g>
  );
}
