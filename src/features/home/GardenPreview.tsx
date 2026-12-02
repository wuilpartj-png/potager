import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { Plan } from '../../data/index.ts';
import type { CropInPlace } from '../../domain/home.ts';
import type { BedShare, Id } from '../../domain/model.ts';
import { planBounds } from '../plan/planBounds.ts';
import { PlanDrawing } from '../plan/PlanDrawing.tsx';
import '../plan/plan.css';

/** Part of the bed's length drawn for each share (R8). */
const SHARE_PART: Record<BedShare, number> = { whole: 1, half: 1 / 2, third: 1 / 3, quarter: 1 / 4 };

/** Room around the drawing, in meters. */
const MARGIN = 1;

/**
 * Accueil › "En place": the plan in small, without its background picture. A bed with crops in
 * place shows them in the colour of their family, with plants drawn from above (DESIGN.md › Plan du
 * jardin, point 5) and its code on a white label: the state never rests on the colour alone.
 */
export function GardenPreview({ plan, byBed }: { plan: Plan; byBed: Map<Id, CropInPlace[]> }) {
  const ref = useRef<SVGSVGElement>(null);
  const plantsId = `preview-plants-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [size, setSize] = useState({ width: 340, height: 0 });
  const bounds = planBounds(plan);
  const shown = bounds !== null && plan.beds.length > 0;
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [shown]);

  if (!bounds || !shown) {
    return <p className="hint">Dessine tes potagers et leurs planches sur le plan : ils apparaîtront ici.</p>;
  }
  const box = { x: bounds.x - MARGIN, y: bounds.y - MARGIN, w: bounds.w + 2 * MARGIN, h: bounds.h + 2 * MARGIN };
  // Meters per screen pixel: labels keep the same size on screen, whatever the size of the garden.
  // A tall garden is limited in height (max-height): the drawing is then narrower than the svg.
  const px = Math.max(box.w / size.width, size.height > 0 ? box.h / size.height : 0);

  return (
    <svg
      ref={ref}
      className="garden-preview"
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      role="img"
      aria-label={`Aperçu du potager : ${occupied(byBed.size, plan.beds.length)}, en couleur avec leur code.`}
    >
      <rect className="garden-preview__lawn" x={box.x} y={box.y} width={box.w} height={box.h} />
      <PlanDrawing
        plan={plan}
        ctx={{ px, view: box }}
        step="decor"
        background={null}
        backgroundUrl={null}
        backgroundMovable={false}
        draft={[]}
        hover={null}
        editable={false}
        selectedCorner={null}
        selectedDecor={null}
      />
      <defs>
        <pattern id={plantsId} patternUnits="userSpaceOnUse" width={7 * px} height={7 * px}>
          <circle className="garden-preview__plant" cx={3.5 * px} cy={3.5 * px} r={2 * px} />
        </pattern>
      </defs>
      {plan.beds.map((bed) => {
        const crops = byBed.get(bed.id);
        if (!crops) return null;
        const { width: w, length: l } = bed;
        const parts = crops.map((c) => SHARE_PART[c.planting.share]);
        const scale = Math.min(1, 1 / parts.reduce((sum, p) => sum + p, 0));
        const fontSize = Math.min(12 * px, w * 0.45);
        const labelWidth = bed.code.length * fontSize * 0.75 + 10 * px;
        const labelHeight = fontSize + 6 * px;
        let y = -l / 2;
        return (
          <g key={bed.id} transform={`translate(${bed.position.x} ${bed.position.y}) rotate(${bed.rotation})`}>
            {crops.map((crop, i) => {
              const h = l * parts[i]! * scale;
              const strip = (
                <g key={crop.planting.id} className={`family family--${crop.family?.colorKey ?? 'unknown'}`}>
                  <rect className="garden-preview__crop" x={-w / 2} y={y} width={w} height={h} />
                  <rect className="garden-preview__plants" x={-w / 2} y={y} width={w} height={h} fill={`url(#${plantsId})`} />
                </g>
              );
              y += h;
              return strip;
            })}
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
          </g>
        );
      })}
    </svg>
  );
}

/** "2 planches occupées sur 6", "1 planche occupée sur 4". */
function occupied(count: number, total: number): string {
  return `${count} ${count > 1 ? 'planches occupées' : 'planche occupée'} sur ${total}`;
}
