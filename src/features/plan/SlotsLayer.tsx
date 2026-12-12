import type { ReactNode } from 'react';
import { VegetableGlyph } from '../../assets/vegetables.tsx';
import type { Catalog } from '../../data/index.ts';
import { slotLines, slotPositions, slotRadius } from '../../domain/bedSlots.ts';
import type { Bed, Id, Planting, Point } from '../../domain/model.ts';

/** A vegetable being dragged on the plan: it follows the pointer, or sits on the place it snaps to. */
export interface DraggedPlant {
  plantingId: Id;
  bedId: Id;
  slot: number;
  p: Point;
}

/** A free place under a vegetable being dragged: the vegetable snaps to its center. */
export interface SlotTarget {
  bedId: Id;
  slot: number;
  icon: string;
}

interface Props {
  /** Beds with the places they show (withShownGrid). */
  beds: Bed[];
  /** Crops in place on each bed, by place (slotsInUse). */
  used: Map<Id, Map<number, Planting>>;
  catalog: Catalog;
  px: number;
  selectedId: Id | null;
  dragged: DraggedPlant | null;
  /** The place a vegetable would land on. */
  target: SlotTarget | null;
}

/** Icon key of the species of a crop. */
export function iconOf(catalog: Catalog, planting: Planting): string {
  const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
  return catalog.species.find((s) => s.id === variety?.speciesId)?.icon ?? '';
}

/**
 * Plan, Cultiver mode (lot P2): on every bed, light brown lines between the places, the empty places
 * as dark brown rounds, and the vegetables on their places. A round never goes below 4 pixels.
 */
export function SlotsLayer({ beds, used, catalog, px, selectedId, dragged, target }: Props) {
  let draggedGlyph: ReactNode = null;
  return (
    <g className="bed-slots">
      {beds.map((bed) => {
        if (!bed.grid) return null;
        const onBed = used.get(bed.id);
        // Vegetables fill their place; empty holes stay small, so the soil still shows.
        const r = Math.max(slotRadius(bed.grid), 4 * px);
        const hole = Math.max(slotRadius(bed.grid) * 0.7, 2.5 * px);
        const upright = (s: Point) => (bed.rotation % 360 !== 0 ? `rotate(${-bed.rotation} ${s.x} ${s.y})` : undefined);
        return (
          <g
            key={bed.id}
            className={bed.id === selectedId ? 'bed-slots__bed bed-slots__bed--selected' : 'bed-slots__bed'}
            transform={`translate(${bed.position.x} ${bed.position.y}) rotate(${bed.rotation})`}
          >
            {slotLines(bed.grid).map(([x1, y1, x2, y2], i) => (
              <line key={`l${i}`} className="bed-slot-line" x1={x1} y1={y1} x2={x2} y2={y2} />
            ))}
            {slotPositions(bed.grid).map((s, index) => {
              const planting = onBed?.get(index);
              if (planting && dragged?.plantingId === planting.id && dragged.slot === index) {
                draggedGlyph = <VegetableGlyph icon={iconOf(catalog, planting)} cx={dragged.p.x} cy={dragged.p.y} r={r * 1.1} />;
                return <circle key={index} className="bed-slot" cx={s.x} cy={s.y} r={hole} />;
              }
              if (planting) {
                return (
                  <g key={index} transform={upright(s)}>
                    <VegetableGlyph icon={iconOf(catalog, planting)} cx={s.x} cy={s.y} r={r * 1.1} />
                  </g>
                );
              }
              if (target?.bedId === bed.id && target.slot === index) {
                return (
                  <g key={index} transform={upright(s)}>
                    <circle className="bed-slot bed-slot--target" cx={s.x} cy={s.y} r={r * 1.2} />
                    {!dragged && (
                      <g className="bed-slots__ghost">
                        <VegetableGlyph icon={target.icon} cx={s.x} cy={s.y} r={r * 1.1} />
                      </g>
                    )}
                  </g>
                );
              }
              return <circle key={index} className="bed-slot" cx={s.x} cy={s.y} r={hole} />;
            })}
          </g>
        );
      })}
      {draggedGlyph && <g className="bed-slots__dragged">{draggedGlyph}</g>}
    </g>
  );
}
