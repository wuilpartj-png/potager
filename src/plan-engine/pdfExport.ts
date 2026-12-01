import type { Box } from './geometry.ts';

/**
 * PDF export of a plan, from "Plan du verger": vector drawing (svg2pdf.js) on an A4 or A3 page,
 * at a true scale, with a title block, north arrow and scale bar (jsPDF).
 * The libraries are bundled with the app (no CDN) and only loaded when exporting.
 */

export type PaperFormat = 'A4' | 'A3';
export type Orientation = 'paysage' | 'portrait';

export interface PdfOptions {
  format: PaperFormat;
  orientation: Orientation;
  /** "fit": the largest usual scale that fits; else 1/n. */
  scale: 'fit' | number;
}

export interface PdfLayout {
  /** Page size, mm. */
  page: [number, number];
  margin: number;
  /** Height of the title block, mm. */
  blockHeight: number;
  /** Drawing area, mm. */
  area: { width: number; height: number };
  /** Part of the plan printed, meters. */
  box: Box;
  /** Scale denominator: 1/ratio. */
  ratio: number;
  /** Millimeters on paper per meter on the ground. */
  mmPerMeter: number;
  /** Message when the plan does not fit at the chosen scale. */
  error: string | null;
}

const USUAL_RATIOS = [50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 2000, 2500, 5000];
const MARGIN = 10;
const BLOCK_HEIGHT = 38;

export function pdfLayout(plan: Box, options: PdfOptions): PdfLayout {
  let page: [number, number] = options.format === 'A3' ? [420, 297] : [297, 210];
  if (options.orientation === 'portrait') page = [page[1], page[0]];
  const area = { width: page[0] - 2 * MARGIN - 6, height: page[1] - 2 * MARGIN - BLOCK_HEIGHT - 6 };
  const pad = Math.max(plan.w, plan.h) * 0.03 + 1;
  const box = { x: plan.x - pad, y: plan.y - pad, w: plan.w + 2 * pad, h: plan.h + 2 * pad };

  let ratio: number;
  let error: string | null = null;
  if (options.scale === 'fit') {
    const exact = 1000 / Math.min(area.width / box.w, area.height / box.h);
    ratio = USUAL_RATIOS.find((r) => r >= exact - 0.01) ?? Math.ceil(exact / 500) * 500;
  } else {
    ratio = options.scale;
    const mm = 1000 / ratio;
    if (box.w * mm > area.width + 0.5 || box.h * mm > area.height + 0.5) {
      error =
        `À l'échelle 1/${ratio}, le plan mesure ${Math.round(box.w * mm)} × ${Math.round(box.h * mm)} mm : ` +
        `il dépasse la page ${options.format} ${options.orientation} (${Math.round(area.width)} × ${Math.round(area.height)} mm). ` +
        'Choisis « Ajuster à la page », une échelle plus petite ou le format A3.';
    }
  }
  return { page, margin: MARGIN, blockHeight: BLOCK_HEIGHT, area, box, ratio, mmPerMeter: 1000 / ratio, error };
}

/** Meters per "screen pixel" for a drawing printed with this layout: 1 px = 0,25 mm on paper. */
export function printPixel(layout: PdfLayout): number {
  return 0.25 / layout.mmPerMeter;
}

/** Presentation properties copied from the screen styles (svg2pdf.js reads attributes, not CSS). */
const PROPERTIES = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-opacity',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linejoin',
  'stroke-linecap',
  'opacity',
  'font-weight',
  'font-style',
  'display',
  'visibility',
] as const;

/**
 * A copy of a drawn SVG that a PDF can take: the styles of the screen (CSS, variables) written
 * as attributes, strokes of a fixed screen size turned into meters, elements marked
 * data-print="hide" removed.
 */
export function printableSvg(source: SVGSVGElement, box: Box, px: number): SVGSVGElement {
  const copy = source.cloneNode(true) as SVGSVGElement;
  const from = [source, ...source.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((element, i) => {
    const target = to[i] as Element;
    const style = getComputedStyle(element);
    for (const property of PROPERTIES) {
      let value = style.getPropertyValue(property);
      if (!value) continue;
      if (property === 'stroke-width' && style.getPropertyValue('vector-effect') === 'non-scaling-stroke') {
        value = String(parseFloat(value) * px);
      }
      if (property === 'stroke-dasharray' && value !== 'none' && style.getPropertyValue('vector-effect') === 'non-scaling-stroke') {
        value = value
          .split(/[ ,]+/)
          .map((v) => String(parseFloat(v) * px))
          .join(' ');
      }
      target.setAttribute(property, value);
    }
    if (element.tagName.toLowerCase() === 'text') {
      // No white outline on paper, and an explicit baseline (svg2pdf.js reads few text properties).
      target.setAttribute('stroke', 'none');
      target.setAttribute('font-family', 'helvetica'); // a font of the PDF itself (Nunito is not embedded)
      // The PDF fonts only have "normal" and "bold": svg2pdf.js falls back to Times for 600 or 800.
      target.setAttribute('font-weight', parseInt(style.getPropertyValue('font-weight'), 10) >= 600 ? 'bold' : 'normal');
      if (target.getAttribute('dominant-baseline') === 'central') {
        target.removeAttribute('dominant-baseline');
        target.setAttribute('dy', '0.35em');
      }
    }
    target.removeAttribute('class');
    target.removeAttribute('style');
    target.removeAttribute('vector-effect');
  });
  copy.querySelectorAll('[data-print="hide"]').forEach((element) => element.remove());
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
  return copy;
}

export interface TitleBlock {
  title: string;
  subtitle: string;
  /** Short lines of the legend (left column). */
  legend: string[];
  /** Degrees, clockwise. */
  northAngle: number;
}

/** Builds the PDF: drawing at scale, then the title block. */
export async function makePlanPdf(svg: SVGSVGElement, layout: PdfLayout, block: TitleBlock, options: PdfOptions): Promise<Blob> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  const [W, H] = layout.page;
  const m = layout.margin;
  const doc = new jsPDF({ orientation: W > H ? 'landscape' : 'portrait', unit: 'mm', format: [W, H] });
  const drawingHeight = H - 2 * m - layout.blockHeight;
  doc.setLineWidth(0.35);
  doc.rect(m, m, W - 2 * m, drawingHeight);
  doc.rect(m, m + drawingHeight, W - 2 * m, layout.blockHeight);

  // The SVG has to be in the page to be measured by svg2pdf.js.
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-10000px;top:0';
  host.appendChild(svg);
  document.body.appendChild(host);
  const width = layout.box.w * layout.mmPerMeter;
  const height = layout.box.h * layout.mmPerMeter;
  try {
    await svg2pdf(svg, doc, { x: m + (W - 2 * m - width) / 2, y: m + (drawingHeight - height) / 2, width, height });
  } finally {
    host.remove();
  }

  // Title block: title and legend | north and scale.
  const y0 = m + drawingHeight;
  const right = W - m - 62;
  doc.setLineWidth(0.25);
  doc.line(right, y0, right, y0 + layout.blockHeight);
  doc.setTextColor(0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(doc.splitTextToSize(block.title, right - m - 6), m + 3, y0 + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${block.subtitle} · ${new Date().toLocaleDateString('fr-BE')}`, m + 3, y0 + 13);
  doc.setFontSize(7.5);
  block.legend.slice(0, 5).forEach((line, i) => {
    doc.text(doc.splitTextToSize(line, right - m - 6)[0] as string, m + 3, y0 + 19 + i * 3.8);
  });

  const nx = right + 9;
  const ny = y0 + 15;
  const angle = (block.northAngle * Math.PI) / 180;
  const at = (x: number, y: number): [number, number] => [nx + x * Math.cos(angle) - y * Math.sin(angle), ny + x * Math.sin(angle) + y * Math.cos(angle)];
  const tip = at(0, -8);
  const left = at(-4, 7);
  const rightPoint = at(4, 7);
  const mid = at(0, 4);
  doc.setFillColor('#000000');
  doc.triangle(...tip, ...rightPoint, ...mid, 'F');
  doc.setFillColor('#ffffff');
  doc.setLineWidth(0.3);
  doc.triangle(...tip, ...left, ...mid, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  const n = at(0, 11.5);
  doc.text('N', n[0], n[1] + 1.2, { align: 'center' });

  doc.setFontSize(11);
  doc.text(`Échelle 1/${layout.ratio}`, right + 20, y0 + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Format ${options.format} ${options.orientation}`, right + 20, y0 + 13.5);
  const length = [1, 2, 5, 10, 20, 50, 100].find((v) => v * layout.mmPerMeter >= 18 && v * layout.mmPerMeter <= 36) ?? 10;
  const barWidth = length * layout.mmPerMeter;
  const bx = right + 20;
  const by = y0 + 22;
  doc.setLineWidth(0.25);
  doc.setFillColor('#000000');
  doc.rect(bx, by, barWidth / 2, 1.8, 'FD');
  doc.setFillColor('#ffffff');
  doc.rect(bx + barWidth / 2, by, barWidth / 2, 1.8, 'FD');
  doc.setFontSize(7);
  doc.text('0', bx, by - 1, { align: 'center' });
  doc.text(`${length} m`, bx + barWidth, by - 1, { align: 'center' });
  doc.setFontSize(6.5);
  doc.text('Imprimer à 100 % (taille réelle)', bx, by + 6);

  return doc.output('blob');
}
