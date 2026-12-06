import type { ViewMode } from '../state/editorStore';
import type { ToolbarIconName } from './ToolbarIcon';

/** The three views in the switch's order, with the drawing each is shown by. */
export const VIEWS: readonly { mode: ViewMode; icon: ToolbarIconName }[] = [
  { mode: 'sequence', icon: 'viewSequence' },
  { mode: 'map', icon: 'viewMap' },
  { mode: 'both', icon: 'viewBoth' },
];
