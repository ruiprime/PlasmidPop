import { readFileSync } from 'node:fs';

// `?raw` gives an empty string here: Vitest stubs CSS imports. Read the file.
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

/** The declarations of the first rule whose selector is exactly `selector`. */
function rule(selector: string): string {
  const at = styles.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`no rule for ${selector}`);
  const open = styles.indexOf('{', at);
  const close = styles.indexOf('}', open);
  return styles.slice(open + 1, close);
}

describe('the visually-hidden utility (#100)', () => {
  // Absolute positioning would place it at its static position with the page
  // as its containing block, since nothing above it is positioned. Inside a
  // list that scrolls inside itself — the fragments of a digest — the hidden
  // live region of a row then sits far down the document instead of being
  // clipped by the list, and the window itself gets a scrollbar. A fixed box
  // is outside the page's scrollable overflow, whatever is above it.
  it('is fixed, so it cannot escape a scrolling list and lengthen the page', () => {
    const declarations = rule('.visually-hidden');
    expect(declarations).toMatch(/position:\s*fixed/);
    expect(declarations).not.toMatch(/position:\s*absolute/);
  });

  it('is still a pixel, clipped, and out of the way', () => {
    const declarations = rule('.visually-hidden');
    expect(declarations).toMatch(/width:\s*1px/);
    expect(declarations).toMatch(/height:\s*1px/);
    expect(declarations).toMatch(/clip:\s*rect\(0 0 0 0\)/);
    expect(declarations).toMatch(/overflow:\s*hidden/);
  });
});

describe('the application menu layout', () => {
  it('aligns its controls at the start of the header', () => {
    expect(rule('.toolbar')).toMatch(/justify-content:\s*flex-start/);
    expect(rule('.toolbar__menus')).toMatch(/display:\s*flex/);
  });

  it('lets long document details shrink beside the menu', () => {
    expect(rule('.toolbar__doc')).toMatch(/min-width:\s*0/);
    expect(rule('.toolbar__meta')).toMatch(/text-overflow:\s*ellipsis/);
  });
});

describe('the view switch menu (#495)', () => {
  // The toolbar renders the menu or the three-way control by VIEW_MENU_QUERY,
  // so the stylesheet may not hide one with the other's media query: a rule
  // on the query would bring back two copies of the control.
  it('has no stylesheet rule of its own on the 900 px it changes at', () => {
    expect(styles).not.toMatch(/@media[^{]*max-width:\s*899px/);
  });

  it('shows the drawing on its button below 900 px, inside the icon range', () => {
    expect(styles).toMatch(
      /@media \(min-width: 601px\) and \(max-width: 1160px\) \{\s*\.toolbar__icon/,
    );
  });
});
