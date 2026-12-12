import type { ReactNode } from 'react';
import { VegetableGlyph } from '../../assets/vegetables.tsx';
import type { Catalog } from '../../data/index.ts';
import { slotPositions, slotRadius } from '../../domain/bedSlots.ts';
import type { Bed, Id, Planting, Point } from '../../domain/model.ts';

/** A vegetable being dragged on the plan: it follows the pointer. */
export interface DraggedPlant {
  plantingId: Id;
  bedId: Id;
  slot: number;
  p: Point;
}

interface Props {
  beds: Bed[];
  /** Crops in place on each bed, by place (slotsInUse). */
  used: Map<Id, Map<number, Planting>>;
  catalog: Catalog;
  px: number;
  /** The empty places show on the chosen bed only. */
  selectedId: Id | null;
  dragged: DraggedPlant | null;
}

/** Icon key of the species of a crop. */
export function iconOf(catalog: Catalog, planting: Planting): string {
  const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
  return catalog.species.find((s) => s.id === variety?.speciesId)?.icon ?? '';
}

/**
 * Plan, Cultiver mode (lot P2): the places of the chosen bed as dark brown rounds, and the
 * vegetables on their places on every bed. A round never goes below 4 pixels.
 */
export function SlotsLayer({ beds, used, catalog, px, selectedId, dragged }: Props) {
  let draggedGlyph: ReactNode = null;
  return (
    <g className="bed-slots">
      {beds.map((bed) => {
        if (!bed.grid) return null;
        const onBed = used.get(bed.id);
        const selected = bed.id === selectedId;
        if (!selected && !onBed?.size) return null;
        const r = Math.max(slotRadius(bed.grid), 4 * px);
        return (
          <g key={bed.id} transform={`translate(${bed.position.x} ${bed.position.y}) rotate(${bed.rotation})`}>
            {slotPositions(bed.grid).map((s, index) => {
              const planting = onBed?.get(index);
              if (planting && dragged?.plantingId === planting.id && dragged.slot === index) {
                draggedGlyph = <VegetableGlyph icon={iconOf(catalog, planting)} cx={dragged.p.x} cy={dragged.p.y} r={r * 1.1} />;
                return selected ? <circle key={index} className="bed-slot" cx={s.x} cy={s.y} r={r} /> : null;
              }
              if (planting) {
                return (
                  <g key={index} transform={bed.rotation % 360 !== 0 ? `rotate(${-bed.rotation} ${s.x} ${s.y})` : undefined}>
                    <VegetableGlyph icon={iconOf(catalog, planting)} cx={s.x} cy={s.y} r={r * 1.1} />
                  </g>
                );
              }
              return selected ? <circle key={index} className="bed-slot" cx={s.x} cy={s.y} r={r} /> : null;
            })}
          </g>
        );
      })}
      {draggedGlyph && <g className="bed-slots__dragged">{draggedGlyph}</g>}
    </g>
  );
}
