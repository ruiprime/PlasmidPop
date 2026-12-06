import type { TFunction } from 'i18next';

import {
  type DigestProfile,
  type GelOptions,
  bandProblems,
  describeBands,
  formatInt,
} from '@/core';

export type DigestT = TFunction<'digest'>;

export function bandSizes(profile: DigestProfile, t: DigestT, max = 4): string {
  return describeBands(profile, max, (count) => t('extraBands', { count }));
}

export function gelProblems(profile: DigestProfile, gel: GelOptions, t: DigestT): string[] {
  return bandProblems(profile, gel, {
    oneBand: () => t('noSeparation'),
    together: (sizes) => t('comigrating', { sizes: sizes.map(formatInt).join(t('and')) }),
    shared: (fragments, bands) => t('sharedBands', { fragments, bands }),
    small: (count, min) => t('smallBands', { count, min: formatInt(min) }),
    large: (count, max) => t('largeBands', { count, max: formatInt(max) }),
  });
}
