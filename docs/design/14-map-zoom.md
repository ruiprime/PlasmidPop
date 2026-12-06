# 14. Circular map zoom

Scrolling rotates the circular map. The toolbar above the canvas has separate
zoom and rotation sliders with step buttons. Toolbar zoom brings the visible arc
into focus. Fit shows the whole circle and Sel fits the selected range.
Touch pinch zooms around the fingers, dragging pans a zoomed map, and a
double-click fits a feature. Lane widths and fonts stay readable as ruler
ticks get denser (`src/view/circular/viewport.ts`, `CircularMapView.tsx`).
