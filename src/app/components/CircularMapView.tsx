import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import {
  type SeqDocument,
  FeatureSet,
  featureExtent,
  gcWindowFor,
  hasTool,
  isEmptyRange,
} from '@/core';
import { type GcTrack } from '@/view/linear';
import {
  type ChangeTarget,
  type DrawnLabel,
  type MapRenderResult,
  type MapViewport,
  type RingTarget,
  CircularLayout,
  FIT_VIEWPORT,
  clampViewport,
  clockwiseSelection,
  featureAtLane,
  sameChange,
  fitRange,
  focusArc,
  gcRingBounds,
  ghostFeatures,
  lanesWithGhosts,
  labelMargin,
  overlayRingRadius,
  panBy,
  hiddenLabelsTip,
  renderCircularMap,
  rotateMap,
  ringTargetAt,
  zoomAround,
  zoomToArc,
} from '@/view/circular';
import { type MapTranslate } from '@/view/mapText';
import { groupFeatures, groupTip } from '@/view/featureGroups';
import { planTranscripts, showTranscripts } from '@/view/transcriptPick';
import { assignLanes } from '@/view/linear';
import { NO_OVERLAY, overlayAt, overlayLanes } from '@/view/overlay';
import { drawableFeatures } from '@/view/visibleFeatures';

import { selectionBetween } from '../editing';
import { readCircularTheme } from './circularTheme';
import { MAP_ZOOM_STEP, MapZoomControls } from './MapZoomControls';
import { useMapTrackpad } from './useMapTrackpad';
import { selectChange, useEditDiff } from '../state/editDiff';
import { editorStore } from '../state/editorStore';
import { withHighlighted } from '../state/enzymeHighlight';
import { gcTip as describeGc } from '../gcTip';
import { followTooltip, hideFollowTooltip } from './tooltip';
import { useEditorState } from '../state/useEditorStore';
import { useGcProfile } from '../state/useGcProfile';
import { recallView, rememberView } from '../state/viewMemory';

const SANS_FONT = '12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const TITLE_FONT = '600 15px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const RING_WIDTH = 14;
/** Room for the label ring, measured in its text (#25). */
const OUTER_MARGIN = labelMargin(SANS_FONT);
/** How far the pointer may travel and still count as a click rather than a drag. */
const CLICK_SLOP = 3;
const INITIAL_SIZE = { width: 600, height: 600 };

type Gesture =
  | { readonly kind: 'idle' }
  | {
      readonly kind: 'select';
      readonly pointerId: number;
      readonly anchor: number;
      readonly from: { x: number; y: number };
      moved: boolean;
      /**
       * The change pressed on, if any (#27). A mark lies on the backbone, so
       * a press there still starts a drag selection; only a click that did
       * not move selects the change, on release.
       */
      readonly change: ChangeTarget | null;
      /** The cut site pressed on, if any: a click that did not move puts the caret at it (#82). */
      readonly cut: number | null;
    }
  | {
      readonly kind: 'background';
      readonly pointerId: number;
      readonly from: { x: number; y: number };
      moved: boolean;
    }
  | { readonly kind: 'pinch'; prev: { dist: number; x: number; y: number } | null };

interface Hover {
  readonly featureId: string | null;
  /** Top-strand cut position under the pointer; the map keeps its label. */
  readonly cut: number | null;
  /** `label` when the pointer is on a label, which names what it is over (#25). */
  readonly kind: 'lane' | 'backbone' | 'label' | 'none';
  /** The change under the pointer when nothing else is (#27); it says what it is. */
  readonly change: ChangeTarget | null;
}

const NO_HOVER: Hover = { featureId: null, cut: null, kind: 'none', change: null };

/** How far off the preview ring a click may land and still count. */
const OVERLAY_HIT_PX = 6;

interface Props {
  readonly doc: SeqDocument;
}

/** What the GC ring says where the pointer is on it: the value, the window and the base. */
function gcTipAt(
  layout: CircularLayout,
  track: GcTrack | null,
  pt: { x: number; y: number },
  doc: SeqDocument,
  t: MapTranslate,
): string | undefined {
  if (track === null) return undefined;
  const band = gcRingBounds(layout);
  if (band === null) return undefined;
  const r = Math.hypot(pt.x - layout.cx, pt.y - layout.cy);
  if (r < band.inner - 4 || r > band.outer + 4) return undefined;
  const angle = Math.atan2(pt.y - layout.cy, pt.x - layout.cx);
  if (layout.inGap(angle)) return undefined;
  const base = layout.baseOf(angle);
  return describeGc(track, base, doc, t);
}

export function CircularMapView({ doc }: Props) {
  const { t, i18n } = useTranslation('map');
  const {
    selection,
    selectedFeatureId,
    analysis,
    shownEnzymes,
    highlightedEnzymes,
    showCutSites,
    documentId,
    reveal,
    preview,
    showGc,
    gcWindow,
    hiddenFeatureTypes,
    expandedFeatureGroups,
    transcriptPicks,
  } = useEditorState();
  const gcOn = showGc && hasTool(doc, 'gc');
  const gcWindowBases = gcWindowFor(gcWindow, doc.length, true);
  const gcValues = useGcProfile(doc, gcWindowBases, gcOn);
  const gcTrack = useMemo(
    () =>
      gcOn && gcValues !== null && gcValues.length === doc.length
        ? { profile: gcValues, window: gcWindowBases }
        : null,
    [gcOn, gcValues, gcWindowBases, doc.length],
  );
  /** What the GC ring says under the pointer, as the canvas's tooltip. */
  const overlay = preview?.items ?? NO_OVERLAY;
  const edits = useEditDiff();
  const previewLanes = useMemo(() => overlayLanes(overlay, doc.length), [overlay, doc.length]);
  const wantedEnzymes = useMemo(
    () => withHighlighted(shownEnzymes, highlightedEnzymes),
    [shownEnzymes, highlightedEnzymes],
  );
  const cutSites = useMemo(
    () =>
      // Nothing ticked is the usual state of a large document (#271).
      showCutSites && analysis !== null && analysis.doc === doc && wantedEnzymes.size > 0
        ? (analysis.cutSites?.pick(wantedEnzymes) ?? [])
        : [],
    [analysis, doc, wantedEnzymes, showCutSites],
  );
  const cuts = useMemo(() => cutSites.map((site) => site.cut), [cutSites]);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [measuredSize, setMeasuredSize] = useState<typeof INITIAL_SIZE | null>(null);
  const size = measuredSize ?? INITIAL_SIZE;
  const measured = measuredSize !== null || typeof ResizeObserver === 'undefined';
  const [hover, setHover] = useState<Hover>(NO_HOVER);
  // A hovered change is an index into the diff it was found in; when the
  // diff changes under a still pointer it would name another change, so it
  // is let go until the pointer moves (#82).
  const [hoverEdits, setHoverEdits] = useState(edits);
  if (edits !== hoverEdits) {
    setHoverEdits(edits);
    if (hover.change !== null) setHover({ ...hover, change: null });
  }
  // A tab comes back zoomed where it was left (#33); a new one shows the whole circle.
  const [mapView, setMapView] = useState(() => recallView(documentId).map);
  const gesture = useRef<Gesture>({ kind: 'idle' });
  /** The labels the last frame drew, for the pointer to find (#25). */
  const drawnLabels = useRef<readonly DrawnLabel[]>([]);
  const hiddenLabels = useRef<MapRenderResult['hiddenLabels']>(null);
  const contacts = useRef(new Map<number, { x: number; y: number }>());

  const [viewportDocId, setViewportDocId] = useState(documentId);
  if (documentId !== viewportDocId) {
    setViewportDocId(documentId);
    setMapView(recallView(documentId).map);
  }

  // One transcript per picked gene (item 119), then copies and a gene's
  // transcript variants as one arc (item 115): the lanes, the arcs, the
  // labels and the hit tests all work from the grouped list.
  const grouped = useMemo(
    () =>
      groupFeatures(
        showTranscripts(
          drawableFeatures(doc.features.all(), hiddenFeatureTypes),
          planTranscripts(doc.features.all(), transcriptPicks, doc.length),
        ),
        doc.length,
        expandedFeatureGroups,
        selectedFeatureId,
        t,
      ),
    [doc, hiddenFeatureTypes, expandedFeatureGroups, transcriptPicks, selectedFeatureId, t],
  );
  const liveFeatures = grouped.features;
  const liveSet = useMemo(() => FeatureSet.from(liveFeatures), [liveFeatures]);
  const liveLanes = useMemo(
    () => assignLanes(liveFeatures, doc.length),
    [liveFeatures, doc.length],
  );
  // Removed features are ghosts in the lanes after the live ones (#27), so
  // the lanes follow the marks as well as the document.
  const lanes = useMemo(
    () =>
      lanesWithGhosts(
        liveFeatures,
        liveLanes,
        ghostFeatures(edits, hiddenFeatureTypes),
        doc.length,
      ),
    [liveFeatures, liveLanes, edits, hiddenFeatureTypes, doc.length],
  );
  const layout = useMemo(() => {
    const viewport = mapView?.viewport ?? FIT_VIEWPORT;
    const options = {
      width: size.width,
      height: size.height,
      laneCount: lanes.laneCount,
      ringWidth: RING_WIDTH,
      outerMargin: OUTER_MARGIN,
    };
    const first = new CircularLayout(doc.length, doc.topology, { ...options, viewport });
    // Pan is measured in pixels. Restore it against the actual ring radius,
    // including any change in maximum magnification when the pane resizes.
    const radius = first.baseRadius * Math.min(first.maxZoom, viewport.zoom);
    const ratio = mapView === undefined ? 1 : radius / mapView.radius;
    const clamped = clampViewport(
      { ...viewport, panX: viewport.panX * ratio, panY: viewport.panY * ratio },
      first.bounds,
    );
    return clamped.zoom === viewport.zoom &&
      clamped.panX === viewport.panX &&
      clamped.panY === viewport.panY
      ? first
      : new CircularLayout(doc.length, doc.topology, { ...options, viewport: clamped });
  }, [doc.length, doc.topology, size, lanes.laneCount, mapView]);

  // Handlers registered outside React (wheel) and fast gesture updates read
  // the latest layout through refs rather than re-binding on every render.
  const layoutRef = useRef(layout);
  const viewportRef = useRef(layout.viewport);
  useLayoutEffect(() => {
    layoutRef.current = layout;
    viewportRef.current = layout.viewport;
  }, [layout]);

  const commit = useCallback(
    (next: MapViewport): void => {
      viewportRef.current = next;
      const map = { viewport: next, radius: layoutRef.current.baseRadius * next.zoom };
      setMapView(map);
      rememberView(documentId, { map });
    },
    [documentId],
  );

  // Room kept around a fitted arc for its lanes and labels; matching the
  // fit-to-canvas margin means fitting the whole circle is exactly zoom 1.
  // The lanes may be narrower than asked when there are many (#308).
  const labelPad = Math.max(OUTER_MARGIN, 20 + lanes.laneCount * layout.ringWidth);

  const zoomTo = (start: number, end: number): void => {
    commit(fitRange(layout.bounds, start, end, doc.length, labelPad));
  };

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (el === null || typeof ResizeObserver === 'undefined') return;
    const update = (): void => {
      setMeasuredSize((prev) => {
        const width = Math.max(200, el.clientWidth);
        const height = Math.max(200, el.clientHeight);
        return prev?.width === width && prev.height === height ? prev : { width, height };
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const zoomBy = (factor: number): void => {
    const current = viewportRef.current;
    const next = zoomToArc(current, layout.bounds, current.zoom * factor);
    if (next !== current) commit(next);
    setHover(NO_HOVER);
    hideFollowTooltip();
  };
  useMapTrackpad(canvasRef, {
    radius: layout.radius,
    hasTouchContact: () => contacts.current.size > 0,
    zoomBy,
    rotateBy: (angle) => {
      const current = viewportRef.current;
      commit(rotateMap(current, (current.rotation ?? 0) + angle));
      setHover(NO_HOVER);
      hideFollowTooltip();
    },
  });

  // Keep a click on the map under the pointer. An off-screen position picked
  // in another view rotates into the upper arc at the current magnification.
  useEffect(() => {
    if (!measured || reveal === null || recallView(documentId).mapRevealNonce === reveal.nonce)
      return;
    rememberView(documentId, { mapRevealNonce: reveal.nonce });
    const current = layoutRef.current;
    if (reveal.target === 'sequence' || current.zoom <= 1) return;
    const pt = current.pointAt(reveal.position, current.radius);
    if (current.isOnCanvas(pt.x, pt.y, -20)) return;
    commit(focusArc(current.bounds, reveal.position, current.seqLength, current.zoom));
  }, [reveal, commit, documentId, measured]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (canvas === null || container === null) return;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(size.width * dpr);
    const h = Math.round(size.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const frame = requestAnimationFrame(() => {
      const { labels, hiddenLabels: hidden } = renderCircularMap(ctx, {
        doc,
        translate: t,
        locale: i18n.language,
        layout,
        lanes,
        features: liveFeatures,
        selection,
        cutSites,
        overlay,
        overlayLanes: previewLanes,
        edits,
        hiddenTypes: hiddenFeatureTypes,
        gc: gcTrack,
        hoveredFeatureId: hover.featureId,
        hoveredCut: hover.cut,
        highlightedEnzymes,
        hoveredChange: hover.change,
        width: size.width,
        height: size.height,
        devicePixelRatio: dpr,
        theme: readCircularTheme(container),
        sansFont: SANS_FONT,
        titleFont: TITLE_FONT,
      });
      drawnLabels.current = labels;
      hiddenLabels.current = hidden ?? null;
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    doc,
    gcTrack,
    layout,
    lanes,
    liveFeatures,
    selection,
    cutSites,
    highlightedEnzymes,
    overlay,
    previewLanes,
    edits,
    hiddenFeatureTypes,
    hover.featureId,
    hover.cut,
    hover.change,
    size,
    t,
    i18n.language,
  ]);

  const point = (
    e: ReactPointerEvent<HTMLCanvasElement> | ReactMouseEvent<HTMLCanvasElement>,
  ): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  /**
   * The clickable previewed span under the pointer, or null. The preview
   * ring sits just inside the backbone, so this is asked before the backbone
   * is, and only spans a panel marked clickable answer — otherwise a find
   * with 200 matches would shadow half the backbone.
   */
  const overlayIdAt = (x: number, y: number): string | null => {
    if (overlay.length === 0 || doc.length === 0) return null;
    const r = Math.hypot(x - layout.cx, y - layout.cy);
    const angle = Math.atan2(y - layout.cy, x - layout.cx);
    if (layout.inGap(angle)) return null;
    const position = layout.baseOf(angle);
    for (const span of overlay) {
      if (span.clickable !== true) continue;
      const lane = previewLanes.laneOf.get(span.id) ?? 0;
      const ring = overlayRingRadius(layout.radius, lane, previewLanes.laneCount);
      if (Math.abs(r - ring) > OVERLAY_HIT_PX) continue;
      if (overlayAt([span], doc.length, position) !== undefined) return span.id;
    }
    return null;
  };

  const featureAt = (lane: number, position: number): string | null =>
    featureAtLane(doc, lanes, layout, lane, position, liveSet);

  /**
   * Selects what an arc or a label stands for: the feature, or a group's
   * first member (item 115), which is the one the Features tab then offers
   * to rename, edit or remove; its notice there lists the others. A
   * transcripts row opens on a second click, once one of its transcripts is
   * selected, so a click alone never moves the lanes about; an open row
   * closes on a click.
   */
  const selectShown = (id: string): void => {
    const group = grouped.groups.get(id);
    if (group === undefined) {
      editorStore.selectFeature(id, { target: 'sequence' });
      return;
    }
    if (group.kind === 'transcripts') {
      const selected = group.members.some((m) => m.id === selectedFeatureId);
      if (group.expanded || selected) editorStore.toggleFeatureGroup(group.id);
    }
    const member = group.members[0];
    if (member !== undefined) editorStore.selectFeature(member.id, { target: 'sequence' });
  };

  /** What a group's arc stands for, as the pointer's tip (item 115); undefined over anything else. */
  const groupTipFor = (featureId: string | null): string | undefined => {
    const group = featureId === null ? undefined : grouped.groups.get(featureId);
    return group === undefined ? undefined : groupTip(group, doc.length, doc.topology, t);
  };

  /**
   * The cut site's tick or the change — a mark, a deletion's wedge or a
   * ghost (#27) — under a point, the cut site first; hover and click both
   * ask this, so they agree (#82).
   */
  const ringAt = (x: number, y: number): RingTarget | null =>
    ringTargetAt({ layout, lanes, edits, sansFont: SANS_FONT, cuts }, x, y);

  /** The caret at a cut, as a click on its label puts it (#25). */
  const caretAtCut = (position: number): void => {
    editorStore.setSelection({ start: position, end: position });
    editorStore.revealPosition(position, { target: 'sequence' });
  };

  /** The label under a point, if any: a label is a click target like the arc it names. */
  const labelAt = (x: number, y: number): DrawnLabel['target'] | null => {
    for (const { box, target } of drawnLabels.current)
      if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return target;
    return null;
  };

  /** The list of labels left out, when the point is on the `+N labels not shown` line (#292). */
  const hiddenTipAt = (x: number, y: number): string | undefined => {
    const hidden = hiddenLabels.current;
    if (hidden === null) return undefined;
    const { box } = hidden;
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
      ? hiddenLabelsTip(hidden.names, t)
      : undefined;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (e.button !== 0) {
      if (e.button === 1) e.preventDefault(); // suppress native middle-button autoscroll
      return;
    }
    const pt = point(e);
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      contacts.current.set(e.pointerId, pt);
      if (contacts.current.size === 2) {
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = { kind: 'pinch', prev: null };
        return;
      }
      if (contacts.current.size > 2) return;
    } else if (contacts.current.size > 0) return;
    // A tap, which has no hover, on the count lists what it counts (#292).
    const hiddenTip = hiddenTipAt(pt.x, pt.y);
    if (hiddenTip !== undefined) {
      followTooltip(hiddenTip, e.clientX, e.clientY);
      return;
    }
    // A label names what it is for, so clicking it does what clicking that
    // does: a feature's selects the feature, a cut site's puts the caret at
    // the cut (#25).
    const label = labelAt(pt.x, pt.y);
    if (label !== null) {
      if (label.kind === 'feature') selectShown(label.featureId);
      else caretAtCut(label.position);
      // A finger has no hover: the tapped label is outlined with its leader,
      // as a tap on the feature itself does (#42).
      if (e.pointerType === 'touch')
        setHover({
          featureId: label.kind === 'feature' ? label.featureId : null,
          cut: label.kind === 'cut' ? label.position : null,
          kind: 'label',
          change: null,
        });
      return;
    }
    const hit = layout.hitTest(pt.x, pt.y);
    // Cut sites and changes come after features, labels and the preview:
    // they are the lowest things on the map to answer a click (#27), a cut
    // site before a change under it, as hover has it (#82).
    const ring = ringAt(pt.x, pt.y);
    const change = ring?.kind === 'change' ? ring.change : null;
    const cut = ring?.kind === 'cut' ? ring.position : null;
    if (hit.kind === 'none' && ring === null) {
      e.currentTarget.setPointerCapture(e.pointerId);
      gesture.current = { kind: 'background', pointerId: e.pointerId, from: pt, moved: false };
      return;
    }
    if (hit.kind === 'lane') {
      const id = featureAt(hit.lane, hit.position);
      if (id !== null) {
        selectShown(id);
        // A finger has no hover, so the tap does what a pointer resting
        // there does: the feature's label comes back if the ring dropped
        // it, and stays until the next tap (`onPointerLeave` lets it be).
        if (e.pointerType === 'touch')
          setHover({ featureId: id, cut: null, kind: 'lane', change: null });
      } else if (change !== null) selectChange(change);
      return;
    }
    const spanId = overlayIdAt(pt.x, pt.y);
    if (spanId !== null) {
      editorStore.activatePreview(spanId);
      return;
    }
    if (hit.kind !== 'backbone') {
      if (cut !== null) caretAtCut(cut);
      else if (change !== null) selectChange(change);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      kind: 'select',
      pointerId: e.pointerId,
      anchor: hit.position,
      from: pt,
      moved: false,
      change,
      cut,
    };
    editorStore.setSelection({ start: hit.position, end: hit.position });
    editorStore.revealPosition(hit.position, { target: 'sequence' });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    const pt = point(e);
    const lastContact = contacts.current.get(e.pointerId);
    if (lastContact !== undefined) contacts.current.set(e.pointerId, pt);
    const g = gesture.current;
    if (g.kind === 'pinch') {
      if (lastContact === undefined) return;
      const [a, b] = [...contacts.current.values()];
      if (a === undefined || b === undefined) return;
      const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (g.prev !== null) {
        const bounds = layoutRef.current.bounds;
        const zoomed = zoomAround(
          viewportRef.current,
          bounds,
          g.prev.x,
          g.prev.y,
          dist / g.prev.dist,
        );
        commit(panBy(zoomed, bounds, mid.x - g.prev.x, mid.y - g.prev.y));
      }
      g.prev = { dist, ...mid };
      return;
    }
    if (g.kind !== 'idle') {
      if (g.pointerId !== e.pointerId) return;
      if (Math.hypot(pt.x - g.from.x, pt.y - g.from.y) > CLICK_SLOP) g.moved = true;
    }
    if (g.kind === 'background') {
      if (lastContact !== undefined && layoutRef.current.zoom > 1) {
        commit(
          panBy(
            viewportRef.current,
            layoutRef.current.bounds,
            pt.x - lastContact.x,
            pt.y - lastContact.y,
          ),
        );
      }
      return;
    }
    const hit = layout.hitTest(pt.x, pt.y);
    if (g.kind === 'select') {
      if (hit.kind === 'none') return;
      editorStore.setSelection(
        doc.isCircular
          ? clockwiseSelection(g.anchor, hit.position, doc.length)
          : selectionBetween(g.anchor, hit.position),
      );
      return;
    }
    const label = labelAt(pt.x, pt.y);
    const next: Hover =
      label !== null
        ? {
            featureId: label.kind === 'feature' ? label.featureId : null,
            cut: label.kind === 'cut' ? label.position : null,
            kind: 'label',
            change: null,
          }
        : ((): Hover => {
            const featureId = hit.kind === 'lane' ? featureAt(hit.lane, hit.position) : null;
            const ring = featureId === null ? ringAt(pt.x, pt.y) : null;
            return {
              featureId,
              cut: ring?.kind === 'cut' ? ring.position : null,
              kind: hit.kind,
              change: ring?.kind === 'change' ? ring.change : null,
            };
          })();
    const tip =
      hiddenTipAt(pt.x, pt.y) ??
      gcTipAt(layout, gcTrack, pt, doc, t) ??
      groupTipFor(next.featureId);
    if (tip === undefined) hideFollowTooltip();
    else followTooltip(tip, e.clientX, e.clientY);
    setHover((prev) =>
      prev.featureId === next.featureId &&
      prev.cut === next.cut &&
      prev.kind === next.kind &&
      sameChange(prev.change, next.change)
        ? prev
        : next,
    );
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>): void => {
    contacts.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    const g = gesture.current;
    if (g.kind === 'pinch') {
      if (contacts.current.size < 2) gesture.current = { kind: 'idle' };
      return;
    }
    if (g.kind === 'idle' || g.pointerId !== e.pointerId) return;
    gesture.current = { kind: 'idle' };
    if (e.type === 'pointercancel' || g.moved) return;
    const pt = point(e);
    if (Math.hypot(pt.x - g.from.x, pt.y - g.from.y) > CLICK_SLOP) return;
    if (g.kind === 'background') {
      editorStore.setSelection(null);
      setHover(NO_HOVER);
    } else {
      if (g.cut !== null) caretAtCut(g.cut);
      else if (g.change !== null) selectChange(g.change);
    }
  };

  const onDoubleClick = (e: ReactMouseEvent<HTMLCanvasElement>): void => {
    const pt = point(e);
    const hit = layout.hitTest(pt.x, pt.y);
    const label = labelAt(pt.x, pt.y);
    if (label?.kind === 'cut') return; // a cut site has nothing to zoom to
    if (label !== null || hit.kind === 'lane') {
      const id =
        label?.kind === 'feature'
          ? label.featureId
          : hit.kind === 'lane'
            ? featureAt(hit.lane, hit.position)
            : null;
      // A group's stand-in is in the drawn set, not the document.
      const feature = id === null ? undefined : liveSet.get(id);
      const extent = feature === undefined ? null : featureExtent(feature);
      if (extent !== null) {
        zoomTo(extent.start, extent.end);
        return;
      }
    }
    const zoom = layout.zoom * MAP_ZOOM_STEP;
    commit(
      hit.kind === 'backbone'
        ? focusArc(layout.bounds, hit.position, doc.length, zoom)
        : zoomToArc(viewportRef.current, layout.bounds, zoom),
    );
  };

  const cursor =
    hover.featureId !== null ||
    hover.kind === 'label' ||
    hover.change !== null ||
    hover.cut !== null
      ? 'pointer'
      : 'default';
  const hasRange = selection !== null && !isEmptyRange(selection);

  return (
    <div className="map-view">
      <MapZoomControls
        zoom={layout.zoom}
        maxZoom={layout.maxZoom}
        onZoomBy={zoomBy}
        rotation={{
          radians: layout.viewport.rotation ?? 0,
          onChange: (angle) => {
            commit(rotateMap(viewportRef.current, angle));
          },
        }}
        onFit={() => {
          commit(rotateMap(FIT_VIEWPORT, viewportRef.current.rotation ?? 0));
        }}
        zoomToSelection={{
          disabled: !hasRange,
          onClick: () => {
            if (selection !== null) zoomTo(selection.start, selection.end);
          },
        }}
      />
      <div ref={containerRef} className="map-view__drawing">
        <canvas
          ref={canvasRef}
          className="map-view__canvas"
          role="img"
          aria-label={t('mapOf', { name: doc.name })}
          style={{ width: size.width, height: size.height, cursor }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={onDoubleClick}
          onPointerLeave={(e) => {
            // A finger leaves the moment it lifts, and the label it brought
            // back would go with it.
            hideFollowTooltip();
            if (e.pointerType !== 'touch') setHover(NO_HOVER);
          }}
        />
      </div>
    </div>
  );
}
