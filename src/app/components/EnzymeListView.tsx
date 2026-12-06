import { useTranslation } from 'react-i18next';
import {
  type SeqDocument,
  type HostMethylationState,
  describeHost,
  hostMarksFromBits,
  isHostMethylationSensitive,
} from '@/core';

import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { BandLine } from './BandLine';
import { type EnzymeList } from './enzymeList';
import {
  MAX_SHOW_LISTED,
  MAX_SITES_SHOWN,
  blockedSiteNote,
  cutSiteTip,
  hostLabel,
  countMarked,
  describeEnzyme,
  describeOthers,
  describeSite,
  firstSites,
  selectCutSite,
  tickRow,
} from './enzymeRows';

/**
 * The strains a document can say it came from (#45). Not every combination
 * a lab could make, but the four a digest is planned against: the ordinary
 * one, either knockout, and DNA that was never in a cell.
 */
const HOSTS: readonly HostMethylationState[] = [
  { dam: true, dcm: true },
  { dam: true, dcm: false },
  { dam: false, dcm: true },
  { dam: false, dcm: false },
];

/**
 * "1 of 2 sites blocked by Dam/Dcm", under a row whose enzyme would not cut
 * every site it has in DNA grown in an ordinary E. coli strain (#17).
 */
function MethylationNote({ count, of }: { readonly count: number; readonly of: number }) {
  const { t } = useTranslation('digest');
  if (count === 0) return null;
  return (
    <span className="enzyme-row__methylation" data-tip={t('blockedTip')}>
      {blockedSiteNote(of, count, t)}
    </span>
  );
}

/**
 * Where the DNA was grown (#45): a document fact that changes every digest,
 * so the workspace carries it in its head on every page.
 */
export function GrownIn({
  doc,
  className,
}: {
  readonly doc: SeqDocument;
  readonly className?: string;
}) {
  const { t } = useTranslation('digest');
  return (
    <label className={className} data-tip={t('hostTip')}>
      <span>{t('grownIn')}</span>
      <select
        className="panel__select"
        aria-label={t('hostSelect')}
        value={describeHost(doc.methylation)}
        onChange={(e) => {
          const chosen = HOSTS.find((h) => describeHost(h) === e.target.value);
          if (chosen !== undefined) {
            editorStore.apply({ type: 'setMethylation', methylation: chosen });
          }
        }}
      >
        {HOSTS.map((h) => (
          <option key={describeHost(h)} value={describeHost(h)}>
            {hostLabel(h, t)}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The two notes a hidden or empty tick state needs: cut sites are hidden in
 * the views, and nothing is ticked, with the way to tick what a digest
 * wants. The slim panel shows them too, over its few rows.
 */
export function EnzymeNotes({ list }: { readonly list: EnzymeList }) {
  const { t } = useTranslation('digest');
  const { showCutSites, shownEnzymes } = useEditorState();
  const { ready, cutters, offerFilter, offered } = list;
  return (
    <>
      {!showCutSites && (
        <p className="panel__note">
          {t('hiddenMap')}{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              editorStore.setShowCutSites(true);
            }}
          >
            {t('showCutSites')}
          </button>
        </p>
      )}
      {ready && shownEnzymes.size === 0 && cutters > 0 && (
        <p className="panel__note">
          {t('noEnzymes')}{' '}
          {offered.length > 0 && offered.length <= MAX_SHOW_LISTED && (
            <>
              <button
                type="button"
                className="link"
                onClick={() => {
                  editorStore.setShownEnzymes(offered);
                }}
              >
                {t('tickMatching', { count: offered.length, phrase: t(`phrase-${offerFilter}`) })}
              </button>
              .
            </>
          )}
        </p>
      )}
    </>
  );
}

/** One enzyme's row: ticked or not, its site, where it cuts, and the bands it would give. */
export function EnzymeRow({
  row: { enzyme, members, count, site, host: marks, profile },
  doc,
  shownEnzymes,
  liRef,
}: {
  readonly row: EnzymeList['rows'][number];
  readonly doc: SeqDocument;
  readonly shownEnzymes: ReadonlySet<string>;
  readonly liRef?: (el: HTMLElement | null) => void;
}) {
  const { t } = useTranslation('digest');
  return (
    <li className="enzyme-row" ref={liRef}>
      <label className="enzyme-row__toggle" data-tip={t('tickTip')}>
        <input
          type="checkbox"
          checked={members.some((e) => shownEnzymes.has(e.name))}
          onChange={(e) => {
            tickRow(enzyme, members, shownEnzymes, e.target.checked);
          }}
        />
        <span className="enzyme-row__name">{enzyme.name}</span>
        {members.length > 1 && (
          <span
            className="enzyme-row__more"
            data-tip={t('sameSite', { names: describeOthers(enzyme, members, t) })}
          >
            {' '}
            +{members.length - 1}
          </span>
        )}
      </label>
      <span className="enzyme-row__site" data-tip={describeEnzyme(enzyme, t)}>
        {enzyme.site}
      </span>
      <span className="enzyme-row__cuts">
        {firstSites(site, count).map((s, i) => {
          // Dam or Dcm inside this site in DNA from a methylating
          // strain; see `hostMethylationAt`.
          const host = hostMarksFromBits(marks[i] ?? 0);
          return (
            <button
              key={i}
              type="button"
              className={`link link--mono${host.length > 0 ? ' link--methylated' : ''}`}
              data-tip={cutSiteTip(enzyme.name, describeSite(s, doc), host, t)}
              onClick={() => {
                selectCutSite(s);
              }}
            >
              {describeSite(s, doc)}
              {host.length > 0 && <sup>m</sup>}
            </button>
          );
        })}
        {count > MAX_SITES_SHOWN && (
          <span
            className="enzyme-row__more"
            data-tip={t('totalCuts', { name: enzyme.name, count })}
          >
            +{count - MAX_SITES_SHOWN}
          </span>
        )}
      </span>
      <MethylationNote
        count={isHostMethylationSensitive(enzyme.name) ? countMarked(marks) : 0}
        of={count}
      />
      <BandLine profile={profile()} />
    </li>
  );
}
