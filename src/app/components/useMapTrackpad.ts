import { type RefObject, useEffect, useEffectEvent } from 'react';

interface MapTrackpadOptions {
  radius: number;
  rotateBy: (angle: number) => void;
  zoomBy: (factor: number) => void;
  hasTouchContact: () => boolean;
  enabled?: boolean;
}

/** Scroll moves the backbone along the arc; pinch uses the toolbar's zoom. */
export function useMapTrackpad(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { radius, rotateBy, zoomBy, hasTouchContact, enabled = true }: MapTrackpadOptions,
): void {
  const rotate = useEffectEvent((pixels: number) => {
    if (pixels !== 0) rotateBy(pixels / radius);
  });
  const pinch = useEffectEvent((factor: number) => {
    // Direct touchscreen pinches already have their own pointer and midpoint tracking.
    if (factor !== 1 && !hasTouchContact()) zoomBy(factor);
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || canvas === null) return;
    let gestureScale: number | null = null;
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      if (gestureScale !== null) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      if (event.ctrlKey) {
        // Browsers encode a trackpad pinch as a Ctrl+wheel with a logarithmic delta.
        pinch(Math.exp((-event.deltaY * unit) / 100));
      } else {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        rotate(delta * unit);
      }
    };

    // Safari also exposes a cumulative scale. Consume just the change since the
    // previous event, so reversing a pinch works immediately even at the zoom limit.
    const onGestureStart = (event: Event): void => {
      event.preventDefault();
      gestureScale = 1;
    };
    const onGestureChange = (event: Event): void => {
      if (gestureScale === null) return;
      event.preventDefault();
      const scale = 'scale' in event ? event.scale : undefined;
      if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) return;
      pinch(scale / gestureScale);
      gestureScale = scale;
    };
    const onGestureEnd = (event: Event): void => {
      event.preventDefault();
      gestureScale = null;
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('gesturestart', onGestureStart, { passive: false });
    canvas.addEventListener('gesturechange', onGestureChange, { passive: false });
    canvas.addEventListener('gestureend', onGestureEnd, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('gesturestart', onGestureStart);
      canvas.removeEventListener('gesturechange', onGestureChange);
      canvas.removeEventListener('gestureend', onGestureEnd);
    };
  }, [canvasRef, enabled]);
}
