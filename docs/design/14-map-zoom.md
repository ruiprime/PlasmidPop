# 14. Circular map zoom

Scrolling rotates the circular map. The toolbar above the canvas has separate
zoom and rotation sliders with step buttons. Toolbar zoom brings the visible arc
into focus. Fit shows the whole circle and Sel fits the selected range.
Dragging along the backbone selects a range, and a double-click fits a feature.
On a touch screen, pinch to zoom and drag empty space with one finger to pan
the enlarged map. Lane widths and fonts stay readable as ruler
ticks get denser (`src/view/circular/viewport.ts`, `CircularMapView.tsx`).
