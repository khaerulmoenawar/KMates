import type { LiveStrokePoint } from "@/types/game";

export interface CanvasStroke {
  id: string;
  playerId: string;
  color: string;
  width: number;
  points: LiveStrokePoint[];
}

/**
 * Computes a GPU-safe devicePixelRatio capped at 2 (or 1 in Lite Mode)
 * so high-DPI budget phones draw smoothly without frame drops.
 */
export function getClampedCanvasDpr(liteMode: boolean): number {
  if (typeof window === "undefined") return 1;
  const raw = window.devicePixelRatio || 1;
  return Math.min(raw, liteMode ? 1 : 2);
}

/**
 * Resizes a canvas backing store to match its CSS dimensions with clamped DPR.
 */
export function syncCanvasResolution(
  canvas: HTMLCanvasElement,
  liteMode: boolean
): { width: number; height: number; dpr: number } {
  const rect = canvas.getBoundingClientRect();
  const dpr = getClampedCanvasDpr(liteMode);
  const targetW = Math.max(1, Math.round(rect.width * dpr));
  const targetH = Math.max(1, Math.round(rect.height * dpr));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  return { width: rect.width, height: rect.height, dpr };
}

/**
 * Extracts high-frequency coalesced pointer coordinates via PointerEvent.getCoalescedEvents()
 * (falling back cleanly to the primary event) normalized into [0, 1] canvas space.
 */
export function extractCoalescedNormalizedPoints(
  nativeEvent: globalThis.PointerEvent,
  rect: DOMRect
): LiveStrokePoint[] {
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const rawEvents =
    typeof nativeEvent.getCoalescedEvents === "function"
      ? nativeEvent.getCoalescedEvents()
      : [];
  const source = rawEvents.length > 0 ? rawEvents : [nativeEvent];

  const out: LiveStrokePoint[] = [];
  for (let i = 0; i < source.length; i++) {
    const ev = source[i];
    out.push({
      x: Math.max(0, Math.min(1, (ev.clientX - rect.left) / width)),
      y: Math.max(0, Math.min(1, (ev.clientY - rect.top) / height)),
    });
  }
  return out;
}

/**
 * Renders a smooth quadratic-interpolated stroke using normalized 0..1 coordinates.
 */
export function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Pick<CanvasStroke, "color" | "width" | "points">,
  cssWidth: number,
  cssHeight: number
): void {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.width;

  const toX = (nx: number) => nx * cssWidth;
  const toY = (ny: number) => ny * cssHeight;

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(toX(pts[0].x), toY(pts[0].y), stroke.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(toX(pts[0].x), toY(pts[0].y));

  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (toX(pts[i].x) + toX(pts[i + 1].x)) / 2;
    const midY = (toY(pts[i].y) + toY(pts[i + 1].y)) / 2;
    ctx.quadraticCurveTo(toX(pts[i].x), toY(pts[i].y), midX, midY);
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(toX(last.x), toY(last.y));
  ctx.stroke();
  ctx.restore();
}

/**
 * Clears and redraws all committed strokes + an optional active in-progress stroke.
 */
export function renderCanvasScene(
  canvas: HTMLCanvasElement,
  strokes: readonly CanvasStroke[],
  activeStroke: CanvasStroke | null,
  liteMode: boolean,
  backgroundHex = "#F7F3EA"
): void {
  const { width, height, dpr } = syncCanvasResolution(canvas, liteMode);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Warm paper canvas background
  ctx.fillStyle = backgroundHex;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper weave border
  ctx.strokeStyle = "rgba(20, 26, 34, 0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  for (const stroke of strokes) {
    drawStroke(ctx, stroke, width, height);
  }
  if (activeStroke && activeStroke.points.length > 0) {
    drawStroke(ctx, activeStroke, width, height);
  }

  ctx.restore();
}

/**
 * Throttled ~40ms point batcher for smooth online stroke streaming over slower mobile links.
 */
export function createStrokeBatcher(
  onFlush: (points: LiveStrokePoint[]) => void,
  intervalMs = 40
): {
  push: (point: LiveStrokePoint) => void;
  flushNow: () => void;
  cancel: () => void;
} {
  let buffer: LiveStrokePoint[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flushNow = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (buffer.length > 0) {
      const batch = buffer;
      buffer = [];
      onFlush(batch);
    }
  };

  return {
    push(point: LiveStrokePoint) {
      buffer.push(point);
      if (!timer) {
        timer = setTimeout(flushNow, intervalMs);
      }
    },
    flushNow,
    cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      buffer = [];
    },
  };
}
