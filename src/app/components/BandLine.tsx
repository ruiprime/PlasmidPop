import { useTranslation } from 'react-i18next';
import { type DigestProfile } from '@/core';

import { bandSizes, gelProblems } from './gelText';
import { useGelOptions } from '../state/useGel';

/**
 * The bands this enzyme alone would give, which is what a diagnostic digest
 * is actually chosen by: a cut count says nothing about whether the pieces
 * can be told apart. Bands that would run together, or off the end of the
 * gel, are said rather than left to be worked out from the numbers.
 */
export function BandLine({ profile }: { readonly profile: DigestProfile | null }) {
  if (profile === null) return null;
  return <BandLineOf profile={profile} />;
}

function BandLineOf({ profile }: { readonly profile: DigestProfile }) {
  const { t } = useTranslation('digest');
  const problems = gelProblems(profile, useGelOptions(), t);
  // A single cutter gives one band and no warning: it linearises the
  // plasmid, which is what it is for. The mark is for a lane that hides
  // something, not for one with nothing to say.
  const clear = !profile.misleading;
  return (
    <span
      className={`enzyme-row__bands${clear ? '' : ' enzyme-row__bands--muddy'}`}
      data-tip={t('gelTip', {
        sizes: bandSizes(profile, t, 12),
        problems: clear ? '' : ` — ${problems.join(t('listSeparator'))}`,
      })}
    >
      {bandSizes(profile, t)}
      {clear ? '' : ' ⚠'}
    </span>
  );
}
