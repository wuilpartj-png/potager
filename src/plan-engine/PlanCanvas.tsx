import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import type { Box, Point } from './geometry.ts';
import {
  fitAspect,
  fitBox,
  gridStep,
  metersPerPixel,
  pan,
  scaleBarLength,
  screenToWorld,
  zoomAt,
  type ScreenSize,
  type View,
} from './view.ts';
import './PlanCanvas.css';

/** What a pointer press on the plan turns into, when the screen handles it (moving an object…). */
export interface DragHandler {
  /** keys: modifier keys held now (Maj for steps, Alt to switch the magnet off…). */
  move(p: Point, keys: DragKeys): void;
  /** moved: false for a simple click. */
  end(p: Point, moved: boolean): void;
}

export interface DragKeys {
  shift: boolean;
  alt: boolean;
}

export interface PlanCanvasHandle {
  /** Shows the whole box (or an empty field). */
  fit(box: Box | null): void;
  zoom(factor: number): void;
  /** What is shown now, in meters. */
  view(): View;
  /** Meters per screen pixel now. */
  px(): number;
}

export interface DrawContext {
  /** Meters per screen pixel: to draw things of a fixed screen size (handles, labels). */
  px: number;
  view: View;
}

interface Props {
  /** Accessible name of the plan. */
  label: string;
  /** Drawing, in meters. */
  children: (ctx: DrawContext) => ReactNode;
  /** A press on the plan; return a handler to take over the drag, or null to pan. */
  onPress?: ((p: Point, event: ReactPointerEvent<SVGSVGElement>) => DragHandler | null) | undefined;
  /** A click on the plan without moving (after a press that returned null). */
  onClickPoint?: ((p: Point) => void) | undefined;
  /** The pointer moves over the plan (drawing in progress). */
  onHover?: ((p: Point | null) => void) | undefined;
  onDoubleClick?: (() => void) | undefined;
  /** Degrees, clockwise: direction of north. */
  northAngle?: number | undefined;
  showGrid?: boolean | undefined;
  /** Box shown first. */
  initialBox?: Box | null | undefined;
  /** Data types that can be dropped on the plan (drag and drop from a list). */
  dropTypes?: readonly string[] | undefined;
  onDropData?: ((type: string, value: string, p: Point) => void) | undefined;
  /** Something droppable moves over the plan (null when it leaves): the data is not readable yet. */
  onDragOverPoint?: ((p: Point | null) => void) | undefined;
  /** CSS cursor while no drag is running. */
  cursor?: string | undefined;
  handle?: Ref<PlanCanvasHandle> | undefined;
}

const ZOOM_STEP = 1.3;

/**
 * The plan: an SVG in meters, with zoom (wheel, pinch, buttons, + and - keys), pan (drag,
 * arrows), grid, scale bar and north arrow. Knows nothing of the garden: the screen draws
 * in children and handles the presses.
 */
export function PlanCanvas({
  label,
  children,
  onPress,
  onClickPoint,
  onHover,
  onDoubleClick,
  northAngle = 0,
  showGrid = true,
  initialBox = null,
  cursor,
  handle,
  dropTypes = [],
  onDropData,
  onDragOverPoint,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [screen, setScreen] = useState<ScreenSize>({ width: 0, height: 0 });
  const [view, setView] = useState<View>(() => fitBox(initialBox, { width: 3, height: 2 }));
  const fitted = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; mid: { x: number; y: number }; view: View } | null>(null);
  const drag = useRef<
    | { kind: 'pan'; start: { x: number; y: number }; view: View; moved: boolean }
    | { kind: 'handler'; start: { x: number; y: number }; handler: DragHandler; moved: boolean }
    | null
  >(null);

  // Follow the size of the canvas.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const size = { width: entry.contentRect.width, height: entry.contentRect.height };
      setScreen(size);
      setView((current) => {
        if (!fitted.current && size.width > 0) {
          fitted.current = true;
          return fitBox(initialBox, size);
        }
        return fitAspect(current, size);
      });
    });
    observer.observe(svg);
    return () => observer.disconnect();
    // The first box only matters once.
  }, []);

  const toWorld = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = svgRef.current?.getBoundingClientRect();
      return screenToWorld(view, screen, clientX - (rect?.left ?? 0), clientY - (rect?.top ?? 0));
    },
    [view, screen],
  );

  useImperativeHandle(
    handle,
    () => ({
      fit: (box) => setView(fitBox(box, screen)),
      zoom: (factor) => setView((v) => zoomAt(v, { x: v.x + v.w / 2, y: v.y + v.h / 2 }, factor)),
      view: () => view,
      px: () => metersPerPixel(view, screen),
    }),
    [screen, view],
  );

  // Wheel zoom: a native listener, because React's is passive and cannot stop the page scroll.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const p = toWorld(event.clientX, event.clientY);
      setView((v) => zoomAt(v, p, event.deltaY > 0 ? 1.15 : 1 / 1.15));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [toWorld]);

  function onPointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button === 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      drag.current = null;
      pinch.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view,
      };
      return;
    }
    const start = { x: event.clientX, y: event.clientY };
    const handler = onPress?.(toWorld(event.clientX, event.clientY), event) ?? null;
    drag.current = handler
      ? { kind: 'handler', start, handler, moved: false }
      : { kind: 'pan', start, view, moved: false };
  }

  function onPointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (pointers.current.has(event.pointerId)) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    const zoom = pinch.current;
    if (zoom && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const rect = svgRef.current!.getBoundingClientRect();
      const factor = zoom.distance / Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
      const anchor = screenToWorld(zoom.view, screen, zoom.mid.x - rect.left, zoom.mid.y - rect.top);
      const mid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
      const w = zoom.view.w * factor;
      const k = w / screen.width;
      setView({ x: anchor.x - mid.x * k, y: anchor.y - mid.y * k, w, h: zoom.view.h * factor });
      return;
    }
    const p = toWorld(event.clientX, event.clientY);
    const current = drag.current;
    if (!current) {
      onHover?.(p);
      return;
    }
    if (!current.moved && Math.hypot(event.clientX - current.start.x, event.clientY - current.start.y) < 4) return;
    current.moved = true;
    if (current.kind === 'pan') {
      setView(pan(current.view, screen, event.clientX - current.start.x, event.clientY - current.start.y));
    } else {
      current.handler.move(p, { shift: event.shiftKey, alt: event.altKey });
    }
  }

  function onPointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    const current = drag.current;
    drag.current = null;
    if (!current || event.type !== 'pointerup') return;
    const p = toWorld(event.clientX, event.clientY);
    if (current.kind === 'handler') current.handler.end(p, current.moved);
    else if (!current.moved) onClickPoint?.(p);
  }

  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const step = 60;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setView((v) => pan(v, screen, move[0], move[1]));
    } else if (event.key === '+' || event.key === '=') {
      setView((v) => zoomAt(v, { x: v.x + v.w / 2, y: v.y + v.h / 2 }, 1 / ZOOM_STEP));
    } else if (event.key === '-') {
      setView((v) => zoomAt(v, { x: v.x + v.w / 2, y: v.y + v.h / 2 }, ZOOM_STEP));
    }
  }

  const px = metersPerPixel(view, screen);
  const scale = scaleBarLength(view, screen);

  return (
    <div
      className="plan-canvas"
      onDragOver={(event) => {
        if (dropTypes.some((type) => event.dataTransfer.types.includes(type))) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          onDragOverPoint?.(toWorld(event.clientX, event.clientY));
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onDragOverPoint?.(null);
      }}
      onDrop={(event) => {
        const type = dropTypes.find((t) => event.dataTransfer.types.includes(t));
        if (!type) return;
        event.preventDefault();
        onDragOverPoint?.(null);
        onDropData?.(type, event.dataTransfer.getData(type), toWorld(event.clientX, event.clientY));
      }}
    >
      <svg
        ref={svgRef}
        className="plan-canvas__svg"
        role="img"
        aria-label={label}
        tabIndex={0}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        style={cursor ? { cursor } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => !drag.current && onHover?.(null)}
        onDoubleClick={onDoubleClick}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={onKeyDown}
      >
        {showGrid && screen.width > 0 && <Grid view={view} step={gridStep(view, screen)} />}
        {screen.width > 0 && children({ px, view })}
      </svg>

      <div className="plan-canvas__north" aria-hidden="true">
        <svg width="40" height="48" viewBox="0 0 46 60">
          <g transform={`rotate(${northAngle} 23 33)`}>
            <polygon points="23,6 32,42 23,35 14,42" className="plan-canvas__north-dark" />
            <polygon points="23,6 23,35 14,42" className="plan-canvas__north-light" />
          </g>
          <text x="23" y="58" textAnchor="middle">
            N
          </text>
        </svg>
      </div>

      {screen.width > 0 && (
        <div className="plan-canvas__scale" aria-hidden="true">
          <span className="plan-canvas__scale-bar" style={{ width: scale.pixels }} />
          <span>{scale.meters.toString().replace('.', ',')} m</span>
        </div>
      )}

      <div className="plan-canvas__zoom">
        <button type="button" className="button" aria-label="Zoomer" onClick={() => setView((v) => zoomAt(v, center(v), 1 / ZOOM_STEP))}>
          +
        </button>
        <button type="button" className="button" aria-label="Dézoomer" onClick={() => setView((v) => zoomAt(v, center(v), ZOOM_STEP))}>
          −
        </button>
      </div>
    </div>
  );
}

const center = (v: View): Point => ({ x: v.x + v.w / 2, y: v.y + v.h / 2 });

function Grid({ view, step }: { view: View; step: number }) {
  const lines: ReactNode[] = [];
  const x0 = Math.floor(view.x / step) * step;
  const y0 = Math.floor(view.y / step) * step;
  for (let x = x0; x <= view.x + view.w; x += step) {
    lines.push(
      <line key={`x${x}`} x1={x} y1={view.y} x2={x} y2={view.y + view.h} className={x % (step * 5) === 0 ? 'major' : undefined} />,
    );
  }
  for (let y = y0; y <= view.y + view.h; y += step) {
    lines.push(
      <line key={`y${y}`} x1={view.x} y1={y} x2={view.x + view.w} y2={y} className={y % (step * 5) === 0 ? 'major' : undefined} />,
    );
  }
  return <g className="plan-canvas__grid">{lines}</g>;
}
