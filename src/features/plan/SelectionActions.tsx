import type { Box } from '../../plan-engine/geometry.ts';
import { CopyIcon, RotateIcon, TrashIcon } from '../../ui/icons.tsx';

interface Props {
  box: Box;
  px: number;
  /** Turns the selected object by 15°: only for one object of the decor. */
  onRotate: (() => void) | null;
  onDuplicate: () => void;
  onRemove: () => void;
}

const WIDTH = 146;
const HEIGHT = 52;

/**
 * Actions on the selection, in a small bar under it (mockup maquette/interface-plan.html).
 * Drawn in screen pixels: the group is scaled by px, then HTML buttons in a foreignObject.
 */
export function SelectionActions({ box, px, onRotate, onDuplicate, onRemove }: Props) {
  const width = onRotate ? WIDTH : WIDTH - 46;
  const x = box.x + box.w / 2 - (width / 2) * px;
  const y = box.y + box.h + 12 * px;
  return (
    <g transform={`translate(${x} ${y}) scale(${px})`} data-print="hide">
      <foreignObject width={width} height={HEIGHT}>
        <div
          className="selection-actions"
          role="toolbar"
          aria-label="Actions sur la sélection"
          // The plan must not take these clicks for a drag or a click on an empty place.
          onPointerDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
        >
          {onRotate && (
            <button type="button" className="plan-tool plan-tool--icon" aria-label="Pivoter de 15°" title="Pivoter de 15°" onClick={onRotate}>
              <RotateIcon />
            </button>
          )}
          <button type="button" className="plan-tool plan-tool--icon" aria-label="Dupliquer" title="Dupliquer" onClick={onDuplicate}>
            <CopyIcon />
          </button>
          <button
            type="button"
            className="plan-tool plan-tool--icon selection-actions__remove"
            aria-label="Retirer du plan"
            title="Retirer du plan (Suppr)"
            onClick={onRemove}
          >
            <TrashIcon />
          </button>
        </div>
      </foreignObject>
    </g>
  );
}
