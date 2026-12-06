import { type DocumentEnds, type StrandEnd, describeEnds } from '@/core';

/** The interactive map supplies its active language. Headless renderers keep their English labels. */
export type MapTranslate = (
  key: string,
  ...options: [] | [values: Record<string, string | number>]
) => string;

export function describeMapEnds(ends: DocumentEnds | null, t?: MapTranslate): string {
  if (!t) return describeEnds(ends);
  if (ends === null) return t('bluntEnds');
  const describe = (end: StrandEnd): string => {
    const shape =
      end.kind === 'blunt'
        ? t('blunt')
        : `${end.kind === "5'" ? '5′' : '3′'} ${end.overhang.toUpperCase()}`;
    return end.enzyme === null
      ? t('end', { shape })
      : t('enzymeEnd', { enzyme: end.enzyme, shape });
  };
  return `${describe(ends.left)} / ${describe(ends.right)}`;
}
