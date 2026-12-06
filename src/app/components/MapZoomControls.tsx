import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

/** One zoom step of the toolbar buttons and of a double-click, shared by both maps. */
export const MAP_ZOOM_STEP = 1.6;

interface Props {
  readonly zoom: number;
  readonly maxZoom: number;
  readonly onZoomBy: (factor: number) => void;
  readonly rotation: { readonly radians: number; readonly onChange: (radians: number) => void };
  readonly onFit: () => void;
  /** The editor's map has a selection to zoom to; the Bench's product has none. */
  readonly zoomToSelection?: { readonly disabled: boolean; readonly onClick: () => void };
}

interface StepButtonProps {
  readonly label: string;
  readonly symbol: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

function StepButton({ label, symbol, onClick, disabled }: StepButtonProps) {
  return (
    <button
      type="button"
      className="button button--quiet map-view__control map-view__step"
      data-tip={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {symbol}
    </button>
  );
}

function rangeFill(percent: number): CSSProperties {
  return { '--range-fill': `${percent}%` } as CSSProperties;
}

export function MapZoomControls({
  zoom,
  maxZoom,
  onZoomBy,
  rotation,
  onFit,
  zoomToSelection,
}: Props) {
  const { t } = useTranslation('map');
  const zoomed = zoom > 1;
  const zoomText = `${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom).toString()}×`;
  // Equal slider distances multiply the scale equally, even on very long maps.
  const zoomPercent = maxZoom > 1 ? Math.round((100 * Math.log(zoom)) / Math.log(maxZoom)) : 0;
  const degrees = ((((rotation.radians * 180) / Math.PI) % 360) + 360) % 360;
  // 360° and 0° are the same orientation. Giving each degree just one stop keeps
  // the thumb at the right edge when the user drags all the way to the end.
  const rotationStop = Math.min(359, Math.round(degrees));
  const rotationStep = Math.PI / 12 / zoom;

  return (
    <div className="map-view__controls" role="toolbar" aria-label={t('navigation')}>
      <div className="map-view__slider-group" role="group" aria-label={t('zoom')}>
        <StepButton
          label={t('zoomOut')}
          symbol="−"
          disabled={!zoomed}
          onClick={() => {
            onZoomBy(1 / MAP_ZOOM_STEP);
          }}
        />
        <input
          type="range"
          className="map-view__slider"
          aria-label={t('zoomLevel')}
          aria-valuetext={zoomText}
          data-tip={t('zoomValue', { value: zoomText })}
          min={0}
          max={100}
          step={1}
          value={zoomPercent}
          disabled={maxZoom <= 1}
          style={rangeFill(zoomPercent)}
          onChange={(event) => {
            onZoomBy(maxZoom ** (event.currentTarget.valueAsNumber / 100) / zoom);
          }}
        />
        <StepButton
          label={t('zoomIn')}
          symbol="+"
          disabled={zoom >= maxZoom}
          onClick={() => {
            onZoomBy(MAP_ZOOM_STEP);
          }}
        />
      </div>
      <div className="map-view__slider-group" role="group" aria-label={t('rotation')}>
        <StepButton
          label={t('rotateLeft')}
          symbol="←"
          onClick={() => {
            rotation.onChange(rotation.radians - rotationStep);
          }}
        />
        <input
          type="range"
          className="map-view__slider"
          aria-label={t('mapRotation')}
          aria-valuetext={`${rotationStop}°`}
          data-tip={t('rotationValue', { degrees: rotationStop })}
          min={0}
          max={359}
          step={1}
          value={rotationStop}
          style={rangeFill((rotationStop / 359) * 100)}
          onChange={(event) => {
            rotation.onChange((event.currentTarget.valueAsNumber * Math.PI) / 180);
          }}
        />
        <StepButton
          label={t('rotateRight')}
          symbol="→"
          onClick={() => {
            rotation.onChange(rotation.radians + rotationStep);
          }}
        />
      </div>
      <div className="map-view__actions">
        {zoomed && (
          <span className="map-view__zoom" aria-live="polite">
            {zoomText}
          </span>
        )}
        {zoomToSelection !== undefined && (
          <button
            type="button"
            className="button button--quiet map-view__control"
            data-tip={t('zoomToBases')}
            aria-label={t('zoomToSelection')}
            disabled={zoomToSelection.disabled}
            onClick={zoomToSelection.onClick}
          >
            {t('selection')}
          </button>
        )}
        <button
          type="button"
          className="button button--quiet map-view__control"
          data-tip={t('showWholeMap')}
          aria-label={t('showWholeMap')}
          disabled={!zoomed}
          onClick={onFit}
        >
          {t('fit')}
        </button>
      </div>
    </div>
  );
}
