import { useEffect, useMemo, useRef, useState } from 'react';
import { Picto } from '../../assets/pictos.tsx';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router';
import {
  addBed,
  addDecor,
  addGarden,
  archiveBed,
  changeTerrain,
  cutGarden,
  editPlan,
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
import { decorType, lineLength, newDecor, newDimension, newFence, newText } from '../../domain/decor.ts';
import { newGarden, newLoneBed } from '../../domain/beds.ts';
import type { DecorItem, Id, PlanBackground } from '../../domain/model.ts';
import {
  applyEdit,
  copyItems,
  decorPoints,
  idsInBox,
  moveItems,
  normalizeSelection,
  pasteItems,
  removeItems,
  rotateItems,
  selectionBox,
  type Clipboard,
  type PlanEdit,
  type PlanItems,
} from '../../domain/planEdit.ts';
import { alignReference, calibrate, fitImage, worldToImage } from '../../plan-engine/background.ts';
import {
  boundsOf,
  cornerName,
  distance,
  rectangleCorners,
  rotatePoint,
  setSideLength,
  snap,
  snapToPoints,
  type Box,
  type Point,
} from '../../plan-engine/geometry.ts';
import { boxLines, mergeLines, snapBox, type SnapLines } from '../../plan-engine/snapping.ts';
import { PlanCanvas, type DragHandler, type DragKeys, type PlanCanvasHandle } from '../../plan-engine/PlanCanvas.tsx';
import { makePlanPdf, pdfLayout, printableSvg, printPixel, type PdfLayout } from '../../plan-engine/pdfExport.ts';
import { PictureError, readPicture } from '../../plan-engine/pictureImport.ts';
import { downloadFile, fileSlug } from '../../ui/download.ts';
import { Banner, type BannerTone } from '../../ui/Banner.tsx';
import { formatMeters, parseDecimal } from '../../ui/format.ts';
import { PromptDialog } from '../../ui/PromptDialog.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { useTopBarSlot } from '../../ui/topBarSlot.ts';
import {
  CopyIcon,
  CutIcon,
  DownloadIcon,
  FenceIcon,
  FitIcon,
  MeasureIcon,
  OutlineToolIcon,
  PasteIcon,
  RedoIcon,
  ReferenceIcon,
  SelectToolIcon,
  TextToolIcon,
  UndoIcon,
  ChevronIcon,
} from '../../ui/icons.tsx';
import { SelectionActions } from './SelectionActions.tsx';
import { BedPanel } from './BedPanel.tsx';
import { CultivateView } from './CultivateView.tsx';
import { DECOR_DRAG_TYPE, DecorLibrary, placeLabel, type PlaceKind } from './DecorLibrary.tsx';
import { GardenPanel } from './GardenPanel.tsx';
import { DecorPanel } from './DecorPanel.tsx';
import { ExportDialog, type ExportChoice } from './ExportDialog.tsx';
import { OutlinePanel } from './OutlinePanel.tsx';
import { PlanDrawing } from './PlanDrawing.tsx';
import { SelectionLayer } from './SelectionLayer.tsx';
import { planBounds } from './planBounds.ts';
import { TerrainPanel } from './TerrainPanel.tsx';
import './plan.css';

type Mode = 'amenager' | 'cultiver';
type Step = 'terrain' | 'decor';
type Tool = 'select' | 'reference' | 'outline' | 'dimension' | 'text' | 'place' | 'fence';

/** Corners of the outline are placed to the 10 cm: precise enough on a capture. */
const OUTLINE_STEP = 0.1;
/** Magnetic construction lines catch within this many screen pixels. */
const MAGNET_PIXELS = 8;

/** Copied things, kept while the app is open (also when leaving the plan screen). */
let clipboard: { clip: Clipboard; pastes: number; cut: boolean } | null = null;

/**
 * "Mon jardin" (mockup: Terrain, Amenager, StyleC). Mode and step are in the address: #/plan?etape=decor,
 * #/plan?mode=cultiver, and #/plan?mode=cultiver&lot=<id> to place a sowing batch.
 */
export function PlanPage() {
  usePageTitle('Plan');
  const topBarSlot = useTopBarSlot();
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
  const [chosen, setSelection] = useState<Id[]>([]);
  const [planPreview, setPlanPreview] = useState<PlanEdit | null>(null);
  const [guides, setGuides] = useState<{ x: number | null; y: number | null } | null>(null);
  const [marquee, setMarquee] = useState<Box | null>(null);
  const [turning, setTurning] = useState<{ at: Point; degrees: number } | null>(null);
  const [hasClipboard, setHasClipboard] = useState(clipboard !== null);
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
  const items: PlanItems | null = plan ? { decor: plan.decor, gardens: plan.gardens, beds: plan.beds } : null;
  // What is still on the plan (an "Annuler" may have taken it away); the beds of a selected garden go with it.
  const selection = useMemo(() => (items ? normalizeSelection(items, chosen) : []), [plan, chosen]);
  const selectedDecor = selection.length === 1 ? selection[0]! : null;

  // Keys while drawing: Escape stops, Enter closes the outline, Backspace removes the last point.
  useEffect(() => {
    if (tool === 'select') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key === 'Escape') choose('select');
      else if (event.key === 'Enter' && tool === 'outline') finishOutline(draft);
      else if (event.key === 'Enter' && tool === 'fence') finishFence(draft);
      else if (event.key === 'Backspace' && draft.length) {
        event.preventDefault();
        setDraft(draft.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Step 2: Ctrl+C, Ctrl+X, Ctrl+V copy, cut and paste; Delete removes the selection.
  useEffect(() => {
    if (step !== 'decor' || mode !== 'amenager') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
      if (document.querySelector('dialog[open]')) return;
      const key = event.key.toLowerCase();
      const ctrl = event.ctrlKey || event.metaKey;
      if (ctrl && (key === 'c' || key === 'x') && selection.length) {
        event.preventDefault();
        copySelection(key === 'x');
      } else if (ctrl && key === 'v' && clipboard) {
        event.preventDefault();
        pasteClipboard();
      } else if (key === 'escape' && selection.length && tool === 'select') {
        setSelection([]);
      } else if ((key === 'delete' || key === 'backspace') && selection.length && tool === 'select') {
        event.preventDefault();
        removeSelection();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
    setSelection([]);
  }

  function choose(next: Tool) {
    setTool(next);
    setDraft([]);
    setHover(null);
    setSelectedCorner(null);
    if (next !== 'select') setSelection([]);
    if (next !== 'place') setPlacing(null);
  }

  /** Places a new object and selects it. */
  function place(item: Omit<DecorItem, 'updatedAt'>) {
    void addDecor(item).then(() => setSelection([item.id]));
    choose('select');
  }

  /** Places an item of the library (object, garden, lone bed) on a point of the plan. */
  function placeKind(kind: PlaceKind, p: Point) {
    if (!plan) return;
    const at = { x: snap(p.x, 0.1), y: snap(p.y, 0.1) };
    if (kind === 'garden') {
      const garden = newGarden(plan.gardens, at);
      void addGarden(garden).then(() => setSelection([garden.id]));
      choose('select');
    } else if (kind === 'bed') {
      const bed = newLoneBed(plan.beds, at);
      void addBed(bed).then(() => setSelection([bed.id]));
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
    setSelection([]);
  }

  /** Copies the selection (Ctrl+C); cutting also takes it off the plan (Ctrl+X). */
  function copySelection(cut: boolean) {
    if (!items || !selection.length) return;
    clipboard = { clip: copyItems(items, selection), pastes: 0, cut };
    setHasClipboard(true);
    if (cut) removeSelection();
  }

  /** Pastes the clipboard (Ctrl+V), 1 m further each time (in place, the first time after a cut), and selects the copy. */
  function pasteClipboard() {
    const board = clipboard;
    if (!board) return;
    board.pastes += 1;
    const shift = board.cut ? board.pastes - 1 : board.pastes;
    // The first paste after a cut puts the same things back (same ids, beds with their history).
    const sameThings = board.cut && board.pastes === 1;
    let ids: Id[] = [];
    void editPlan((current) => {
      const pasted = pasteItems(current, board.clip, { x: shift, y: shift }, sameThings);
      ids = pasted.ids;
      return pasted.edit;
    }).then(() => setSelection(ids));
  }

  /** Takes the selection off the plan: objects and gardens removed, beds archived (R5). Can be undone. */
  function removeSelection() {
    const ids = selection;
    if (!ids.length) return;
    void editPlan((current) => removeItems(current, ids));
    setSelection([]);
  }

  const metersPerPixel = () => canvas.current?.px() ?? 0.05;

  /** Moves the selection; its box sticks to the edges and centers of the other things and of the land (Alt: no magnet). */
  function groupMove(p: Point, ids: Id[], clicked?: Id): DragHandler | null {
    if (!items) return null;
    const base = items;
    const box = selectionBox(base, ids);
    if (!box) return null;
    const moving = new Set(normalizeSelection(base, ids));
    const carried = new Set(base.gardens.filter((g) => moving.has(g.id)).map((g) => g.id));
    const others = [
      ...base.decor.map((d) => d.id),
      ...base.gardens.map((g) => g.id),
      ...base.beds.filter((b) => !(b.gardenId && carried.has(b.gardenId))).map((b) => b.id),
    ].filter((id) => !moving.has(id));
    const lines = mergeLines([
      ...others.map((id) => selectionBox(base, [id])).filter((b): b is Box => b !== null).map(boxLines),
      ...outlineLines(outline),
    ]);
    let delta: Point = { x: 0, y: 0 };
    return {
      move: (q, keys) => {
        const raw = { x: q.x - p.x, y: q.y - p.y };
        const hit = keys.alt ? null : snapBox({ ...box, x: box.x + raw.x, y: box.y + raw.y }, lines, MAGNET_PIXELS * metersPerPixel());
        delta = {
          x: hit?.x != null ? raw.x + hit.dx : snap(raw.x, 0.1),
          y: hit?.y != null ? raw.y + hit.dy : snap(raw.y, 0.1),
        };
        setGuides(hit && (hit.x !== null || hit.y !== null) ? { x: hit.x, y: hit.y } : null);
        setPlanPreview(moveItems(base, ids, delta));
      },
      end: (_q, didMove) => {
        setGuides(null);
        if (!didMove) {
          // A plain click on one thing of a selection keeps only that thing.
          if (clicked) setSelection([clicked]);
          return setPlanPreview(null);
        }
        const d = delta;
        void editPlan((current) => moveItems(current, ids, d)).finally(() => setPlanPreview(null));
      },
    };
  }

  /** Turns the selection around the center of its box, by the degree (Maj, held now or at the start: by 15°). */
  function groupTurn(p: Point, ids: Id[], pressed: DragKeys): DragHandler | null {
    if (!items) return null;
    const base = items;
    const box = selectionBox(base, ids);
    if (!box) return null;
    const center = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    const start = Math.atan2(p.y - center.y, p.x - center.x);
    let degrees = 0;
    return {
      move: (q, keys) => {
        const raw = ((Math.atan2(q.y - center.y, q.x - center.x) - start) * 180) / Math.PI;
        const step = keys.shift || pressed.shift ? 15 : 1;
        degrees = ((((Math.round(raw / step) * step + 540) % 360) + 360) % 360) - 180;
        setTurning({ at: q, degrees });
        setPlanPreview(rotateItems(base, ids, center, degrees));
      },
      end: (_q, didMove) => {
        setTurning(null);
        if (!didMove || degrees === 0) return setPlanPreview(null);
        const d = degrees;
        void editPlan((current) => rotateItems(current, ids, center, d)).finally(() => setPlanPreview(null));
      },
    };
  }

  /** Moves one point of a fence; it hooks onto the corners of the land and of the objects. */
  function moveFencePoint(id: Id, index: number): DragHandler | null {
    const fence = plan?.decor.find((d) => d.id === id);
    if (!fence || fence.shape.kind !== 'polyline') return null;
    const shape = fence.shape;
    const moved = (q: Point): DecorItem => {
      const local = rotatePoint(snapPoint(q, id), fence.position, -fence.rotation);
      const point = { x: Math.round((local.x - fence.position.x) * 1e6) / 1e6, y: Math.round((local.y - fence.position.y) * 1e6) / 1e6 };
      return { ...fence, shape: { ...shape, points: shape.points.map((p, i) => (i === index ? point : p)) } };
    };
    return {
      move: (q) => setPlanPreview({ decor: [moved(q)] }),
      end: (q, didMove) => {
        if (!didMove) return;
        const next = moved(q);
        void updateDecor(id, () => next).finally(() => setPlanPreview(null));
      },
    };
  }

  /** Maj and drag on an empty place: selects what lies entirely inside the rectangle (added to the selection). */
  function marqueeSelect(p: Point): DragHandler {
    let box: Box | null = null;
    return {
      move: (q) => {
        box = { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) };
        setMarquee(box);
      },
      end: (_q, didMove) => {
        setMarquee(null);
        if (didMove && box && items) setSelection(normalizeSelection(items, [...new Set([...selection, ...idsInBox(items, box)])]));
      },
    };
  }

  /** Points a dimension can hook onto: corners of the land and of the objects. */
  function snapPoint(p: Point, except?: Id): Point {
    if (!plan) return p;
    const candidates: Point[] = [...outline];
    for (const d of plan.decor) {
      if (d.id === except) continue; // a fence point must not stick to where it was
      if (d.shape.kind === 'circle') candidates.push(d.position);
      else if (d.shape.kind === 'rect') candidates.push(d.position, ...decorPoints(d));
      else candidates.push(...decorPoints(d));
    }
    for (const g of plan.gardens) candidates.push(...rectangleCorners(g.position, g.width, g.length, g.rotation));
    return snapToPoints(p, candidates, 12 * (canvas.current?.px() ?? 0.05), 0.1);
  }

  /**
   * Step 2, selection tool: pick an object (Maj: add or take it out of the selection), move the
   * selection, turn it, move a dimension aside, or draw a selection rectangle (Maj on an empty place).
   */
  function pressDecor(p: Point, handle: string, keys: DragKeys): DragHandler | null {
    if (!plan) return null;
    if (handle === 'sel-move') return groupMove(p, selection);
    if (handle === 'sel-rotate') return groupTurn(p, selection, keys);
    const post = /^fence-(.+)-(\d+)$/.exec(handle);
    if (post) return moveFencePoint(post[1]!, Number(post[2]));
    const id = /^(garden|bed|decor)-/.test(handle) ? handle.replace(/^(garden|bed|decor)-/, '') : null;
    if (!id) {
      if (keys.shift) return marqueeSelect(p);
      setSelection([]);
      return null;
    }
    if (keys.shift) {
      // A bed of a selected garden stands for its garden: Maj+clic takes the garden out.
      const bed = plan.beds.find((b) => b.id === id);
      const target = bed?.gardenId && selection.includes(bed.gardenId) ? bed.gardenId : id;
      setSelection(selection.includes(target) ? selection.filter((other) => other !== target) : [...selection, target]);
      return { move: () => {}, end: () => {} };
    }
    if (selection.includes(id) && selection.length > 1) return groupMove(p, selection, id);
    setSelection([id]);
    const item = plan.decor.find((d) => d.id === id);
    if (item?.shape.kind !== 'segment') return groupMove(p, [id]);
    // A dimension is dragged aside: its offset changes.
    const { end } = item.shape;
    const length = Math.hypot(end.x, end.y) || 1;
    const normal = { x: -end.y / length, y: end.x / length };
    const moved = (q: Point): DecorItem => ({
      ...item,
      shape: { kind: 'segment', end, offset: snap((q.x - item.position.x) * normal.x + (q.y - item.position.y) * normal.y, 0.1) },
    });
    return {
      move: (q) => setPlanPreview({ decor: [moved(q)] }),
      end: (q, didMove) => {
        if (!didMove) return;
        const next = moved(q);
        void updateDecor(item.id, () => next).finally(() => setPlanPreview(null));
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
    if (step === 'decor') return pressDecor(p, handle, { shift: event.shiftKey, alt: event.altKey });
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
    } else if (tool === 'fence') {
      const q = snapPoint(p);
      if (draft.length && distance(q, draft[draft.length - 1]!) < 1e-6) return; // second click of a double click
      setDraft([...draft, q]);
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

  /** Places the fence drawn point by point (two points at least). */
  function finishFence(points: Point[]) {
    if (points.length >= 2) place(newFence(points));
    else choose('select');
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

  const hint = hintFor(tool, draft.length, step, outline.length >= 3, placing, lineLength(draft));
  const selected = step === 'decor' && selectedDecor ? plan?.decor.find((d) => d.id === selectedDecor) : undefined;
  const selectedGarden = step === 'decor' && selectedDecor ? plan?.gardens.find((g) => g.id === selectedDecor) : undefined;
  const selectedBed = step === 'decor' && selectedDecor ? plan?.beds.find((b) => b.id === selectedDecor) : undefined;

  const head = (
    <div className="plan-page__head">
      <h1 tabIndex={-1} className="page-title">
        <Picto name="plan" size={32} />
        Mon jardin
      </h1>
      <ol className="plan-steps" aria-label="Étapes du plan">
        <li>
          <button
            type="button"
            aria-current={mode === 'amenager' && step === 'terrain' ? 'step' : undefined}
            onClick={() => go({ mode: 'amenager', step: 'terrain' })}
          >
            <span className="plan-steps__number">1</span>
            <Picto name="terrain" size={28} />
            Aménager le terrain
          </button>
        </li>
        <li>
          <ChevronIcon className="plan-steps__arrow" />
          <button
            type="button"
            aria-current={mode === 'amenager' && step === 'decor' ? 'step' : undefined}
            onClick={() => go({ mode: 'amenager', step: 'decor' })}
          >
            <span className="plan-steps__number">2</span>
            <Picto name="decor" size={28} />
            Aménager les potagers, arbres et décor
          </button>
        </li>
        <li>
          <ChevronIcon className="plan-steps__arrow" />
          <button type="button" aria-current={mode === 'cultiver' ? 'step' : undefined} onClick={() => go({ mode: 'cultiver' })}>
            <span className="plan-steps__number">3</span>
            <Picto name="in-place" size={28} />
            Cultiver
          </button>
        </li>
      </ol>
      {mode === 'cultiver' && (
        <button type="button" className="button button--accent plan-page__add" onClick={() => setAddRequest((n) => n + 1)}>
          Ajouter une culture
        </button>
      )}
    </div>
  );

  return (
    <div className="plan-page">
      {topBarSlot ? createPortal(head, topBarSlot) : head}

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
          <div className="plan-tools" role="toolbar" aria-label="Outils du plan">
            <button type="button" className="plan-tool" aria-pressed={tool === 'select'} onClick={() => choose('select')}>
              <SelectToolIcon />
              Sélection
            </button>
            {step === 'decor' && (
              <>
                <button type="button" className="plan-tool" aria-pressed={tool === 'dimension'} onClick={() => choose('dimension')}>
                  <MeasureIcon />
                  Cote
                </button>
                <button type="button" className="plan-tool" aria-pressed={tool === 'text'} onClick={() => choose('text')}>
                  <TextToolIcon />
                  Texte
                </button>
                <button type="button" className="plan-tool" aria-pressed={tool === 'fence'} onClick={() => choose('fence')}>
                  <FenceIcon />
                  Clôture
                </button>
                <span className="plan-tools__sep" aria-hidden="true" />
                <button
                  type="button"
                  className="plan-tool plan-tool--icon"
                  disabled={!selection.length}
                  aria-label="Copier"
                  title="Copier (Ctrl+C)"
                  onClick={() => copySelection(false)}
                >
                  <CopyIcon />
                </button>
                <button
                  type="button"
                  className="plan-tool plan-tool--icon"
                  disabled={!selection.length}
                  aria-label="Couper"
                  title="Couper (Ctrl+X)"
                  onClick={() => copySelection(true)}
                >
                  <CutIcon />
                </button>
                <button
                  type="button"
                  className="plan-tool plan-tool--icon"
                  disabled={!hasClipboard}
                  aria-label="Coller"
                  title="Coller (Ctrl+V)"
                  onClick={pasteClipboard}
                >
                  <PasteIcon />
                </button>
              </>
            )}
            {step === 'terrain' && (
              <>
                <button type="button" className="plan-tool" aria-pressed={tool === 'outline'} onClick={() => choose('outline')}>
                  <OutlineToolIcon />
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
                  <ReferenceIcon />
                  Référence
                </button>
              </>
            )}
            <span className="plan-tools__sep" aria-hidden="true" />
            <button
              type="button"
              className="plan-tool plan-tool--icon"
              disabled={!history.canUndo}
              aria-label="Annuler"
              title="Annuler"
              onClick={() => void planHistory.undo()}
            >
              <UndoIcon />
            </button>
            <button
              type="button"
              className="plan-tool plan-tool--icon"
              disabled={!history.canRedo}
              aria-label="Rétablir"
              title="Rétablir"
              onClick={() => void planHistory.redo()}
            >
              <RedoIcon />
            </button>
            <span className="plan-tools__sep" aria-hidden="true" />
            <button type="button" className="plan-tool" onClick={() => canvas.current?.fit(box)}>
              <FitIcon />
              Tout voir
            </button>
            <button
              type="button"
              className="plan-tool plan-tools__end"
              onClick={() => {
                setExportError(null);
                setExportOpen(true);
              }}
            >
              <DownloadIcon />
              Exporter en PDF
            </button>
          </div>
          {step === 'decor' && (
            <aside className="plan-left" aria-label="Objets à poser">
              <DecorLibrary
                placing={placing}
                onPlace={(kind) => {
                  choose(kind ? 'place' : 'select');
                  setPlacing(kind);
                }}
              />
            </aside>
          )}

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
              {tool === 'fence' && draft.length >= 2 && (
                <button type="button" className="button button--primary" onClick={() => finishFence(draft)}>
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
              onDoubleClick={() => {
                if (tool === 'outline') finishOutline(draft);
                else if (tool === 'fence') finishFence(draft);
              }}
              dropTypes={step === 'decor' ? [DECOR_DRAG_TYPE] : []}
              onDropData={(_type, kind, p) => placeKind(kind as PlaceKind, p)}
            >
              {(ctx) => (
                <>
                <PlanDrawing
                  plan={plan}
                  ctx={ctx}
                  step={step}
                  preview={planPreview}
                  selected={step === 'decor' ? selection : []}
                  outline={outlinePreview ?? undefined}
                  background={background}
                  backgroundUrl={backgroundUrl}
                  backgroundMovable={tool === 'select' && moveBackground}
                  draft={draft}
                  hover={hover}
                  editable={tool === 'select'}
                  selectedCorner={selectedCorner}
                />
                {step === 'decor' && items && (
                  <SelectionLayer
                    box={selection.length ? selectionBox(planPreview ? applyEdit(items, planPreview) : items, selection) : null}
                    group={selection.length > 1}
                    handles={tool === 'select' && !marquee}
                    guides={guides}
                    marquee={marquee}
                    turning={turning}
                    px={ctx.px}
                    view={ctx.view}
                  />
                )}
                {step === 'decor' && items && selection.length > 0 && tool === 'select' && !marquee && !planPreview && (() => {
                  const selBox = selectionBox(items, selection);
                  const only = selection.length === 1 ? plan.decor.find((d) => d.id === selection[0]) : undefined;
                  return selBox ? (
                    <SelectionActions
                      box={selBox}
                      px={ctx.px}
                      onRotate={
                        only
                          ? () => void updateDecor(only.id, (d) => ({ ...d, rotation: ((((d.rotation + 15 + 180) % 360) + 360) % 360) - 180 }))
                          : null
                      }
                      onDuplicate={() => {
                        copySelection(false);
                        pasteClipboard();
                      }}
                      onRemove={removeSelection}
                    />
                  ) : null;
                })()}
                </>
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
                  setSelection([]);
                }}
              />
            ) : selection.length > 1 ? (
              <section className="plan-panel__section">
                <h2>{selection.length} éléments sélectionnés</h2>
                <p className="hint">
                  Glisse la flèche en croix pour les déplacer, la flèche ronde pour les faire pivoter. Maj donne des pas de 15°.
                </p>
                <button type="button" className="link-button link-button--danger" onClick={removeSelection}>
                  Retirer du plan
                </button>
              </section>
            ) : (
              <section className="plan-panel__section">
                <h2>Potagers, arbres et décor</h2>
                <p className="hint">
                  Glisse un objet de la liste sur le plan, ou clique-le puis clique sur le plan. Clique ensuite sur un objet pour
                  le régler ici : nom, taille, rotation.
                </p>
                <p className="hint">
                  Maj+clic ajoute un objet à la sélection. Maj+glisser sur un endroit vide trace un rectangle de sélection.
                </p>
                <p className="hint">
                  En déplaçant, l’objet s’aligne sur les bords et les centres des autres. Alt coupe l’aimant.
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
            selected={[]}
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

function hintFor(tool: Tool, points: number, step: Step, hasOutline: boolean, placing: PlaceKind | null, length: number): string {
  if (tool === 'fence') {
    if (points === 0) return 'Clique le premier point de la clôture. Elle s’accroche aux coins du terrain et des objets.';
    const done = `Longueur : ${formatMeters(length)} m.`;
    return points < 2
      ? `${done} Clique le point suivant.`
      : `${done} Clique le point suivant, ou finis par un double-clic, Entrée ou « Terminer ».`;
  }
  if (tool === 'place' && placing) return `Clique sur le plan pour placer : ${placeLabel(placing).toLowerCase()}.`;
  if (tool === 'text') return 'Clique là où tu veux écrire un texte.';
  if (tool === 'dimension') {
    return points === 0
      ? "Clique le premier point de la cote. Elle s'accroche aux coins du terrain et des objets."
      : 'Clique le second point. Glisse ensuite la cote pour l’écarter.';
  }
  if (step === 'decor') {
    return 'Clique un objet pour le régler, glisse-le pour le déplacer. Maj+clic ou Maj+glisser pour en prendre plusieurs.';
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

/** Magnetic lines of the land: its corners, and the edges and center of its box. */
function outlineLines(points: Point[]): SnapLines[] {
  const box = points.length >= 3 ? boundsOf(points) : null;
  return box ? [boxLines(box), { xs: points.map((p) => p.x), ys: points.map((p) => p.y) }] : [];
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
