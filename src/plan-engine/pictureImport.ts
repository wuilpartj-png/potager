/**
 * Reads a capture (picture or PDF) to put it under the plan, from "Plan du verger".
 * The result is always a JPEG of at most MAX_SIDE pixels: light enough for the Drive folder.
 * pdf.js is bundled with the app (no CDN) and only loaded when a PDF is opened.
 */

export interface Picture {
  blob: Blob;
  width: number;
  height: number;
}

/** Asks which page to use when the PDF has several; null cancels. */
export type ChoosePage = (pageCount: number) => Promise<number | null>;

export class PictureError extends Error {
  override readonly name = 'PictureError';
}

const MAX_SIDE = 4000;
const JPEG_QUALITY = 0.85;

export function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export async function readPicture(file: File, choosePage: ChoosePage): Promise<Picture | null> {
  if (isPdf(file)) return readPdf(file, choosePage);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PictureError("Ce fichier n'est pas une image lisible. Choisis une capture en JPG ou PNG, ou un PDF.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = whiteCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toJpeg(canvas);
}

async function readPdf(file: File, choosePage: ChoosePage): Promise<Picture | null> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  let pdf;
  try {
    pdf = await task.promise;
  } catch {
    void task.destroy();
    throw new PictureError("Ce PDF n'a pas pu être lu.");
  }
  try {
    const number = pdf.numPages > 1 ? await choosePage(pdf.numPages) : 1;
    if (number === null) return null;
    const page = await pdf.getPage(Math.min(pdf.numPages, Math.max(1, Math.round(number))));
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(6, MAX_SIDE / Math.max(base.width, base.height)) });
    const canvas = whiteCanvas(Math.round(viewport.width), Math.round(viewport.height));
    await page.render({ canvas, viewport }).promise;
    return toJpeg(canvas);
  } finally {
    void task.destroy();
  }
}

function whiteCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff'; // paper behind transparent pictures (not an interface color)
  context.fillRect(0, 0, width, height);
  return canvas;
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Picture> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve({ blob, width: canvas.width, height: canvas.height })
          : reject(new PictureError("L'image n'a pas pu être préparée.")),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}
