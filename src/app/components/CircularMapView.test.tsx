// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import { SeqDocument, createFeature, rangeSegment } from '@/core';
import { CircularLayout, overlayRingRadius } from '@/view/circular';

import { goToChange } from '../state/editDiff';
import { editorStore } from '../state/editorStore';
import { recallView } from '../state/viewMemory';
import { CircularMapView } from './CircularMapView';
import { currentFollowTooltip } from './tooltip';

const doc = SeqDocument.create({
  name: 'circle',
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

function setup(d = doc): HTMLCanvasElement {
  act(() => {
    editorStore.openDocument(d);
  });
  const view = render(<CircularMapView doc={d} />);
  const canvas = view.container.querySelector('canvas');
  if (canvas === null) throw new Error('no canvas');
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 600, 600);
  canvas.setPointerCapture = () => undefined;
  canvas.releasePointerCapture = () => undefined;
  canvas.hasPointerCapture = () => false;
  return canvas;
}

/** The middle of the map, which is neither the backbone nor a feature lane. */
const EMPTY = { clientX: 300, clientY: 300, button: 0, pointerId: 1 };

/** A point on the feature's arc, from the same layout the view builds for a 600 px canvas. */
const ON_FEATURE = ((): { clientX: number; clientY: number } => {
  const layout = new CircularLayout(doc.length, 'circular', {
    width: 600,
    height: 600,
    laneCount: 1,
    ringWidth: 14,
    outerMargin: 110,
  });
  const pt = layout.pointAt(500, layout.laneRadius(0));
  return { clientX: pt.x, clientY: pt.y };
})();
const MOUSE_ON_FEATURE = { ...ON_FEATURE, button: 0, pointerId: 1, pointerType: 'mouse' };
const FINGER_ON_FEATURE = { ...ON_FEATURE, button: 0, pointerId: 2, pointerType: 'touch' };

/** A point on the preview ring, where the digest draws its fragments. */
const ON_PREVIEW = ((): { clientX: number; clientY: number } => {
  const layout = new CircularLayout(doc.length, 'circular', {
    width: 600,
    height: 600,
    laneCount: 1,
    ringWidth: 14,
    outerMargin: 110,
  });
  const pt = layout.pointAt(500, overlayRingRadius(layout.radius, 0, 1));
  return { clientX: pt.x, clientY: pt.y };
})();

describe('CircularMapView', () => {
  it('sends a click on a clickable previewed span to the panel that drew it', () => {
    const canvas = setup();
    act(() => {
      editorStore.setSelection(null);
      editorStore.setPreview('cloning', [
        {
          id: 'frag',
          label: '800 bp',
          range: { start: 200, end: 1000 },
          strand: 'none',
          shape: 'span',
          clickable: true,
        },
      ]);
    });
    const before = editorStore.getState().previewActivated?.nonce ?? 0;
    fireEvent.pointerDown(canvas, { ...ON_PREVIEW, button: 0, pointerId: 5 });
    fireEvent.pointerUp(canvas, { ...ON_PREVIEW, button: 0, pointerId: 5 });
    const after = editorStore.getState().previewActivated;
    expect(after?.nonce).toBeGreaterThan(before);
    expect(after?.id).toBe('frag');
    // The ring sits inside the backbone's own hit band, so the press must
    // not also have started a selection there.
    expect(editorStore.getState().selection).toBeNull();
    act(() => {
      editorStore.clearPreview('cloning');
    });
  });

  it('still selects on the backbone where a span is not clickable', () => {
    const canvas = setup();
    act(() => {
      editorStore.setSelection(null);
      editorStore.setPreview('find', [
        {
          id: 'm0',
          label: 'match',
          range: { start: 200, end: 1000 },
          strand: 'none',
          shape: 'arrow',
        },
      ]);
    });
    const before = editorStore.getState().previewActivated?.nonce ?? 0;
    fireEvent.pointerDown(canvas, { ...ON_PREVIEW, button: 0, pointerId: 6 });
    expect(editorStore.getState().previewActivated?.nonce ?? 0).toBe(before);
    expect(editorStore.getState().selection).not.toBeNull();
    fireEvent.pointerUp(canvas, { ...ON_PREVIEW, button: 0, pointerId: 6 });
    act(() => {
      editorStore.clearPreview('find');
    });
  });

  it('clears the selection when empty space is clicked', () => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    act(() => {
      editorStore.setSelection({ start: 10, end: 20 });
    });
    expect(editorStore.getState().selection).not.toBeNull();
    const blank = { ...EMPTY, clientY: 30, pointerType: 'mouse' };
    fireEvent.pointerDown(canvas, blank);
    fireEvent.pointerUp(canvas, blank);
    expect(editorStore.getState().selection).toBeNull();
  });

  it('lets a hover go when the mouse leaves', () => {
    const canvas = setup();
    fireEvent.pointerMove(canvas, MOUSE_ON_FEATURE);
    expect(canvas.style.cursor).toBe('pointer');
    fireEvent.pointerLeave(canvas, MOUSE_ON_FEATURE);
    expect(canvas.style.cursor).not.toBe('pointer');
  });

  it('keeps a tapped feature lit after the finger lifts, until the next tap', () => {
    const canvas = setup();
    fireEvent.pointerDown(canvas, FINGER_ON_FEATURE);
    fireEvent.pointerUp(canvas, FINGER_ON_FEATURE);
    // A finger leaves the moment it lifts; a mouse hover would be lost here.
    fireEvent.pointerLeave(canvas, FINGER_ON_FEATURE);
    expect(editorStore.getState().selectedFeatureId).toBe('f1');
    expect(canvas.style.cursor).toBe('pointer');
    const emptyFinger = { ...EMPTY, pointerId: 2, pointerType: 'touch' };
    fireEvent.pointerDown(canvas, emptyFinger);
    fireEvent.pointerUp(canvas, emptyFinger);
    expect(editorStore.getState().selection).toBeNull();
    expect(canvas.style.cursor).not.toBe('pointer');
  });

  it.each([
    ['left', 0, 1],
    ['middle', 1, 4],
  ] as const)(
    'keeps the zoomed arc and selection in place during a %s mouse drag',
    (_, button, buttons) => {
      const canvas = setup();
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      const id = editorStore.getState().documentId;
      const before = recallView(id).map;
      expect(before?.viewport.zoom).toBeGreaterThan(1);
      act(() => {
        editorStore.setSelection({ start: 10, end: 20 });
      });
      const start = { ...EMPTY, clientY: 30, pointerType: 'mouse', button, buttons };
      const end = { ...start, clientX: 340, clientY: 50 };
      fireEvent.pointerDown(canvas, start);
      fireEvent.pointerMove(canvas, end);
      expect(canvas.style.cursor).not.toMatch(/grab/);
      expect(recallView(id).map).toEqual(before);
      fireEvent.pointerUp(canvas, { ...end, buttons: 0 });
      expect(recallView(id).map).toEqual(before);
      expect(editorStore.getState().selection).toEqual({ start: 10, end: 20 });
    },
  );

  it('still pans the zoomed arc with one finger on empty space', () => {
    const canvas = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const id = editorStore.getState().documentId;
    const before = recallView(id).map?.viewport;
    if (before === undefined) throw new Error('map view was not remembered');
    const start = { ...EMPTY, clientY: 30, pointerType: 'touch' };
    const end = { ...start, clientX: 340, clientY: 50 };
    fireEvent.pointerDown(canvas, start);
    fireEvent.pointerMove(canvas, end);
    fireEvent.pointerUp(canvas, end);
    expect(recallView(id).map?.viewport).toEqual({
      ...before,
      panX: before.panX + 40,
      panY: before.panY + 20,
    });
  });
});

describe('CircularMapView edit marks', () => {
  const annotated = SeqDocument.create({
    name: 'marked',
    sequence: 'ACGT'.repeat(1000),
    topology: 'circular',
    features: [
      createFeature({
        id: 'keep',
        type: 'CDS',
        name: 'kept',
        segments: [{ kind: 'range', start: 100, end: 900, partialStart: false, partialEnd: false }],
      }),
      createFeature({
        id: 'gone',
        type: 'CDS',
        name: 'lost',
        segments: [
          { kind: 'range', start: 2000, end: 2400, partialStart: false, partialEnd: false },
        ],
      }),
    ],
  });

  /**
   * The map of the document after three edits since it was opened: 40 bases
   * inserted at 3,000, ten deleted at 3,600, and the feature at 2,000..2,400
   * removed — a mark, a wedge and a ghost.
   */
  interface Marked {
    readonly canvas: HTMLCanvasElement;
    /** A pointer at a position, `offset` pixels outside the backbone (inside when negative). */
    readonly at: (position: number, offset?: number) => object;
    /** A pointer on the first feature lane at a position. */
    readonly inLane: (position: number) => object;
  }
  function setupMarked(): Marked {
    act(() => {
      editorStore.closeAllDocuments();
      editorStore.openDocument(annotated);
      editorStore.setEditsBaseline('opened');
      editorStore.apply({ type: 'insert', position: 3000, text: 'T'.repeat(40) });
      editorStore.apply({ type: 'delete', range: { start: 3600, end: 3610 } });
      editorStore.apply({ type: 'removeFeature', id: 'gone' });
    });
    const present = editorStore.getState().history?.present;
    if (present === undefined) throw new Error('no document');
    const view = render(<CircularMapView doc={present} />);
    const canvas = view.container.querySelector('canvas');
    if (canvas === null) throw new Error('no canvas');
    canvas.getBoundingClientRect = () => new DOMRect(0, 0, 600, 600);
    canvas.setPointerCapture = () => undefined;
    canvas.releasePointerCapture = () => undefined;
    canvas.hasPointerCapture = () => false;
    // The ghost fits beside the live feature, so the map still has one lane.
    const layout = new CircularLayout(present.length, 'circular', {
      width: 600,
      height: 600,
      laneCount: 1,
      ringWidth: 14,
      outerMargin: 110,
    });
    const pointer = (position: number, r: number): object => {
      const pt = layout.pointAt(position, r);
      return { clientX: pt.x, clientY: pt.y, button: 0, pointerId: 7, pointerType: 'mouse' };
    };
    return {
      canvas,
      at: (position, offset = 0) => pointer(position, layout.radius + offset),
      inLane: (position) => pointer(position, layout.laneRadius(0)),
    };
  }
  const click = (canvas: HTMLCanvasElement, at: object): void => {
    fireEvent.pointerDown(canvas, at);
    fireEvent.pointerUp(canvas, at);
  };

  it('selects an inserted stretch when its mark is clicked, as Next change would', () => {
    const { canvas, at } = setupMarked();
    act(() => {
      editorStore.setSelection({ start: 2990, end: 2990 });
      goToChange(1);
    });
    const next = editorStore.getState().selection;
    expect(next?.start).toBe(3000);
    act(() => {
      editorStore.setSelection(null);
    });
    click(canvas, at(3020));
    expect(editorStore.getState().selection).toEqual(next);
  });

  it('still drags a selection that starts on a mark', () => {
    const { canvas, at } = setupMarked();
    fireEvent.pointerDown(canvas, at(3020));
    fireEvent.pointerMove(canvas, at(3300));
    fireEvent.pointerUp(canvas, at(3300));
    expect(editorStore.getState().selection).toEqual({ start: 3020, end: 3300 });
  });

  it('puts the caret where bases were deleted when the wedge is clicked', () => {
    const { canvas, at } = setupMarked();
    click(canvas, at(3640, -6));
    expect(editorStore.getState().selection).toEqual({ start: 3640, end: 3640 });
  });

  it('selects where a removed feature was when its ghost is clicked', () => {
    const { canvas, inLane } = setupMarked();
    click(canvas, inLane(2200));
    expect(editorStore.getState().selection).toEqual({ start: 2000, end: 2400 });
    expect(editorStore.getState().selectedFeatureId).toBeNull();
  });

  it('lets a live feature win its own arc with marks on', () => {
    const { canvas, inLane } = setupMarked();
    click(canvas, inLane(500));
    expect(editorStore.getState().selectedFeatureId).toBe('keep');
  });

  it('shows a pointer over a mark, and not beside it', () => {
    const { canvas, at } = setupMarked();
    fireEvent.pointerMove(canvas, at(3020));
    expect(canvas.style.cursor).toBe('pointer');
    fireEvent.pointerMove(canvas, at(1500));
    expect(canvas.style.cursor).not.toBe('pointer');
  });

  /** Shows one cut site, of an enzyme made up for it, on the document in front. */
  const showCut = (cut: number): void => {
    const present = editorStore.getState().history?.present;
    if (present === undefined) throw new Error('no document');
    act(() => {
      editorStore.setAnalysis(
        present,
        [{ enzyme: 'TestI', cut, cutBottom: cut, siteStart: cut - 3, strand: 'forward' }],
        [],
      );
      editorStore.setShownEnzymes(['TestI']);
    });
  };

  it('puts the caret at a cut site over a mark, as hovering it says (#82)', () => {
    const { canvas, at } = setupMarked();
    showCut(3020);
    fireEvent.pointerMove(canvas, at(3021));
    expect(canvas.style.cursor).toBe('pointer');
    click(canvas, at(3021));
    // At the cut itself, not at the base pressed on, and not the whole mark.
    expect(editorStore.getState().selection).toEqual({ start: 3020, end: 3020 });
  });

  it('still selects the mark away from the cut site on it', () => {
    const { canvas, at } = setupMarked();
    showCut(3005);
    act(() => {
      editorStore.setSelection({ start: 2990, end: 2990 });
      goToChange(1);
    });
    const mark = editorStore.getState().selection;
    act(() => {
      editorStore.setSelection(null);
    });
    click(canvas, at(3035));
    expect(editorStore.getState().selection).toEqual(mark);
    expect(mark?.start).toBe(3000);
  });

  it('puts the caret at a cut site over a wedge rather than at the deletion', () => {
    const { canvas, at } = setupMarked();
    showCut(3638);
    click(canvas, at(3640, -6));
    expect(editorStore.getState().selection).toEqual({ start: 3638, end: 3638 });
  });

  it('lets a hovered mark go when the diff changes under a still pointer', () => {
    const { canvas, at } = setupMarked();
    fireEvent.pointerMove(canvas, at(3020));
    expect(canvas.style.cursor).toBe('pointer');
    // Another insertion earlier renumbers the marks: the hover would name it.
    act(() => {
      editorStore.apply({ type: 'insert', position: 10, text: 'GG' });
    });
    expect(canvas.style.cursor).not.toBe('pointer');
    fireEvent.pointerMove(canvas, at(3020));
    expect(canvas.style.cursor).toBe('pointer');
  });
});

describe('grouped features (#308)', () => {
  const qualifier = (name: string, value: string) => ({ name, value });
  const twins = SeqDocument.create({
    name: 'twins',
    sequence: 'ACGT'.repeat(1000),
    topology: 'circular',
    features: [
      createFeature({
        id: 'c1',
        type: 'CDS',
        name: 'thing',
        segments: [rangeSegment(100, 900)],
        qualifiers: [qualifier('protein_id', 'NP_1')],
      }),
      createFeature({
        id: 'c2',
        type: 'CDS',
        name: 'thing',
        segments: [rangeSegment(100, 900)],
        qualifiers: [qualifier('protein_id', 'NP_2')],
      }),
    ],
  });
  const transcripts = SeqDocument.create({
    name: 'transcripts',
    sequence: 'ACGT'.repeat(1000),
    topology: 'circular',
    features: [
      createFeature({
        id: 'm1',
        type: 'mRNA',
        name: 'v1',
        segments: [rangeSegment(100, 500), rangeSegment(600, 900)],
        qualifiers: [qualifier('gene', 'G')],
      }),
      createFeature({
        id: 'm2',
        type: 'mRNA',
        name: 'v2',
        segments: [rangeSegment(100, 800)],
        qualifiers: [qualifier('gene', 'G')],
      }),
    ],
  });

  afterEach(() => {
    act(() => {
      editorStore.closeDocument();
    });
  });

  it('selects the first copy on a click on the shared arc, and names them on hover', () => {
    const canvas = setup(twins);
    fireEvent.pointerDown(canvas, MOUSE_ON_FEATURE);
    fireEvent.pointerUp(canvas, MOUSE_ON_FEATURE);
    expect(editorStore.getState().selectedFeatureId).toBe('c1');
    expect(editorStore.getState().selection).toEqual({ start: 100, end: 900 });
    fireEvent.pointerMove(canvas, MOUSE_ON_FEATURE);
    expect(currentFollowTooltip()?.text).toBe(
      '2 features drawn as one bar\nthing: /protein_id=NP_1\nthing: /protein_id=NP_2',
    );
    fireEvent.pointerMove(canvas, { ...EMPTY, pointerType: 'mouse' });
    expect(currentFollowTooltip()).toBeNull();
  });

  it("selects a gene's transcripts on a click on their row, opens them on the next and closes them on a third", () => {
    const canvas = setup(transcripts);
    const click = (): void => {
      fireEvent.pointerDown(canvas, MOUSE_ON_FEATURE);
      fireEvent.pointerUp(canvas, MOUSE_ON_FEATURE);
    };
    click();
    expect(editorStore.getState().selectedFeatureId).toBe('m1');
    expect(editorStore.getState().expandedFeatureGroups.size).toBe(0);
    click();
    expect(editorStore.getState().expandedFeatureGroups.size).toBe(1);
    // The row keeps the lane nearest the backbone when it opens (it is the
    // longest), so the same point is still the row.
    fireEvent.pointerMove(canvas, MOUSE_ON_FEATURE);
    expect(currentFollowTooltip()?.text).toMatch(/\(click to collapse\)/);
    click();
    expect(editorStore.getState().expandedFeatureGroups.size).toBe(0);
    // A transcript selected from the Features tab counts: the next click opens.
    act(() => {
      editorStore.selectFeature('m2');
    });
    click();
    expect(editorStore.getState().expandedFeatureGroups.size).toBe(1);
    expect(editorStore.getState().selectedFeatureId).toBe('m1');
  });
});

describe('CircularMapView zoom toolbar', () => {
  const button = (name: string): HTMLButtonElement => {
    const el = screen.getByRole('button', { name });
    if (!(el instanceof HTMLButtonElement)) throw new Error('not a button');
    return el;
  };

  it('zooms in by one step, shows the readout, and Fit shows the whole map again', () => {
    setup();
    expect(screen.queryByText('1.6×')).toBeNull();
    expect(button('Zoom out').disabled).toBe(true);
    expect(button('Show the whole map').disabled).toBe(true);
    fireEvent.click(button('Zoom in'));
    expect(screen.getByText('1.6×')).toBeTruthy();
    expect(button('Zoom out').disabled).toBe(false);
    expect(button('Show the whole map').disabled).toBe(false);
    fireEvent.click(button('Show the whole map'));
    expect(screen.queryByText(/×$/)).toBeNull();
  });

  it('zooms to the selection only when there is one', () => {
    setup();
    expect(button('Zoom to selection').disabled).toBe(true);
    act(() => {
      editorStore.setSelection({ start: 100, end: 900 });
    });
    expect(button('Zoom to selection').disabled).toBe(false);
    fireEvent.click(button('Zoom to selection'));
    expect(screen.getByText(/×$/)).toBeTruthy();
  });

  const slider = (name: string): HTMLInputElement =>
    screen.getByRole<HTMLInputElement>('slider', { name });

  it.each([
    ['pixels', 0, 120],
    ['lines', 1, 3],
    ['pages', 2, 1],
  ] as const)('rotates at fit with a wheel measured in %s', (_, deltaMode, deltaY) => {
    const canvas = setup();
    Object.defineProperty(canvas, 'clientHeight', { value: 600 });
    const rotation = slider('Map rotation');
    const initialRotation = rotation.value;
    fireEvent.wheel(canvas, { deltaMode, deltaY, clientX: 300, clientY: 300 });
    expect(rotation.value).not.toBe(initialRotation);
    expect(button('Zoom out')).toBeDisabled();
    fireEvent.wheel(canvas, { deltaMode, deltaY: -deltaY, clientX: 300, clientY: 300 });
    expect(rotation.value).toBe(initialRotation);
  });

  it('zooms the upper arc on a trackpad pinch while two-finger scrolling still rotates', () => {
    const canvas = setup();
    const rotation = slider('Map rotation');
    fireEvent.change(rotation, { target: { value: '90' } });
    const docId = editorStore.getState().documentId;
    const viewport = () => {
      const map = recallView(docId).map;
      if (!map) throw new Error('map view was not remembered');
      return map.viewport;
    };

    // Displaced from the centre so cursor-anchored page zoom would move the arc sideways.
    const pinch = new WheelEvent('wheel', {
      ctrlKey: true,
      deltaY: -20,
      clientX: 80,
      clientY: 400,
      cancelable: true,
    });
    fireEvent(canvas, pinch);
    expect(pinch.defaultPrevented).toBe(true);
    const enlarged = viewport();
    expect(enlarged.zoom).toBeGreaterThan(1);
    expect(enlarged.panX).toBe(0);
    expect(enlarged.panY).toBeGreaterThan(0);
    expect(rotation).toHaveValue('90');

    fireEvent.wheel(canvas, { deltaX: 60 });
    expect(viewport().zoom).toBe(enlarged.zoom);
    expect(rotation).not.toHaveValue('90');
    const scrolled = rotation.value;
    fireEvent.wheel(canvas, { deltaY: 20, ctrlKey: true });
    expect(viewport().zoom).toBeLessThan(enlarged.zoom);
    expect(rotation).toHaveValue(scrolled);
  });

  it('stops trackpad zoom at the same bounds as the toolbar', () => {
    const canvas = setup();
    const zoom = slider('Zoom level');
    fireEvent.wheel(canvas, { deltaY: 30, ctrlKey: true });
    expect(button('Zoom out')).toBeDisabled();
    expect(zoom).toHaveValue(zoom.min);
    fireEvent.change(zoom, { target: { value: zoom.max } });
    fireEvent.wheel(canvas, { deltaY: -30, ctrlKey: true });
    expect(button('Zoom in')).toBeDisabled();
    expect(zoom).toHaveValue(zoom.max);
    fireEvent.wheel(canvas, { deltaY: 30, ctrlKey: true });
    expect(button('Zoom in')).toBeEnabled();
  });

  it('rotates drawing and hit testing together when the rotation slider moves', () => {
    const canvas = setup();
    fireEvent.change(slider('Map rotation'), { target: { value: '180' } });
    // Half a turn places the feature diametrically opposite its original arc.
    const opposite = {
      ...MOUSE_ON_FEATURE,
      clientX: 600 - ON_FEATURE.clientX,
      clientY: 600 - ON_FEATURE.clientY,
    };
    fireEvent.pointerDown(canvas, opposite);
    fireEvent.pointerUp(canvas, opposite);
    expect(editorStore.getState().selectedFeatureId).toBe('f1');
    expect(button('Zoom out')).toBeDisabled();
  });

  it('keeps the zoom slider at the chosen scale while scrolling through a magnified region', () => {
    const canvas = setup();
    const zoom = slider('Zoom level');
    const rotation = slider('Map rotation');
    const initialRotation = rotation.value;
    fireEvent.change(zoom, { target: { value: zoom.max } });
    expect(button('Zoom in')).toBeDisabled();
    fireEvent.wheel(canvas, { deltaY: 100, clientX: 300, clientY: 300 });
    expect(rotation.value).not.toBe(initialRotation);
    expect(zoom.value).toBe(zoom.max);
  });

  it('selects the visible part of a long feature without jumping to its off-screen start', () => {
    const canvas = setup();
    fireEvent.change(slider('Map rotation'), { target: { value: '288' } });
    const zoom = slider('Zoom level');
    fireEvent.change(zoom, { target: { value: zoom.max } });
    const documentId = editorStore.getState().documentId;
    const before = recallView(documentId).map;
    if (before === undefined) throw new Error('map view was not remembered');
    const layout = new CircularLayout(doc.length, doc.topology, {
      width: 600,
      height: 600,
      laneCount: 1,
      ringWidth: 14,
      outerMargin: 110,
      viewport: before.viewport,
    });
    const start = layout.pointAt(100, layout.radius);
    expect(layout.isOnCanvas(start.x, start.y)).toBe(false);
    const point = layout.pointAt(800, layout.laneRadius(0));
    const pointer = { ...MOUSE_ON_FEATURE, clientX: point.x, clientY: point.y };
    fireEvent.pointerDown(canvas, pointer);
    fireEvent.pointerUp(canvas, pointer);
    expect(editorStore.getState().selectedFeatureId).toBe('f1');
    expect(editorStore.getState().reveal?.position).toBe(100);
    expect(recallView(documentId).map).toEqual(before);
  });

  it('restores a magnified arc on return unless another view asked to reveal a position', () => {
    const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1024);
    const height = vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(709);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    try {
      act(() => {
        editorStore.openDocument(doc);
      });
      const view = render(<CircularMapView doc={doc} />);
      fireEvent.change(slider('Map rotation'), { target: { value: '90' } });
      const zoom = slider('Zoom level');
      fireEvent.change(zoom, { target: { value: zoom.max } });
      const documentId = editorStore.getState().documentId;
      const before = recallView(documentId).map;
      if (before === undefined) throw new Error('map view was not remembered');
      view.unmount();
      const restored = render(<CircularMapView doc={doc} />);
      expect(slider('Map rotation')).toHaveValue('90');
      expect(recallView(documentId).map).toEqual(before);
      restored.unmount();
      // At 90 degrees the origin is off to the right of the visible top arc.
      act(() => {
        editorStore.revealPosition(0);
      });
      render(<CircularMapView doc={doc} />);
      const after = recallView(documentId).map;
      expect(after?.viewport.zoom).toBe(before.viewport.zoom);
      expect(after?.viewport.panX).toBe(0);
      expect(after?.viewport.panY).toBeCloseTo(before.viewport.panY);
      expect(slider('Map rotation')).toHaveValue('0');
    } finally {
      height.mockRestore();
      width.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('zooms in a step on a double-click that is on nothing', () => {
    const canvas = setup();
    fireEvent.doubleClick(canvas, { clientX: 2, clientY: 2 });
    expect(screen.getByText('1.6×')).toBeTruthy();
  });
});
