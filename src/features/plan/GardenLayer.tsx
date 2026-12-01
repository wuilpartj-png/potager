import type { Bed, Garden } from '../../domain/model.ts';

interface Props {
  gardens: Garden[];
  beds: Bed[];
  px: number;
  selectedId: string | null;
  editable: boolean;
}

/** Gardens ("bed-zone", name above) and their beds (soil with lines, code), DESIGN.md › Plan du jardin. */
export function GardenLayer({ gardens, beds, px, selectedId, editable }: Props) {
  return (
    <g className={editable ? 'gardens gardens--editable' : 'gardens'}>
      {gardens.map((garden) => {
        const { width: w, length: l } = garden;
        return (
          <g
            key={garden.id}
            transform={`translate(${garden.position.x} ${garden.position.y}) rotate(${garden.rotation})`}
            data-handle={editable ? `garden-${garden.id}` : undefined}
          >
            <rect className="garden-zone" x={-w / 2} y={-l / 2} width={w} height={l} />
            <text className="garden-name" x={-w / 2} y={-l / 2 - 6 * px} fontSize={11 * px} strokeWidth={3 * px}>
              {garden.name}
            </text>
            {garden.id === selectedId && <Selection w={w} l={l} px={px} />}
          </g>
        );
      })}
      {beds.map((bed) => {
        const { width: w, length: l } = bed;
        const lines = Math.max(0, Math.floor(l / 0.3) - 1);
        return (
          <g
            key={bed.id}
            transform={`translate(${bed.position.x} ${bed.position.y}) rotate(${bed.rotation})`}
            data-handle={editable ? `bed-${bed.id}` : undefined}
          >
            <rect className="bed" x={-w / 2} y={-l / 2} width={w} height={l} />
            {Array.from({ length: lines }, (_, i) => {
              const y = -l / 2 + (i + 1) * (l / (lines + 1));
              return <line key={i} className="bed__line" x1={-w / 2 + 0.1} y1={y} x2={w / 2 - 0.1} y2={y} />;
            })}
            <text
              className="bed__code"
              x={0}
              y={0}
              fontSize={Math.min(11 * px, w * 0.45)}
              textAnchor="middle"
              dominantBaseline="central"
              transform={bed.rotation % 180 !== 0 ? `rotate(${-bed.rotation})` : undefined}
            >
              {bed.code}
            </text>
            {bed.id === selectedId && <Selection w={w} l={l} px={px} />}
          </g>
        );
      })}
    </g>
  );
}

function Selection({ w, l, px }: { w: number; l: number; px: number }) {
  return <rect className="decor-selection" x={-w / 2 - 4 * px} y={-l / 2 - 4 * px} width={w + 8 * px} height={l + 8 * px} />;
}
