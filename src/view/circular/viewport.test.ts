import {
  type MapViewport,
  type ViewportBounds,
  FIT_VIEWPORT,
  clampViewport,
  fitRange,
  focusArc,
  maxZoomFor,
  panBy,
  rotateMap,
  zoomToArc,
  zoomAround,
} from './viewport';

const bounds: ViewportBounds = { width: 600, height: 400, baseRadius: 140, maxZoom: 20 };

function canvasPoint(v: MapViewport, position: number, seqLength: number, b = bounds) {
  const gap = b.gap ?? 0;
  const a =
    -Math.PI / 2 + gap / 2 + ((2 * Math.PI - gap) * position) / seqLength + (v.rotation ?? 0);
  const r = b.baseRadius * v.zoom;
  return { x: b.width / 2 + v.panX + r * Math.cos(a), y: b.height / 2 + v.panY + r * Math.sin(a) };
}

describe('maxZoomFor', () => {
  it('stops at a few pixels per base and never below 1', () => {
    expect(maxZoomFor(1000, 100)).toBeCloseTo(3000 / (2 * Math.PI * 100));
    expect(maxZoomFor(10, 100)).toBe(1);
    expect(maxZoomFor(0, 100)).toBe(1);
    expect(maxZoomFor(10_000_000, 100)).toBe(400);
  });
});

describe('map toolbar viewport', () => {
  it('brings the twelve o’clock arc into the viewport as the circle grows', () => {
    const rotated = rotateMap(FIT_VIEWPORT, -Math.PI / 2);
    const detail = zoomToArc(rotated, bounds, 18);
    expect(detail.zoom).toBe(18);
    expect(detail.rotation).toBeCloseTo(1.5 * Math.PI);
    const apex = bounds.height / 2 + detail.panY - bounds.baseRadius * detail.zoom;
    expect(detail.panX).toBe(0);
    expect(apex).toBeGreaterThan(bounds.height * 0.35);
    expect(apex).toBeLessThan(bounds.height / 2);
    expect(zoomToArc(detail, bounds, 1)).toEqual(rotated);
  });

  it('preserves orientation through panning, pinching, and fitting a rotated selection', () => {
    const rotation = Math.PI / 2;
    const v = rotateMap({ zoom: 2, panX: 0, panY: 30 }, rotation);
    expect(panBy(v, bounds, 8, 1).rotation).toBe(rotation);
    expect(zoomAround(v, bounds, 12, 30, 1.5).rotation).toBe(rotation);
    const fitted = fitRange({ ...bounds, rotation }, 740, 760, 1000, 40);
    expect(fitted.rotation).toBe(rotation);
    expect(fitted.panX).toBeCloseTo(0);
    expect(fitted.panY).toBeGreaterThan(0);
  });

  it('keeps an end in view when the gap of an open ring grows wider than the canvas', () => {
    const gap = Math.PI / 6;
    const v = zoomToArc(FIT_VIEWPORT, { ...bounds, gap, maxZoom: 100 }, 100);
    const radius = bounds.baseRadius * v.zoom;
    const start = -Math.PI / 2 + gap / 2 + (v.rotation ?? 0);
    const x = bounds.width / 2 + v.panX + radius * Math.cos(start);
    const y = bounds.height / 2 + v.panY + radius * Math.sin(start);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(bounds.width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(bounds.height);
  });

  it('turns a side-panned locus upright on the next toolbar zoom', () => {
    const rotation = Math.PI / 2;
    // At this rotation, base 0 faces right. Pan the right edge into view.
    const panned = { zoom: 4, panX: -bounds.baseRadius * 4, panY: 0, rotation };
    const v = zoomToArc(panned, bounds, 6);
    const locus = canvasPoint(v, 0, 1000);
    expect(v.panX).toBe(0);
    expect(locus.x).toBeCloseTo(bounds.width / 2);
    expect(locus.y).toBeCloseTo(bounds.height / 2 + v.panY - bounds.baseRadius * 6);
    expect(canvasPoint(v, 20, 1000).x).toBeGreaterThan(locus.x);
    expect(zoomToArc(v, bounds, 9).rotation ?? 0).toBe(v.rotation ?? 0);
    expect(zoomToArc(v, bounds, 1).rotation ?? 0).toBe(v.rotation ?? 0);
  });
});

describe('clampViewport', () => {
  it('snaps to the fitted view at or below zoom 1', () => {
    expect(clampViewport({ zoom: 0.5, panX: 30, panY: 0 }, bounds)).toBe(FIT_VIEWPORT);
    expect(clampViewport({ zoom: 1, panX: 30, panY: 0 }, bounds)).toBe(FIT_VIEWPORT);
  });

  it('caps the zoom and keeps the ring on the canvas', () => {
    const v = clampViewport({ zoom: 50, panX: 1e6, panY: -1e6 }, bounds);
    expect(v.zoom).toBe(20);
    const radius = 140 * 20;
    expect(v.panX).toBe(300 + radius - 8);
    expect(v.panY).toBe(-(200 + radius - 8));
  });
});

describe('zoomAround', () => {
  /** Map coordinates (relative to the circle, in backbone radii) of a canvas point. */
  const mapPoint = (v: { zoom: number; panX: number; panY: number }, x: number, y: number) => {
    const r = bounds.baseRadius * v.zoom;
    return { u: (x - (300 + v.panX)) / r, w: (y - (200 + v.panY)) / r };
  };

  it('keeps the point under the cursor fixed', () => {
    const start = { zoom: 2, panX: 40, panY: -30 };
    const before = mapPoint(start, 450, 120);
    const after = zoomAround(start, bounds, 450, 120, 1.5);
    expect(after.zoom).toBeCloseTo(3);
    const now = mapPoint(after, 450, 120);
    expect(now.u).toBeCloseTo(before.u);
    expect(now.w).toBeCloseTo(before.w);
  });

  it('returns to the centred view when zooming all the way out', () => {
    expect(zoomAround({ zoom: 1.2, panX: 50, panY: 50 }, bounds, 10, 10, 0.5)).toBe(FIT_VIEWPORT);
  });

  it('does not pan when the zoom is already at its limit', () => {
    const v = { zoom: 20, panX: 100, panY: 100 };
    expect(zoomAround(v, bounds, 0, 0, 2)).toEqual(v);
  });
});

describe('panBy', () => {
  it('moves the centre and clamps it', () => {
    const v = panBy({ zoom: 2, panX: 0, panY: 0 }, bounds, 25, -10);
    expect(v).toEqual({ zoom: 2, panX: 25, panY: -10 });
    expect(panBy(v, bounds, 5000, 0).panX).toBe(300 + 280 - 8);
    expect(panBy(FIT_VIEWPORT, bounds, 50, 50)).toBe(FIT_VIEWPORT);
  });
});

describe('fitRange', () => {
  it('zooms in on a short arc and centres it', () => {
    const v = fitRange(bounds, 100, 200, 1000, 40);
    expect(v.zoom).toBeGreaterThan(1);
    expect(v.zoom).toBeLessThanOrEqual(20);
    for (const pos of [100, 150, 200]) {
      const { x, y } = canvasPoint(v, pos, 1000);
      expect(x).toBeGreaterThanOrEqual(40 - 1e-6);
      expect(x).toBeLessThanOrEqual(560 + 1e-6);
      expect(y).toBeGreaterThanOrEqual(40 - 1e-6);
      expect(y).toBeLessThanOrEqual(360 + 1e-6);
    }
    const a = canvasPoint(v, 100, 1000);
    const b = canvasPoint(v, 200, 1000);
    expect((a.x + b.x) / 2).toBeCloseTo(300, 0);
    expect(a.y).toBeCloseTo(b.y);
    expect(canvasPoint(v, 150, 1000).y).toBeLessThan(a.y);
  });

  it('handles a range across the origin', () => {
    const v = fitRange(bounds, 950, 1050, 1000, 40);
    expect(v.zoom).toBeGreaterThan(1);
    const top = canvasPoint(v, 0, 1000);
    expect(top.x).toBeCloseTo(300, 0);
    expect(top.y).toBeGreaterThan(40);
  });

  it('shows the whole circle for the full sequence and empty ranges', () => {
    expect(fitRange(bounds, 0, 1000, 1000, 40)).toBe(FIT_VIEWPORT);
    expect(fitRange(bounds, 300, 1400, 1000, 40)).toBe(FIT_VIEWPORT);
    expect(fitRange(bounds, 5, 5, 1000, 40)).toBe(FIT_VIEWPORT);
    expect(fitRange(bounds, 0, 10, 0, 40)).toBe(FIT_VIEWPORT);
  });

  it('caps at the maximum zoom for tiny ranges', () => {
    expect(fitRange(bounds, 10, 11, 1000, 40).zoom).toBe(20);
  });

  it.each([
    { width: 210, height: 800, fraction: 0.14 },
    { width: 1200, height: 220, fraction: 0.35 },
    { width: 1000, height: 600, fraction: 0.65 },
  ])(
    'fits the entire horizontal arc in a $width by $height pane',
    ({ width, height, fraction }) => {
      const b = { ...bounds, width, height, baseRadius: Math.min(width, height) / 2 - 60 };
      const start = 800;
      const span = fraction * 1000;
      const v = fitRange(b, start, start + span, 1000, 100);
      const padX = Math.min(100, width / 4);
      const padY = Math.min(100, height / 4);
      expect(v.zoom).toBeGreaterThan(1);
      for (let p = start; p <= start + span; p++) {
        const point = canvasPoint(v, p, 1000, b);
        expect(point.x).toBeGreaterThanOrEqual(padX - 1e-6);
        expect(point.x).toBeLessThanOrEqual(width - padX + 1e-6);
        expect(point.y).toBeGreaterThanOrEqual(padY - 1e-6);
        expect(point.y).toBeLessThanOrEqual(height - padY + 1e-6);
      }
    },
  );
});

describe('focusArc', () => {
  it.each([0, 0.42])('keeps the chosen location at the top, for a gap of %f radians', (gap) => {
    const b = { ...bounds, rotation: 2.3, gap };
    for (const position of [0, 100, 250, 500, 750, 999, 1000]) {
      const v = focusArc(b, position, 1000, 9);
      const pt = canvasPoint(v, position, 1000, b);
      expect(v.zoom).toBe(9);
      expect(v.panX).toBe(0);
      expect(pt.x).toBeCloseTo(bounds.width / 2);
      expect(pt.y).toBeCloseTo(b.height / 2 + v.panY - b.baseRadius * 9);
      expect(pt.y).toBeGreaterThan(0);
      expect(pt.y).toBeLessThan(b.height / 2);
    }
  });
});
