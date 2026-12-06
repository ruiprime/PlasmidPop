/**
 * Zoom and pan state of the circular map. `zoom` scales the backbone radius
 * relative to the size that fits the canvas (zoom 1); `panX`/`panY` move the
 * circle's centre away from the canvas centre, in CSS pixels. Text stays
 * at reading size as the sequence spreads out along the enlarged backbone.
 */
export interface MapViewport {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  /** Clockwise radians from the original orientation. Older saved views omit it. */
  readonly rotation?: number;
}

export const FIT_VIEWPORT: MapViewport = { zoom: 1, panX: 0, panY: 0 };

/** Fixed quantities the clamping rules need; none depends on the viewport. */
export interface ViewportBounds {
  readonly width: number;
  readonly height: number;
  /** Backbone radius at zoom 1. */
  readonly baseRadius: number;
  readonly maxZoom: number;
  /** Opening of a linear molecule's ring in radians (`LINEAR_GAP`); absent or 0 for a circle. */
  readonly gap?: number;
  readonly rotation?: number;
}

const TWO_PI = Math.PI * 2;
/** Zooming stops once the backbone stretches to this many pixels per base. */
const MAX_PX_PER_BASE = 3;
/** Absolute zoom limit for long records. */
const ABSOLUTE_MAX_ZOOM = 400;

export function maxZoomFor(seqLength: number, baseRadius: number): number {
  if (seqLength <= 0 || baseRadius <= 0) return 1;
  const circumference = TWO_PI * baseRadius;
  return Math.min(ABSOLUTE_MAX_ZOOM, Math.max(1, (seqLength * MAX_PX_PER_BASE) / circumference));
}

/** Set the map orientation without moving or rescaling its backbone. */
export function rotateMap(v: MapViewport, radians: number): MapViewport {
  const wrapped = radians % TWO_PI;
  const rotation = wrapped < 0 ? wrapped + TWO_PI : wrapped;
  if (rotation === (v.rotation ?? 0)) return v;
  return { ...v, rotation };
}

/**
 * Keeps the zoom in [1, maxZoom] and the pan such that some part of the
 * backbone stays on the canvas. At zoom 1 the circle is always centred.
 */
export function clampViewport(v: MapViewport, b: ViewportBounds): MapViewport {
  const zoom = Math.min(b.maxZoom, Math.max(1, v.zoom));
  if (zoom <= 1) return rotateMap(FIT_VIEWPORT, v.rotation ?? 0);
  const radius = b.baseRadius * zoom;
  // The circle's centre may leave the canvas by up to the radius: with the
  // centre on the extended edge, the ring still crosses the canvas.
  const maxX = b.width / 2 + radius - 8;
  const maxY = b.height / 2 + radius - 8;
  return {
    ...v,
    zoom,
    panX: Math.min(maxX, Math.max(-maxX, v.panX)),
    panY: Math.min(maxY, Math.max(-maxY, v.panY)),
  };
}

/** Camera looking down on a horizontal arc, with its midpoint above the centre of the pane. */
function topArcViewport(b: ViewportBounds, zoom: number, rotation: number): MapViewport {
  const fit = rotateMap(FIT_VIEWPORT, rotation);
  if (zoom === 1) return fit;
  const inset = Math.min(b.baseRadius, b.height * 0.055);
  const arcOffset = inset + (b.baseRadius - inset) / zoom;
  return { ...fit, zoom, panY: b.baseRadius * zoom - arcOffset };
}

/**
 * Toolbar zoom follows the arc facing the reader. From the whole circle this
 * is the twelve o'clock arc. After panning it is the arc nearest the middle.
 * The arc moves towards the middle as the circle grows beyond the canvas.
 */
export function zoomToArc(v: MapViewport, b: ViewportBounds, target: number): MapViewport {
  const zoom = Math.min(b.maxZoom, Math.max(1, target));
  if (zoom === v.zoom) return v;
  let facing = v.panX === 0 && v.panY === 0 ? -Math.PI / 2 : Math.atan2(-v.panY, -v.panX);
  // An open ring has no backbone in its origin gap. Follow the nearer
  // endpoint so it remains on screen even when the gap is wider than the pane.
  if (b.gap) {
    const origin = -Math.PI / 2 + (v.rotation ?? 0);
    const angle = facing - origin;
    const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (Math.abs(delta) < b.gap / 2) {
      facing = origin + ((delta < 0 ? -1 : 1) * b.gap) / 2;
    }
  }
  // A side arc reached by panning is the same locus after zooming, turned
  // upright so that its coordinates run across the pane from left to right.
  return topArcViewport(b, zoom, (v.rotation ?? 0) + (-Math.PI / 2 - facing));
}

/**
 * Multiplies the zoom by `factor` while keeping the map point under
 * (`x`, `y`) in canvas coordinates fixed.
 */
export function zoomAround(
  v: MapViewport,
  b: ViewportBounds,
  x: number,
  y: number,
  factor: number,
): MapViewport {
  const zoom = Math.min(b.maxZoom, Math.max(1, v.zoom * factor));
  const f = zoom / v.zoom;
  const cx = b.width / 2 + v.panX;
  const cy = b.height / 2 + v.panY;
  const ncx = x - (x - cx) * f;
  const ncy = y - (y - cy) * f;
  return clampViewport({ ...v, zoom, panX: ncx - b.width / 2, panY: ncy - b.height / 2 }, b);
}

export function panBy(v: MapViewport, b: ViewportBounds, dx: number, dy: number): MapViewport {
  return clampViewport({ ...v, panX: v.panX + dx, panY: v.panY + dy }, b);
}

/** Orient the selected base at twelve o'clock and bring the arc into view at the given zoom. */
export function focusArc(
  b: ViewportBounds,
  position: number,
  seqLength: number,
  targetZoom: number,
): MapViewport {
  if (seqLength <= 0) return rotateMap(FIT_VIEWPORT, b.rotation ?? 0);
  const gap = b.gap ?? 0;
  const base = gap === 0 ? position % seqLength : Math.min(seqLength, Math.max(0, position));
  const rotation = -gap / 2 - ((TWO_PI - gap) * base) / seqLength;
  const zoom = Math.min(b.maxZoom, Math.max(1, targetZoom));
  return topArcViewport(b, zoom, rotation);
}

/**
 * Viewport that shows the clockwise arc from `start` to `end` (bases;
 * `end` may exceed `seqLength` for a range across the origin) as large as
 * possible, with `pad` pixels kept free around it for lanes and labels.
 * The whole circle is shown when the arc is too long to gain anything.
 */
export function fitRange(
  b: ViewportBounds,
  start: number,
  end: number,
  seqLength: number,
  pad: number,
): MapViewport {
  const fit = rotateMap(FIT_VIEWPORT, b.rotation ?? 0);
  if (seqLength <= 0 || end <= start || end - start >= seqLength) return fit;
  const gap = b.gap ?? 0;
  const span = end - start;
  // With the midpoint at twelve o'clock, the two ends have equal height.
  // Past a semicircle the widest points are the sides of the ring itself.
  const halfSweep = ((TWO_PI - gap) * span) / (2 * seqLength);
  const unitWidth = 2 * Math.sin(Math.min(halfSweep, Math.PI / 2));
  const unitHeight = 2 * Math.sin(halfSweep / 2) ** 2;
  // Keep room to show the selection in narrow or short split panes.
  const padX = Math.min(pad, b.width / 4);
  const padY = Math.min(pad, b.height / 4);
  const radius = Math.min((b.width - 2 * padX) / unitWidth, (b.height - 2 * padY) / unitHeight);
  const v = focusArc(b, start + span / 2, seqLength, radius / b.baseRadius);
  if (v.zoom === 1) return v;
  const r = b.baseRadius * v.zoom;
  const apex = b.height / 2 + v.panY - r;
  const y = Math.max(padY, Math.min(apex, b.height - padY - r * unitHeight));
  return { ...v, panY: r + y - b.height / 2 };
}
