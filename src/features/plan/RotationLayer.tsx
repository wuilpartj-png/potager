import type { Bed, Id } from '../../domain/model.ts';
import type { PlacementStatus } from '../../domain/rotation.ts';

/** Words of each state, for the legend, the panel and the title of a bed: never the color alone. */
export const PLACEMENT_LABELS: Record<PlacementStatus, string> = {
  free: 'Libre, rotation OK',
  'too-early': 'Trop tôt pour cette famille (rayé)',
  occupied: 'Déjà cultivée',
};

const CLASSES: Record<PlacementStatus, string> = {
  free: 'crop-bed crop-bed--ok',
  'too-early': 'crop-bed crop-bed--warn',
  occupied: 'crop-bed crop-bed--occupied',
};

interface Props {
  beds: Bed[];
  px: number;
  /** State of each bed while placing a crop; null otherwise. */
  looks: Map<Id, PlacementStatus> | null;
  selectedId: Id | null;
}

/**
 * Plan, Cultiver mode: over the beds, the state of each one while a crop is being placed
 * (DESIGN.md › Plan du jardin, point 6): green veil, orange hatching, or dots for a bed in use.
 * Sizes on screen are multiplied by px: the plan counts in meters.
 */
export function RotationLayer({ beds, px, looks, selectedId }: Props) {
  return (
    <g className="crop-beds">
      <defs>
        <pattern id="crop-warn-hatch" patternUnits="userSpaceOnUse" width={8 * px} height={8 * px} patternTransform="rotate(45)">
          <rect className="crop-hatch" width={3.5 * px} height={8 * px} />
        </pattern>
        <pattern id="crop-occupied-dots" patternUnits="userSpaceOnUse" width={7 * px} height={7 * px}>
          <circle className="crop-dot" cx={3.5 * px} cy={3.5 * px} r={1.6 * px} />
        </pattern>
      </defs>
      {beds.map((bed) => {
        const status = looks?.get(bed.id);
        const { width: w, length: l } = bed;
        const fontSize = Math.min(12 * px, w * 0.45);
        const labelWidth = bed.code.length * fontSize * 0.75 + 10 * px;
        const labelHeight = fontSize + 6 * px;
        return (
          <g key={bed.id} transform={`translate(${bed.position.x} ${bed.position.y}) rotate(${bed.rotation})`}>
            {status && (
              <>
                <title>{`Planche ${bed.code} : ${PLACEMENT_LABELS[status]}`}</title>
                <rect className={CLASSES[status]} x={-w / 2} y={-l / 2} width={w} height={l} />
                <g transform={bed.rotation % 360 !== 0 ? `rotate(${-bed.rotation})` : undefined}>
                  <rect
                    className="crop-bed__label"
                    x={-labelWidth / 2}
                    y={-labelHeight / 2}
                    width={labelWidth}
                    height={labelHeight}
                    rx={labelHeight / 2}
                  />
                  <text className="crop-bed__code" x={0} y={0} fontSize={fontSize} textAnchor="middle" dominantBaseline="central">
                    {bed.code}
                  </text>
                </g>
              </>
            )}
            {bed.id === selectedId && (
              <rect className="decor-selection" x={-w / 2 - 4 * px} y={-l / 2 - 4 * px} width={w + 8 * px} height={l + 8 * px} />
            )}
          </g>
        );
      })}
    </g>
  );
}
