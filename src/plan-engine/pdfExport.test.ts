import { describe, expect, it } from 'vitest';
import { pdfLayout, printPixel } from './pdfExport.ts';

const garden = { x: 0, y: 0, w: 40, h: 25 };

describe('PDF layout', () => {
  it('chooses the largest usual scale that fits the page', () => {
    const layout = pdfLayout(garden, { format: 'A3', orientation: 'paysage', scale: 'fit' });
    expect(layout.page).toEqual([420, 297]);
    expect(layout.ratio).toBe(150); // 1/126 needed: the next usual scale
    expect(layout.box.w * layout.mmPerMeter).toBeLessThanOrEqual(layout.area.width);
    expect(layout.error).toBeNull();
  });

  it('says when the plan does not fit at the chosen scale', () => {
    const layout = pdfLayout(garden, { format: 'A4', orientation: 'portrait', scale: 100 });
    expect(layout.page).toEqual([210, 297]);
    expect(layout.error).toMatch(/^À l'échelle 1\/100, le plan mesure \d+ × \d+ mm/);
    expect(pdfLayout(garden, { format: 'A4', orientation: 'paysage', scale: 250 }).error).toBeNull();
  });

  it('prints a screen pixel as a quarter of a millimeter', () => {
    const layout = pdfLayout(garden, { format: 'A4', orientation: 'paysage', scale: 200 });
    expect(printPixel(layout) * layout.mmPerMeter).toBeCloseTo(0.25);
  });
});
