import i18n from '@/i18n';
import type { DigestT } from './gelText';
import { type Enzyme, overhangKind, overhangLength } from '@/core';

/** Where a cut falls, in words, counting bases from the 5' end of the top strand's site. */
function where(cut: number, n: number, t: DigestT): string {
  if (cut < 0) return t('beforeSite', { n: -cut });
  if (cut > n) return t('pastSite', { n: cut - n });
  if (cut === 0) return t('beforeFirst');
  if (cut === n) return t('afterLast');
  return t('afterBase', { n: cut });
}

/** The enzyme written back in notation, as the dialog read it. */
export function notationOf(e: Enzyme): string {
  const n = e.site.length;
  const second = e.secondCut;
  if (second !== undefined) {
    return `(${-e.cutTop}/${-e.cutBottom})${e.site}(${second.cutTop - n}/${second.cutBottom - n})`;
  }
  if (e.cutTop >= 0 && e.cutTop <= n && e.cutBottom >= 0 && e.cutBottom <= n) {
    const marks: [number, string][] = [
      [e.cutTop, '^'],
      [e.cutBottom, '_'],
    ];
    // The later mark first, so the earlier index stays valid as marks go in.
    marks.sort((a, b) => b[0] - a[0] || (a[1] === '_' ? -1 : 1));
    let out = e.site;
    for (const [at, mark] of marks) out = out.slice(0, at) + mark + out.slice(at);
    return out;
  }
  return `${e.site}(${e.cutTop - n}/${e.cutBottom - n})`;
}

/** What the enzyme does to a piece of DNA, as lines for the dialog's preview. */
export function describeEnzyme(e: Enzyme, t: DigestT = i18n.getFixedT(null, 'digest')): string[] {
  const n = e.site.length;
  const lines = [
    t(e.palindromic ? 'palindrome' : 'notPalindrome', { site: e.site }),
    t('topBreak', { position: where(e.cutTop, n, t) }),
    t('bottomBreak', { position: where(e.cutBottom, n, t) }),
  ];
  const kind = overhangKind(e);
  if (e.secondCut !== undefined) {
    lines.push(
      t('otherBreak', {
        top: where(e.secondCut.cutTop, n, t),
        bottom: where(e.secondCut.cutBottom, n, t),
      }),
    );
  }
  if (kind === 'blunt') lines.push(t('bluntResult'));
  else {
    const inside = Math.min(e.cutTop, e.cutBottom) >= 0 && Math.max(e.cutTop, e.cutBottom) <= n;
    const bases = inside
      ? ` (${e.site.slice(Math.min(e.cutTop, e.cutBottom), Math.max(e.cutTop, e.cutBottom))})`
      : '';
    lines.push(t('overhangResult', { length: overhangLength(e), kind, bases }));
  }
  return lines;
}
