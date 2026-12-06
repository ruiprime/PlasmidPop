// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import { type CutSite, SeqDocument, createFeature } from '@/core';
import type * as circular from '@/view/circular';
import type { renderCircularMap } from '@/view/circular';
import { CircularLayout } from '@/view/circular';

import { DiffMap } from './DiffMap';

// jsdom draws nothing: the renderer is stood in for by one that remembers
// what it was asked to highlight and where the view was, and reports one
// label at a known box.
const rendered = vi.hoisted(() => ({ calls: [] as Parameters<typeof renderCircularMap>[1][] }));
vi.mock('@/view/circular', async (importOriginal) => {
  const real = await importOriginal<typeof circular>();
  return {
    ...real,
    renderCircularMap: (_ctx: unknown, p: Parameters<typeof renderCircularMap>[1]) => {
      rendered.calls.push(p);
      return {
        droppedLabels: 0,
        labels: [
          {
            box: { left: 10, right: 60, top: 10, bottom: 24 },
            target: { kind: 'feature', featureId: 'f1' },
          },
        ],
      };
    },
  };
});

const SIZE = 360;
const doc = SeqDocument.create({
  name: 'product',
  sequence: 'ACGT'.repeat(1000),
  topology: 'circular',
  features: [
    createFeature({
      id: 'f1',
      type: 'CDS',
      name: 'thing',
      segments: [{ kind: 'range', start: 100, end: 900, partialStart: false, partialEnd: false }],
    }),
  ],
});
const cut: CutSite = {
  enzyme: 'EcoRI',
  cut: 2000,
  cutBottom: 2004,
  siteStart: 1999,
  strand: 'forward',
};

/** The layout DiffMap builds for this document at its fit. */
const layout = new CircularLayout(doc.length, 'circular', {
  width: SIZE,
  height: SIZE,
  laneCount: 1,
  ringWidth: 12,
  outerMargin: 92,
});
const at = (position: number, radius: number) => {
  const pt = layout.pointAt(position, radius);
  return { clientX: pt.x, clientY: pt.y };
};
const ON_FEATURE = { ...at(500, layout.laneRadius(0)), pointerId: 1, pointerType: 'mouse' };
const ON_CUT = { ...at(2000, layout.radius), pointerId: 1, pointerType: 'mouse' };
const CENTRE = { clientX: SIZE / 2, clientY: SIZE / 2, button: 0, pointerId: 1 };

function setup(explore = true): HTMLCanvasElement {
  rendered.calls.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    {} as unknown as CanvasRenderingContext2D,
  );
  const view = render(
    <DiffMap doc={doc} cutSites={[cut]} size={SIZE} label="Map of product" explore={explore} />,
  );
  const canvas = view.container.querySelector('canvas');
  if (canvas === null) throw new Error('no canvas');
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE);
  canvas.setPointerCapture = () => undefined;
  canvas.releasePointerCapture = () => undefined;
  canvas.hasPointerCapture = () => false;
  return canvas;
}

const last = () => {
  const p = rendered.calls[rendered.calls.length - 1];
  if (p === undefined) throw new Error('nothing drawn');
  return p;
};

function safariGesture(canvas: HTMLCanvasElement, type: string, scale: number): Event {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale });
  fireEvent(canvas, event);
  return event;
}

describe('DiffMap explore (#80)', () => {
  it('brings back the label of a hovered feature, cut site or label, and lets it go', () => {
    const canvas = setup();
    fireEvent.pointerMove(canvas, ON_FEATURE);
    expect(last().hoveredFeatureId).toBe('f1');
    fireEvent.pointerMove(canvas, ON_CUT);
    expect(last().hoveredFeatureId).toBeNull();
    expect(last().hoveredCut).toBe(2000);
    fireEvent.pointerMove(canvas, { clientX: 30, clientY: 15, pointerId: 1 });
    expect(last().hoveredFeatureId).toBe('f1');
    fireEvent.pointerLeave(canvas, { pointerType: 'mouse' });
    expect(last().hoveredFeatureId).toBeNull();
    expect(last().hoveredCut).toBeNull();
  });

  it('keeps a tapped feature lit after the finger lifts', () => {
    const canvas = setup();
    const finger = { ...ON_FEATURE, button: 0, pointerId: 2, pointerType: 'touch' };
    fireEvent.pointerDown(canvas, finger);
    fireEvent.pointerUp(canvas, finger);
    fireEvent.pointerLeave(canvas, finger);
    expect(last().hoveredFeatureId).toBe('f1');
  });

  it('zooms with a button, rotates at that scale with the wheel, and fits again', () => {
    const canvas = setup();
    const fit = screen.getByRole('button', { name: 'Show the whole map' });
    expect(fit).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(last().layout.zoom).toBeCloseTo(1.6);
    expect(screen.getByText('1.6×')).toBeInTheDocument();
    const originalPoint = last().layout.pointAt(0, last().layout.radius);
    fireEvent.wheel(canvas, { deltaY: -100, clientX: SIZE / 2, clientY: SIZE / 2 });
    expect(last().layout.zoom).toBeCloseTo(1.6);
    expect(last().layout.pointAt(0, last().layout.radius)).not.toEqual(originalPoint);
    fireEvent.click(fit);
    expect(last().layout.zoom).toBe(1);
    expect(fit).toBeDisabled();
  });

  it('applies Safari pinch scales relative to the start of each gesture', () => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const startingScale = last().layout.zoom;
    expect(safariGesture(canvas, 'gesturestart', 1).defaultPrevented).toBe(true);
    expect(safariGesture(canvas, 'gesturechange', 1.5).defaultPrevented).toBe(true);
    expect(last().layout.zoom).toBeCloseTo(startingScale * 1.5);
    fireEvent.wheel(canvas, { deltaY: -30, ctrlKey: true });
    expect(last().layout.zoom).toBeCloseTo(startingScale * 1.5);
    act(() => {
      safariGesture(canvas, 'gesturechange', 1.75);
      safariGesture(canvas, 'gesturechange', 2);
    });
    expect(last().layout.zoom).toBeCloseTo(startingScale * 2);
    expect(safariGesture(canvas, 'gestureend', 2).defaultPrevented).toBe(true);
    expect(last().layout.zoom).toBeCloseTo(startingScale * 2);

    safariGesture(canvas, 'gesturestart', 1);
    safariGesture(canvas, 'gesturechange', 0.5);
    safariGesture(canvas, 'gestureend', 0.5);
    expect(last().layout.zoom).toBeCloseTo(startingScale);
    const { viewport, cy, radius } = last().layout;
    expect(viewport.panX).toBe(0);
    expect(cy - radius).toBeGreaterThan(0);
    expect(cy - radius).toBeLessThan(SIZE);
  });

  it.each([0, 1])('keeps the zoomed arc still when dragging with mouse button %i', (button) => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const before = last().layout.viewport;
    const start = { ...CENTRE, pointerType: 'mouse', button };
    const end = { ...start, clientX: CENTRE.clientX + 40 };
    expect(canvas.style.cursor).toBe('default');
    fireEvent.pointerDown(canvas, start);
    fireEvent.pointerMove(canvas, end);
    expect(canvas.style.cursor).toBe('default');
    fireEvent.pointerUp(canvas, end);
    expect(last().layout.viewport).toEqual(before);
  });

  it('pans with a finger and zooms when a second finger pinches', () => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const before = last().layout.viewport;
    const finger = { ...CENTRE, pointerType: 'touch' };
    fireEvent.pointerDown(canvas, finger);
    fireEvent.pointerMove(canvas, { ...finger, clientX: CENTRE.clientX + 40 });
    expect(last().layout.viewport.panX).toBeGreaterThan(before.panX);
    const second = { ...finger, pointerId: 2, clientX: CENTRE.clientX - 20 };
    fireEvent.pointerDown(canvas, second);
    // Direct touches already drive the map through pointer events on iPadOS.
    safariGesture(canvas, 'gesturestart', 1);
    safariGesture(canvas, 'gesturechange', 1.5);
    expect(last().layout.zoom).toBe(before.zoom);
    fireEvent.pointerMove(canvas, { ...second, clientX: CENTRE.clientX - 30 });
    fireEvent.pointerMove(canvas, { ...second, clientX: CENTRE.clientX - 60 });
    expect(last().layout.zoom).toBeGreaterThan(before.zoom);
    const touchedScale = last().layout.zoom;
    safariGesture(canvas, 'gesturechange', 2);
    safariGesture(canvas, 'gestureend', 2);
    expect(last().layout.zoom).toBe(touchedScale);
    fireEvent.pointerUp(canvas, second);
    fireEvent.pointerUp(canvas, finger);
  });

  it('pans with a pen', () => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const before = last().layout.viewport;
    const pen = { ...CENTRE, pointerType: 'pen' };
    fireEvent.pointerDown(canvas, pen);
    fireEvent.pointerMove(canvas, { ...pen, clientX: CENTRE.clientX + 40 });
    fireEvent.pointerUp(canvas, pen);
    expect(last().layout.viewport.panX).toBeGreaterThan(before.panX);
  });

  it('keeps the top arc inside the canvas at maximum toolbar zoom', () => {
    setup();
    const zoom = screen.getByRole<HTMLInputElement>('slider', { name: 'Zoom level' });
    fireEvent.change(zoom, { target: { value: zoom.max } });
    const { cx, cy, radius, height, width } = last().layout;
    expect(cy).toBeGreaterThan(height);
    expect(cx).toBeCloseTo(width / 2);
    expect(cy - radius).toBeGreaterThan(0);
    expect(cy - radius).toBeLessThan(height);
  });

  it('fits a double-clicked feature on the upper arc and steps in on empty space', () => {
    const canvas = setup();
    fireEvent.doubleClick(canvas, ON_FEATURE);
    const fitted = last().layout.zoom;
    expect(fitted).toBeGreaterThan(1.6);
    const detail = last().layout;
    const midpoint = detail.pointAt(500, detail.radius);
    expect(midpoint.x).toBeCloseTo(SIZE / 2);
    expect(midpoint.y).toBeCloseTo(detail.cy - detail.radius);
    fireEvent.click(screen.getByRole('button', { name: 'Show the whole map' }));
    fireEvent.doubleClick(canvas, CENTRE);
    expect(last().layout.zoom).toBeCloseTo(1.6);
  });

  it('stays still without explore, as the save review has it', () => {
    const canvas = setup(false);
    expect(screen.queryByRole('toolbar')).toBeNull();
    const originalPoint = last().layout.pointAt(0, last().layout.radius);
    act(() => {
      fireEvent.pointerMove(canvas, ON_FEATURE);
      fireEvent.wheel(canvas, { deltaY: -100 });
    });
    expect(last().hoveredFeatureId).toBeNull();
    expect(last().layout.zoom).toBe(1);
    expect(last().layout.pointAt(0, last().layout.radius)).toEqual(originalPoint);
    const pinch = new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, cancelable: true });
    fireEvent(canvas, pinch);
    expect(pinch.defaultPrevented).toBe(false);
    expect(safariGesture(canvas, 'gesturestart', 1).defaultPrevented).toBe(false);
    safariGesture(canvas, 'gesturechange', 2);
    safariGesture(canvas, 'gestureend', 2);
    expect(last().layout.zoom).toBe(1);
  });
});
