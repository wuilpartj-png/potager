import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  addBed,
  addDecor,
  addGarden,
  archiveBed,
  changeTerrain,
  cutGarden,
  removeGarden,
  updateBed,
  updateGarden,
  importBackground,
  removeDecor,
  updateDecor,
  planHistory,
  useBackgroundPicture,
  usePlan,
  usePlanHistory,
  type Plan,
} from '../../data/index.ts';
import { decorType, newDecor, newDimension, newText } from '../../domain/decor.ts';
import { newGarden, newLoneBed } from '../../domain/beds.ts';
import type { Bed, DecorItem, Garden, PlanBackground } from '../../domain/model.ts';
import { alignReference, calibrate, fitImage, worldToImage } from '../../plan-engine/background.ts';
import {
  boundsOf,
  cornerName,
  distance,
  rectangleCorners,
  setSideLength,
  snap,
  snapToPoints,
  type Box,
  type Point,
} from '../../plan-engine/geometry.ts';
import { PlanCanvas, type DragHandler, type PlanCanvasHandle } from '../../plan-engine/PlanCanvas.tsx';
import { makePlanPdf, pdfLayout, printableSvg, printPixel, type PdfLayout } from '../../plan-engine/pdfExport.ts';
import { PictureError, readPicture } from '../../plan-engine/pictureImport.ts';
import { downloadFile, fileSlug } from '../../ui/download.ts';
import { Banner, type BannerTone } from '../../ui/Banner.tsx';
import { formatMeters, parseDecimal } from '../../ui/format.ts';
import { PromptDialog } from '../../ui/PromptDialog.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { BedPanel } from './BedPanel.tsx';
import { CultivateView } from './CultivateView.tsx';
import { DECOR_DRAG_TYPE, DecorLibrary, placeLabel, type PlaceKind } from './DecorLibrary.tsx';
import { GardenPanel } from './GardenPanel.tsx';
import { DecorPanel } from './DecorPanel.tsx';
import { ExportDialog, type ExportChoice } from './ExportDialog.tsx';
import { OutlinePanel } from './OutlinePanel.tsx';
import { PlanDrawing } from './PlanDrawing.tsx';
import { TerrainPanel } from './TerrainPanel.tsx';
import './plan.css';

type Mode = 'amenager' | 'cultiver';
type Step = 'terrain' | 'decor';
type Tool = 'select' | 'reference' | 'outline' | 'dimension' | 'text' | 'place';

/** Corners of the outline are placed to the 10 cm: precise enough on a capture. */
const OUTLINE_STEP = 0.1;

/**
 * "Mon jardin" (mockup: Terrain, Amenager, StyleC). Mode and step are in the address: #/plan?etape=decor,
 * #/plan?mode=cultiver, and #/plan?mode=cultiver&lot=<id> to place a sowing batch.
 */
export function PlanPage() {
  usePageTitle('Plan');
  const plan = usePlan();
  const history = usePlanHistory();
  const [params, setParams] = useSearchParams();
  const canvas = useRef<PlanCanvasHandle>(null);

  const [tool, setTool] = useState<Tool>('select');
  const [draft, setDraft] = useState<Point[]>([]);
  const [hover, setHover] = useState<Point | null>(null);
  const [preview, setPreview] = useState<PlanBackground | null>(null);
  const [outlinePreview, setOutlinePreview] = useState<Point[] | null>(null);
  const [selectedCorner, setSelectedCorner] = useState<number | null>(null);
  const [selectedDecor, setSelectedDecor] = useState<string | null>(null);
  const [movingDecor, setMovingDecor] = useState<DecorItem | null>(null);
  const [movingGarden, setMovingGarden] = useState<Garden | null>(null);
  const [movingBed, setMovingBed] = useState<Bed | null>(null);
  const [placing, setPlacing] = useState<PlaceKind | null>(null);
  const [askText, setAskText] = useState<Point | null>(null);
  const [moveBackground, setMoveBackground] = useState(false);
  const [askLength, setAskLength] = useState<{ a: Point; b: Point } | null>(null);
  const [editLength, setEditLength] = useState(false);
  const [askSide, setAskSide] = useState<number | null>(null);
  const [askPage, setAskPage] = useState<{ count: number; resolve: (page: number | null) => void } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: BannerTone; text: string } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportJob, setExportJob] = useState<{ choice: ExportChoice; layout: PdfLayout; backgroundUrl: string | null } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [addRequest, setAddRequest] = useState(0);
  const printRef = useRef<SVGSVGElement>(null);

  const mode: Mode = params.get('mode') === 'cultiver' ? 'cultiver' : 'amenager';
  const step: Step = params.get('etape') === 'decor' ? 'decor' : 'terrain';
  const box = useMemo(() => (plan ? planBounds(plan) : null), [plan]);
  const stored = plan?.terrain?.background ?? null;
  const background = preview ?? stored;
  const backgroundUrl = useBackgroundPicture(stored?.file);
  const outline = plan?.terrain?.outline ?? [];

  // Keys while drawing: Escape stops, Enter closes the outline, Backspace removes the last point.
  useEffect(() => {
    if (tool === 'select') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === 'Escape') choose('select');
      else if (event.key === 'Enter' && tool === 'outline') finishOutline(draft);
      else if (event.key === 'Backspace' && draft.length) {
        event.preventDefault();
        setDraft(draft.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Delete removes the selected object of the decor.
  useEffect(() => {
    if (!selectedDecor || step !== 'decor') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        removeSelected(selectedDecor);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDecor, step]);

  // PDF: once the plan is drawn off screen for print, turn it into a PDF.
  useEffect(() => {
    if (!exportJob || !plan) return;
    const svg = printRef.current;
    if (!svg) return;
    const { choice, layout } = exportJob;
    let alive = true;
    const px = printPixel(layout);
    makePlanPdf(printableSvg(svg, layout.box, px), layout, { title: choice.title, subtitle: 'Mon potager', legend: legendOf(plan), northAngle: plan.terrain?.northAngle ?? 0 }, choice.options)
      .then((blob) => {
        if (!alive) return;
        downloadFile(`${fileSlug(choice.title)}-${choice.options.format}.pdf`, blob);
        setExportOpen(false);
      })
      .catch(() => alive && setExportError("Le PDF n'a pas pu être créé. Réessaie, ou essaie sans la capture en fond."))
      .finally(() => alive && setExportJob(null));
    return () => {
      alive = false;
    };
  }, [exportJob]); // once per export

  async function startExport(choice: ExportChoice) {
    if (!box) return;
    setExportError(null);
    const layout = pdfLayout(box, choice.options);
    if (layout.error) return setExportError(layout.error);
    const url = choice.withBackground && backgroundUrl ? await toDataUrl(backgroundUrl) : null;
    setExportJob({ choice, layout, backgroundUrl: url });
  }

  function go(next: { mode?: Mode; step?: Step }) {
    const m = next.mode ?? mode;
    const s = next.step ?? step;
    const search: Record<string, string> = {};
    if (m === 'cultiver') search.mode = m;
    if (s === 'decor') search.etape = s;
    setParams(search, { replace: true });
    choose('select');
    setSelectedDecor(null);
  }

  function choose(next: Tool) {
    setTool(next);
    setDraft([]);
    setHover(null);
    setSelectedCorner(null);
    if (next !== 'select') setSelectedDecor(null);
    if (next !== 'place') setPlacing(null);
  }

  /** Places a new object and selects it. */
  function place(item: Omit<DecorItem, 'updatedAt'>) {
    void addDecor(item).then(() => setSelectedDecor(item.id));
    choose('select');
  }

  /** Places an item of the library (object, garden, lone bed) on a point of the plan. */
  function placeKind(kind: PlaceKind, p: Point) {
    if (!plan) return;
    const at = { x: snap(p.x, 0.1), y: snap(p.y, 0.1) };
    if (kind === 'garden') {
      const garden = newGarden(plan.gardens, at);
      void addGarden(garden).then(() => setSelectedDecor(garden.id));
      choose('select');
    } else if (kind === 'bed') {
      const bed = newLoneBed(plan.beds, at);
      void addBed(bed).then(() => setSelectedDecor(bed.id));
      choose('select');
    } else if (decorType(kind)) {
      place(newDecor(kind, at));
    }
  }

  /** Removes the selected object or garden; a bed is archived (R5). Everything can be undone. */
  function removeSelected(id: string) {
    if (plan?.decor.some((d) => d.id === id)) void removeDecor(id);
    else if (plan?.gardens.some((g) => g.id === id)) void removeGarden(id);
    else if (plan?.beds.some((b) => b.id === id)) void archiveBed(id);
    setSelectedDecor(null);
  }

  /** Points a dimension can hook onto: corners of the land and of the objects. */
  function snapPoint(p: Point): Point {
    if (!plan) return p;
    const candidates: Point[] = [...outline];
    for (const d of plan.decor) {
      if (d.shape.kind === 'segment') candidates.push(d.position, { x: d.position.x + d.shape.end.x, y: d.position.y + d.shape.end.y });
      else if (d.shape.kind === 'rect') candidates.push(d.position, ...rectangleCorners(d.position, d.shape.width, d.shape.height, d.rotation));
      else candidates.push(d.position);
    }
    for (const g of plan.gardens) candidates.push(...rectangleCorners(g.position, g.width, g.length, g.rotation));
    return snapToPoints(p, candidates, 12 * (canvas.current?.px() ?? 0.05), 0.1);
  }

  /** Step 2, selection tool: pick an object, move it, or move a dimension aside. */
  function pressDecor(p: Point, handle: string): DragHandler | null {
    const shift = (q: Point, from: Point) => ({ x: snap(from.x + q.x - p.x, 0.1), y: snap(from.y + q.y - p.y, 0.1) });
    if (handle.startsWith('garden-')) {
      const garden = plan?.gardens.find((g) => g.id === handle.slice('garden-'.length));
      if (!garden) return null;
      setSelectedDecor(garden.id);
      const moved = (q: Point) => ({ ...garden, position: shift(q, garden.position) });
      return {
        move: (q) => setMovingGarden(moved(q)),
        end: (q, didMove) => {
          if (didMove) void updateGarden(garden.id, () => moved(q)).finally(() => setMovingGarden(null));
        },
      };
    }
    if (handle.startsWith('bed-')) {
      const bed = plan?.beds.find((b) => b.id === handle.slice('bed-'.length));
      if (!bed) return null;
      setSelectedDecor(bed.id);
      const moved = (q: Point) => ({ ...bed, position: shift(q, bed.position) });
      return {
        move: (q) => setMovingBed(moved(q)),
        end: (q, didMove) => {
          if (didMove) void updateBed(bed.id, () => moved(q)).finally(() => setMovingBed(null));
        },
      };
    }
    const item = handle.startsWith('decor-') ? plan?.decor.find((d) => d.id === handle.slice('decor-'.length)) : undefined;
    if (!item) {
      setSelectedDecor(null);
      return null;
    }
    setSelectedDecor(item.id);
    let moved: (q: Point) => DecorItem;
    if (item.shape.kind === 'segment') {
      const { end } = item.shape;
      const length = Math.hypot(end.x, end.y) || 1;
      const normal = { x: -end.y / length, y: end.x / length };
      moved = (q) => ({
        ...item,
        shape: { kind: 'segment', end, offset: snap((q.x - item.position.x) * normal.x + (q.y - item.position.y) * normal.y, 0.1) },
      });
    } else {
      moved = (q) => ({ ...item, position: { x: snap(item.position.x + q.x - p.x, 0.1), y: snap(item.position.y + q.y - p.y, 0.1) } });
    }
    return {
      move: (q) => setMovingDecor(moved(q)),
      end: (q, didMove) => {
        if (!didMove) return;
        const next = moved(q);
        void updateDecor(item.id, () => next).finally(() => setMovingDecor(null));
      },
    };
  }

  const changeBackground = (update: (b: PlanBackground) => PlanBackground) =>
    changeTerrain((t) => (t.background ? { ...t, background: update(t.background) } : t)).finally(() => setPreview(null));

  const changeOutline = (update: (points: Point[]) => Point[]) =>
    changeTerrain((t) => ({ ...t, outline: update(t.outline) })).finally(() => setOutlinePreview(null));

  async function onImport(file: File) {
    setMessage(null);
    setBusy(true);
    try {
      const picture = await readPicture(file, (count) => new Promise((resolve) => setAskPage({ count, resolve })));
      if (!picture) return;
      const view = canvas.current?.view() ?? { x: 0, y: 0, w: 50, h: 35 };
      const { inFolder } = await importBackground(picture, fitImage(picture.width, picture.height, view));
      setMessage({
        tone: inFolder ? 'ok' : 'warn',
        text: inFolder
          ? 'Capture importée. Trace maintenant la ligne de référence.'
          : "Capture importée, gardée dans ce navigateur. Elle ira dans le dossier Potager quand tu l'auras choisi.",
      });
      choose('reference');
    } catch (error) {
      setMessage({ tone: 'alert', text: error instanceof PictureError ? error.message : "Cette capture n'a pas pu être importée." });
    } finally {
      setBusy(false);
    }
  }

  function onPress(p: Point, event: React.PointerEvent<SVGSVGElement>): DragHandler | null {
    if (tool !== 'select') return null;
    const handle = (event.target as Element).closest('[data-handle]')?.getAttribute('data-handle') ?? '';
    if (step === 'decor') return pressDecor(p, handle);
    const [kind, index] = handle.split('-') as [string, string | undefined];

    if (kind === 'corner') {
      const i = Number(index);
      const at = (q: Point) => outline.map((c, j) => (j === i ? { x: snap(q.x, OUTLINE_STEP), y: snap(q.y, OUTLINE_STEP) } : c));
      setSelectedCorner(i);
      return {
        move: (q) => setOutlinePreview(at(q)),
        end: (q, moved) => {
          if (moved) void changeOutline(() => at(q));
        },
      };
    }
    if (kind === 'side') {
      const i = Number(index);
      return { move: () => {}, end: (_q, moved) => !moved && setAskSide(i) };
    }
    if (stored?.reference && (handle === 'ref-a' || handle === 'ref-b')) {
      const reference = stored.reference;
      const key = handle === 'ref-a' ? 'a' : 'b';
      const moved = (q: Point) => ({ ...reference, [key]: worldToImage(stored, q) });
      return {
        move: (q) => setPreview({ ...stored, reference: moved(q) }),
        end: (q, didMove) => {
          if (!didMove) return setPreview(null);
          void changeBackground((b) => calibrate({ ...b, reference: moved(q) }, moved(q)));
        },
      };
    }
    if (stored && moveBackground && handle === 'background') {
      const shift = (q: Point) => ({ x: stored.x + q.x - p.x, y: stored.y + q.y - p.y });
      return {
        move: (q) => setPreview({ ...stored, ...shift(q) }),
        end: (q, didMove) => {
          if (!didMove) return setPreview(null);
          void changeBackground((b) => ({ ...b, ...shift(q) }));
        },
      };
    }
    setSelectedCorner(null);
    return null;
  }

  function onClickPoint(p: Point) {
    if (tool === 'place' && placing) {
      placeKind(placing, p);
    } else if (tool === 'text') {
      setAskText({ x: snap(p.x, 0.1), y: snap(p.y, 0.1) });
    } else if (tool === 'dimension') {
      const q = snapPoint(p);
      if (!draft.length) return setDraft([q]);
      if (distance(q, draft[0]!) > 0.01) place(newDimension(draft[0]!, q));
      else setDraft([]);
    } else if (tool === 'reference') {
      const next = [...draft, p];
      if (next.length < 2) return setDraft(next);
      setDraft([]);
      setAskLength({ a: next[0]!, b: next[1]! });
    } else if (tool === 'outline') {
      const q = { x: snap(p.x, OUTLINE_STEP), y: snap(p.y, OUTLINE_STEP) };
      const px = canvas.current?.px() ?? 0.05;
      if (draft.length >= 3 && distance(q, draft[0]!) < 14 * px) return finishOutline(draft);
      if (draft.length && distance(q, draft[draft.length - 1]!) < 1e-6) return; // second click of a double click
      setDraft([...draft, q]);
    }
  }

  function finishOutline(points: Point[]) {
    if (points.length < 3) return;
    void changeOutline(() => points);
    choose('select');
  }

  function submitLength(text: string): string | null {
    const length = parseDecimal(text);
    if (!length || length <= 0) return 'Tape une longueur en mètres, par exemple 6,40.';
    if (askLength && stored) {
      const reference = { a: worldToImage(stored, askLength.a), b: worldToImage(stored, askLength.b), length };
      void changeBackground((b) => calibrate({ ...b, reference }, reference));
    } else if (editLength && stored?.reference) {
      const reference = { ...stored.reference, length };
      void changeBackground((b) => calibrate({ ...b, reference }, reference));
    }
    setAskLength(null);
    setEditLength(false);
    choose('select');
    return null;
  }

  const hint = hintFor(tool, draft.length, step, outline.length >= 3, placing);
  const selected = step === 'decor' && selectedDecor ? plan?.decor.find((d) => d.id === selectedDecor) : undefined;
  const selectedGarden = step === 'decor' && selectedDecor ? plan?.gardens.find((g) => g.id === selectedDecor) : undefined;
  const selectedBed = step === 'decor' && selectedDecor ? plan?.beds.find((b) => b.id === selectedDecor) : undefined;

  return (
    <div className="plan-page">
      <div className="plan-page__head">
        <h1 tabIndex={-1}>Mon jardin</h1>
        <div className="segmented" role="group" aria-label="Mode du plan">
          <button type="button" aria-pressed={mode === 'amenager'} onClick={() => go({ mode: 'amenager' })}>
            Aménager
          </button>
          <button type="button" aria-pressed={mode === 'cultiver'} onClick={() => go({ mode: 'cultiver' })}>
            Cultiver
          </button>
        </div>
        {mode === 'amenager' && (
          <ol className="plan-steps" aria-label="Étapes de l'aménagement">
            <li>
              <button type="button" aria-current={step === 'terrain' ? 'step' : undefined} onClick={() => go({ step: 'terrain' })}>
                <span className="plan-steps__number">1</span> Terrain
              </button>
            </li>
            <li>
              <button type="button" aria-current={step === 'decor' ? 'step' : undefined} onClick={() => go({ step: 'decor' })}>
                <span className="plan-steps__number">2</span> Potagers, arbres et décor
              </button>
            </li>
          </ol>
        )}
        {mode === 'cultiver' && (
          <button type="button" className="button button--accent plan-page__add" onClick={() => setAddRequest((n) => n + 1)}>
            Ajouter une culture
          </button>
        )}
      </div>

      {!plan ? (
        <p className="hint">Chargement du plan…</p>
      ) : mode === 'cultiver' ? (
        <CultivateView
          plan={plan}
          box={box}
          background={stored}
          backgroundUrl={backgroundUrl}
          addRequest={addRequest}
          batchId={params.get('lot')}
          onBatchTaken={() => setParams({ mode: 'cultiver' }, { replace: true })}
        />
      ) : (
        <div className={step === 'decor' ? 'plan-layout plan-layout--decor' : 'plan-layout'}>
          <div className="plan-left">
          <div className="plan-tools" role="toolbar" aria-label="Outils du plan" aria-orientation="vertical">
            <button type="button" className="plan-tool" aria-pressed={tool === 'select'} onClick={() => choose('select')}>
              Sélection
            </button>
            {step === 'decor' && (
              <>
                <button type="button" className="plan-tool" aria-pressed={tool === 'dimension'} onClick={() => choose('dimension')}>
                  Cote
                </button>
                <button type="button" className="plan-tool" aria-pressed={tool === 'text'} onClick={() => choose('text')}>
                  Texte
                </button>
              </>
            )}
            {step === 'terrain' && (
              <>
                <button type="button" className="plan-tool" aria-pressed={tool === 'outline'} onClick={() => choose('outline')}>
                  Contour
                </button>
                <button
                  type="button"
                  className="plan-tool"
                  aria-pressed={tool === 'reference'}
                  disabled={!stored}
                  title={stored ? undefined : "Importe d'abord une capture"}
                  onClick={() => choose('reference')}
                >
                  Référence
                </button>
              </>
            )}
            <hr />
            <button type="button" className="plan-tool" disabled={!history.canUndo} onClick={() => void planHistory.undo()}>
              Annuler
            </button>
            <button type="button" className="plan-tool" disabled={!history.canRedo} onClick={() => void planHistory.redo()}>
              Rétablir
            </button>
            <button type="button" className="plan-tool" onClick={() => canvas.current?.fit(box)}>
              Tout voir
            </button>
            <button
              type="button"
              className="plan-tool"
              onClick={() => {
                setExportError(null);
                setExportOpen(true);
              }}
            >
              Exporter en PDF
            </button>
          </div>
          {step === 'decor' && (
            <DecorLibrary
              placing={placing}
              onPlace={(kind) => {
                choose(kind ? 'place' : 'select');
                setPlacing(kind);
              }}
            />
          )}
          </div>

          <div className="plan-center">
            <div className="plan-hint" role="status">
              <p>
                {hint}
                {tool !== 'select' && ' Échap pour arrêter.'}
              </p>
              {tool === 'outline' && draft.length >= 3 && (
                <button type="button" className="button button--primary" onClick={() => finishOutline(draft)}>
                  Terminer
                </button>
              )}
            </div>
            <PlanCanvas
              handle={canvas}
              label="Plan du jardin"
              initialBox={box}
              northAngle={plan.terrain?.northAngle ?? 0}
              cursor={tool === 'select' ? undefined : 'crosshair'}
              onPress={onPress}
              onClickPoint={onClickPoint}
              onHover={tool === 'select' ? undefined : setHover}
              onDoubleClick={() => tool === 'outline' && finishOutline(draft)}
              dropTypes={step === 'decor' ? [DECOR_DRAG_TYPE] : []}
              onDropData={(_type, kind, p) => placeKind(kind as PlaceKind, p)}
            >
              {(ctx) => (
                <PlanDrawing
                  plan={plan}
                  ctx={ctx}
                  step={step}
                  movingDecor={movingDecor}
                  movingGarden={movingGarden}
                  movingBed={movingBed}
                  selectedDecor={selectedDecor}
                  outline={outlinePreview ?? undefined}
                  background={background}
                  backgroundUrl={backgroundUrl}
                  backgroundMovable={tool === 'select' && moveBackground}
                  draft={draft}
                  hover={hover}
                  editable={tool === 'select'}
                  selectedCorner={selectedCorner}
                />
              )}
            </PlanCanvas>
          </div>

          <aside className="plan-panel card" aria-label="Réglages de l'étape">
            {message && <Banner tone={message.tone}>{message.text}</Banner>}
            {step === 'terrain' ? (
              <>
                <TerrainPanel
                  terrain={plan.terrain}
                  busy={busy}
                  moveBackground={moveBackground}
                  onMoveBackground={setMoveBackground}
                  onImport={(file) => void onImport(file)}
                  onPreview={setPreview}
                  onChange={(update) => void changeBackground(update)}
                  onTraceReference={() => choose('reference')}
                  onEditReferenceLength={() => setEditLength(true)}
                  onAlignReference={(vertical) =>
                    void changeBackground((b) => (b.reference ? alignReference(b, b.reference, vertical) : b))
                  }
                />
                <OutlinePanel
                  outline={outline}
                  northAngle={plan.terrain?.northAngle ?? 0}
                  selectedCorner={selectedCorner}
                  onDraw={() => choose('outline')}
                  onSideLength={(side, length) => void changeOutline((points) => setSideLength(points, side, length))}
                  onAddCorner={(after) => {
                    void changeOutline((points) => {
                      const a = points[after]!;
                      const b = points[(after + 1) % points.length]!;
                      return [...points.slice(0, after + 1), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, ...points.slice(after + 1)];
                    });
                    setSelectedCorner(after + 1);
                  }}
                  onRemoveCorner={(corner) => {
                    void changeOutline((points) => points.filter((_, i) => i !== corner));
                    setSelectedCorner(null);
                  }}
                  onNorth={(degrees) => void changeTerrain((t) => ({ ...t, northAngle: degrees }))}
                  onNext={() => go({ step: 'decor' })}
                />
              </>
            ) : selectedGarden ? (
              <GardenPanel
                garden={selectedGarden}
                bedCount={plan.beds.filter((b) => b.gardenId === selectedGarden.id).length}
                onChange={(update) => void updateGarden(selectedGarden.id, update)}
                onCut={(layout) => void cutGarden(selectedGarden.id, layout)}
                onRemove={() => removeSelected(selectedGarden.id)}
              />
            ) : selectedBed ? (
              <BedPanel
                bed={selectedBed}
                gardenName={plan.gardens.find((g) => g.id === selectedBed.gardenId)?.name ?? null}
                otherCodes={plan.beds.filter((b) => b.id !== selectedBed.id).map((b) => b.code)}
                onChange={(update) => void updateBed(selectedBed.id, update)}
                onArchive={() => removeSelected(selectedBed.id)}
              />
            ) : selected ? (
              <DecorPanel
                item={selected}
                onChange={(update) => void updateDecor(selected.id, update)}
                onRemove={() => {
                  void removeDecor(selected.id);
                  setSelectedDecor(null);
                }}
              />
            ) : (
              <section className="plan-panel__section">
                <h2>Potagers, arbres et décor</h2>
                <p className="hint">
                  Glisse un objet de la liste sur le plan, ou clique-le puis clique sur le plan. Clique ensuite sur un objet pour
                  le régler ici : nom, taille, rotation.
                </p>
              </section>
            )}
          </aside>
        </div>
      )}

      <ExportDialog
        open={exportOpen}
        box={box}
        hasBackground={Boolean(stored && backgroundUrl)}
        busy={exportJob !== null}
        error={exportError}
        onExport={(choice) => void startExport(choice)}
        onCancel={() => setExportOpen(false)}
      />
      {exportJob && plan && (
        <svg ref={printRef} className="plan-print" aria-hidden="true" viewBox={`${exportJob.layout.box.x} ${exportJob.layout.box.y} ${exportJob.layout.box.w} ${exportJob.layout.box.h}`}>
          <PlanDrawing
            plan={plan}
            ctx={{ px: printPixel(exportJob.layout), view: exportJob.layout.box }}
            step="decor"
            print
            background={exportJob.backgroundUrl ? stored : null}
            backgroundUrl={exportJob.backgroundUrl}
            backgroundMovable={false}
            draft={[]}
            hover={null}
            editable={false}
            selectedCorner={null}
            selectedDecor={null}
          />
        </svg>
      )}
      <PromptDialog
        key="prompt-1"
        open={askLength !== null || editLength}
        title="Longueur de la référence"
        label="Vraie longueur de cette ligne"
        unit="m"
        initial={editLength && stored?.reference ? formatMeters(stored.reference.length) : ''}
        onSubmit={submitLength}
        onCancel={() => {
          setAskLength(null);
          setEditLength(false);
        }}
      />
      <PromptDialog
        key="prompt-2"
        open={askSide !== null}
        title={askSide !== null ? `Côté ${cornerName(askSide)} → ${cornerName((askSide + 1) % Math.max(outline.length, 1))}` : 'Côté'}
        label="Longueur mesurée"
        unit="m"
        initial={askSide !== null && outline.length ? formatMeters(distance(outline[askSide]!, outline[(askSide + 1) % outline.length]!)) : ''}
        onSubmit={(text) => {
          const length = parseDecimal(text);
          if (!length || length <= 0) return 'Tape une longueur en mètres, par exemple 13,10.';
          const side = askSide!;
          void changeOutline((points) => setSideLength(points, side, length));
          setAskSide(null);
          return null;
        }}
        onCancel={() => setAskSide(null)}
      />
      <PromptDialog
        key="prompt-3"
        open={askText !== null}
        title="Texte sur le plan"
        label="Texte à écrire"
        onSubmit={(text) => {
          const value = text.trim();
          if (!value) return 'Écris un texte, par exemple « Haie de charmes ».';
          if (askText) place(newText(value, askText));
          setAskText(null);
          return null;
        }}
        onCancel={() => {
          setAskText(null);
          choose('select');
        }}
      />
      <PromptDialog
        key="prompt-4"
        open={askPage !== null}
        title="Page du PDF"
        label={`Ce PDF a ${askPage?.count ?? 0} pages. Laquelle mettre sous le plan ?`}
        initial="1"
        onSubmit={(text) => {
          const page = parseDecimal(text);
          if (!page || page < 1 || page > (askPage?.count ?? 1)) return `Tape un numéro entre 1 et ${askPage?.count ?? 1}.`;
          askPage?.resolve(Math.round(page));
          setAskPage(null);
          return null;
        }}
        onCancel={() => {
          askPage?.resolve(null);
          setAskPage(null);
        }}
      />
    </div>
  );
}

function hintFor(tool: Tool, points: number, step: Step, hasOutline: boolean, placing: PlaceKind | null): string {
  if (tool === 'place' && placing) return `Clique sur le plan pour placer : ${placeLabel(placing).toLowerCase()}.`;
  if (tool === 'text') return 'Clique là où tu veux écrire un texte.';
  if (tool === 'dimension') {
    return points === 0
      ? "Clique le premier point de la cote. Elle s'accroche aux coins du terrain et des objets."
      : 'Clique le second point. Glisse ensuite la cote pour l’écarter.';
  }
  if (step === 'decor') {
    return 'Glisse un objet de la liste sur le plan. Clique un objet pour le régler, glisse-le pour le déplacer. Pour un potager, prends-le par son nom.';
  }
  if (tool === 'reference') {
    return points === 0
      ? "Clique le premier bout d'une longueur que tu connais sur la capture : le bord d'un potager, une façade."
      : 'Clique le second bout. Tu taperas ensuite sa vraie longueur.';
  }
  if (tool === 'outline') {
    if (points === 0) {
      return hasOutline
        ? 'Clique les coins du terrain dans l’ordre. Le contour actuel sera remplacé quand tu fermeras le nouveau.'
        : 'Clique les coins du terrain dans l’ordre, en suivant la capture.';
    }
    return points < 3
      ? 'Clique le coin suivant. Retour arrière enlève le dernier point.'
      : 'Clique le coin suivant, ou ferme sur le premier point, avec Entrée ou avec « Terminer ».';
  }
  if (step === 'terrain' && hasOutline) {
    return 'Clique une longueur bleue pour taper ta mesure. Glisse un coin pour le déplacer.';
  }
  return 'Glisse le plan pour te déplacer. Molette, pincement ou boutons + et − pour zoomer.';
}

/** Lines of the PDF legend: gardens and their beds. */
function legendOf(plan: Plan): string[] {
  const codes = (gardenId: string | null) =>
    plan.beds
      .filter((b) => b.gardenId === gardenId)
      .map((b) => b.code)
      .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
  const lines = plan.gardens.map((g) => {
    const list = codes(g.id);
    return list.length ? `${g.name} : planches ${list.join(', ')}` : g.name;
  });
  const alone = codes(null);
  if (alone.length) lines.push(`Planches seules : ${alone.join(', ')}`);
  lines.push('Cotes en mètres.');
  return lines;
}

/** A picture of the browser (object URL) as a data URL, that the PDF can embed. */
async function toDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Everything drawn on the plan, to show it whole. */
function planBounds(plan: Plan): Box | null {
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
