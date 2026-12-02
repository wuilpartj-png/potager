import type { Plan } from '../../data/index.ts';
import { boundsOf, rectangleCorners, type Box, type Point } from '../../plan-engine/geometry.ts';

/** Everything drawn on the plan, to show it whole (the plan screen, the preview of the home screen). */
export function planBounds(plan: Plan): Box | null {
  const points: Point[] = [...(plan.terrain?.outline ?? [])];
  for (const g of plan.gardens) points.push(...rectangleCorners(g.position, g.width, g.length, g.rotation));
  for (const b of plan.beds) points.push(...rectangleCorners(b.position, b.width, b.length, b.rotation));
  for (const d of plan.decor) {
    const { shape, position } = d;
    if (shape.kind === 'circle') points.push(...rectangleCorners(position, shape.radius * 2, shape.radius * 2, 0));
    else if (shape.kind === 'rect') points.push(...rectangleCorners(position, shape.width, shape.height, d.rotation));
    else if (shape.kind === 'segment') points.push(position, { x: position.x + shape.end.x, y: position.y + shape.end.y });
    else points.push(position);
  }
  const background = plan.terrain?.background;
  if (!points.length && background) {
    const w = background.width / background.pixelsPerMeter;
    const h = background.height / background.pixelsPerMeter;
    points.push(...rectangleCorners({ x: background.x + w / 2, y: background.y + h / 2 }, w, h, 0));
  }
  return boundsOf(points);
}
