import { type RefObject, useEffect, useEffectEvent } from 'react';

/** Scroll the backbone by the same screen distance at every magnification. */
export function useMapWheelRotation(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  radius: number,
  rotateBy: (angle: number) => void,
  enabled = true,
): void {
  const rotate = useEffectEvent((event: WheelEvent, canvas: HTMLCanvasElement) => {
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (delta !== 0) rotateBy((delta * unit) / radius);
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || canvas === null) return;
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      rotate(event, canvas);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [canvasRef, enabled]);
}
