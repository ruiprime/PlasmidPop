import type { ReactNode } from 'react';

/** Line drawings for the edit bar's compact view selector. */
const PATHS = {
  // The three views (#495): lines of text, a ring with its origin tick, and the two side by side.
  viewSequence: 'M2 3.5h12M2 6.5h12M2 9.5h12M2 12.5h7',
  viewMap: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 1v3.5',
  viewBoth: 'M2 3h12v10H2zM7 3v10M9 6h3M9 8.5h3M9 11h3',
} as const;

export type ToolbarIconName = keyof typeof PATHS;

/**
 * A toolbar button's content: the words, and a drawing that stands in for
 * them where the toolbar is narrow (`.toolbar__label` and `.toolbar__icon`,
 * switched by one media query in styles.css). The button must carry its own
 * `aria-label`, since the hidden words leave it unnamed.
 */
export function ToolbarContent({
  icon,
  children,
}: {
  readonly icon: ToolbarIconName;
  readonly children: ReactNode;
}) {
  return (
    <>
      <svg className="toolbar__icon" viewBox="0 0 16 16" aria-hidden="true">
        <path d={PATHS[icon]} />
      </svg>
      <span className="toolbar__label">{children}</span>
    </>
  );
}
