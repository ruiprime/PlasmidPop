import { hostLabel } from './enzymeRows';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';

import { type FragmentEnd, type PartialFragment, type SeqDocument, formatSpan } from '@/core';

import { copiesOnShelf } from '../shelfPieces';
import { editorStore } from '../state/editorStore';
import { useRemembered } from '../state/panelMemory';
import { useEditorState } from '../state/useEditorStore';
import { fragmentId, shelve, useDigestPieces } from './digestPieces';
import { useRowCursor } from './useRowCursor';
import { useRowWindow } from './useRowWindow';
import { TableSpacer } from './TableSpacer';

/** Height assumed for a row not yet measured, in pixels: one line of text. */
const ROW_ESTIMATE = 32;

/** How long Add reads "Added ✓" after a click. */
const ADDED_MS = 1500;

/** Features named in a row before "+N more"; the tooltip has them all. */
const FEATURES_SHOWN = 3;

/** One end of a piece: the enzyme that cut it, the overhang it left, and what that is. */
function EndCell({ end }: { readonly end: FragmentEnd }) {
  const { t } = useTranslation('digest');
  const shape = end.kind === 'blunt' ? t('blunt') : end.kind === "5'" ? '5′' : '3′';
  const description = [shape, end.overhang.toUpperCase()].filter(Boolean).join(' ');
  return (
    <td
      data-tip={
        end.enzyme === null ? t('endShape', { shape: description }) : `${end.enzyme} ${description}`
      }
    >
      {end.enzyme ?? t('end')} <span className="dnote">{shape}</span>
      {end.overhang !== '' && <span className="panel__mono"> {end.overhang.toUpperCase()}</span>}
    </td>
  );
}

/** **Add**, which says so for a moment, and **Add again** for a piece already on the shelf. */
function AddButton({
  fragment,
  source,
  onShelf,
}: {
  readonly fragment: PartialFragment;
  readonly source: SeqDocument;
  /** Copies of this piece on the shelf now. */
  readonly onShelf: number;
}) {
  const { t } = useTranslation('digest');
  // A second copy is allowed (a tandem insert is a real assembly) but should
  // be meant: the row says it is on the shelf, and the button says "again".
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => {
      setAdded(false);
    }, ADDED_MS);
    return () => {
      window.clearTimeout(t);
    };
  }, [added]);
  return (
    <>
      <button
        type="button"
        className={`button button--quiet button--small fragment__add${added ? ' fragment__add--done' : ''}`}
        data-tip={onShelf > 0 ? t('addCopy') : t('addTip')}
        onClick={() => {
          shelve(fragment, source);
          setAdded(true);
        }}
      >
        {added ? t('added') : onShelf > 0 ? t('again') : t('add')}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {added ? t('addedLive', { length: fragment.sequence.length.toLocaleString() }) : ''}
      </span>
      {onShelf > 0 && (
        <span className="fragment__shelved" data-tip={t('shelfCopies')}>
          {' '}
          {t('onShelf')}
          {onShelf > 1 ? ` ×${String(onShelf)}` : ''}
        </span>
      )}
    </>
  );
}

/**
 * The Digest page's table of the pieces the ticked enzymes cut (item 133,
 * E5): one row for each, largest first, with its length, where it is, the
 * enzyme and the overhang at each end, the features it carries, and **Add**
 * to put it on the shelf. The pointer or the keyboard on a row lights the
 * piece on both views; a click selects it. The same pieces as the Cloning
 * tab's rows, from the same `useDigestPieces`, and with the **Partial
 * digest** the tab no longer has room for.
 */
export function DigestFragments({ doc }: { readonly doc: SeqDocument }) {
  const { t } = useTranslation('digest');
  const { showCutSites, documentId, shelf } = useEditorState();
  const [partial, setPartial] = useRemembered('enzymes.partial', documentId, false);
  const { ready, listed, total, blocked, enzymesUsed, setHovered } = useDigestPieces(doc, {
    partial,
    alwaysPreview: true,
  });
  const [picked, setPicked] = useState<string | null>(null);

  const keys = useMemo(() => listed.map(fragmentId), [listed]);
  const { first, end, padTop, padBottom, attachScroller, attachRow, scrollToIndex } = useRowWindow(
    keys,
    ROW_ESTIMATE,
  );
  const { body, cursor, setCursor, onKeyDown } = useRowCursor(listed.length, scrollToIndex);
  const columns = partial ? 8 : 7;

  const select = (f: PartialFragment): void => {
    setPicked(fragmentId(f));
    editorStore.setSelection(f.range);
    editorStore.revealPosition(f.range.start);
  };

  return (
    <div className="dig-frag">
      {!ready ? (
        <p className="panel__note">{t('scanning')}</p>
      ) : enzymesUsed.length === 0 && blocked.ticked > 0 ? (
        <p className="panel__note panel__note--warn">
          {t('allBlocked', {
            names: blocked.enzymes.join(', '),
            doc: doc.name,
            host: hostLabel(doc.methylation, t),
          })}
        </p>
      ) : enzymesUsed.length === 0 ? (
        <p className="panel__note">
          {t('noCut', { doc: doc.name })}
          {doc.isCircular ? '' : t('uncutMolecule')}
        </p>
      ) : (
        <p className="panel__note" role="status">
          {t('fragmentStatus', {
            fragments: t(partial ? 'partialCount' : 'fragmentCount', {
              count: total,
              size: total.toLocaleString(),
            }),
            limited:
              total > listed.length
                ? t('fragmentLimit', { shown: listed.length.toLocaleString() })
                : '',
          })}
        </p>
      )}
      {ready && enzymesUsed.length > 0 && (
        <label className="toggle" data-tip={t('partialTip')}>
          <input
            type="checkbox"
            checked={partial}
            onChange={(e) => {
              setPartial(e.target.checked);
              setHovered(null);
              setPicked(null);
            }}
          />
          {t('partial')}
        </label>
      )}
      {enzymesUsed.length > 0 && blocked.sites > 0 && (
        <p className="panel__note panel__note--quiet">
          {t('someBlocked', {
            count: blocked.sites,
            enzymes: blocked.enzymes.join(', '),
            doc: doc.name,
            host: hostLabel(doc.methylation, t),
          })}
        </p>
      )}
      {!showCutSites && enzymesUsed.length > 0 && <p className="panel__note">{t('hiddenSites')}</p>}
      {listed.length > 0 && (
        <div className="tablewrap dig-frag__scroll" ref={attachScroller}>
          <table className="wst dt" role="grid" aria-label={t('fragments')}>
            <thead>
              <tr>
                <th className="wst__th wst__n" data-tip={t('largestFirst')}>
                  #
                </th>
                <th className="wst__th wst__n">{t('length')}</th>
                <th className="wst__th" data-tip={t('spanTip')}>
                  {t('span')}
                </th>
                {partial && (
                  <th className="wst__th" data-tip={t('uncutTip')}>
                    {t('uncut')}
                  </th>
                )}
                <th className="wst__th" data-tip={t('leftTip')}>
                  {t('leftEnd')}
                </th>
                <th className="wst__th" data-tip={t('rightTip')}>
                  {t('rightEnd')}
                </th>
                <th className="wst__th">{t('features')}</th>
                <th className="wst__th" aria-label={t('shelf')} />
              </tr>
            </thead>
            <tbody ref={body} onKeyDown={onKeyDown}>
              {padTop > 0 && <TableSpacer height={padTop} columns={columns} />}
              {listed.slice(first, end).map((f, k) => {
                const i = first + k;
                const id = keys[i] ?? '';
                const names = [
                  ...new Set(f.features.map((feat) => (feat.name === '' ? feat.type : feat.name))),
                ];
                const on = id === picked;
                return (
                  <tr
                    key={id}
                    ref={attachRow(id)}
                    className={`cand${on ? ' is-selected' : ''}`}
                    data-row={i}
                    tabIndex={i === cursor ? 0 : -1}
                    aria-selected={on}
                    data-tip={t('selectFragment')}
                    onMouseEnter={() => {
                      setHovered(id);
                    }}
                    onMouseLeave={() => {
                      setHovered((h) => (h === id ? null : h));
                    }}
                    onFocus={() => {
                      setCursor(i);
                      setHovered(id);
                    }}
                    onBlur={() => {
                      setHovered((h) => (h === id ? null : h));
                    }}
                    onClick={(e) => {
                      if (e.target instanceof Element && e.target.closest('button') !== null) {
                        return;
                      }
                      select(f);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.target === e.currentTarget) {
                        e.preventDefault();
                        select(f);
                      }
                    }}
                  >
                    <td className="wst__n">{(i + 1).toLocaleString()}</td>
                    <td className="wst__n">{f.sequence.length.toLocaleString()} bp</td>
                    <td>{formatSpan(f.range, doc.length)}</td>
                    {partial && (
                      <td className={f.uncut > 0 ? 'dt__warn' : undefined}>
                        {f.uncut > 0 ? t('uncutCount', { count: f.uncut }) : ''}
                      </td>
                    )}
                    <EndCell end={f.left} />
                    <EndCell end={f.right} />
                    <td className="dig-frag__features" data-tip={names.join(', ') || undefined}>
                      {names.slice(0, FEATURES_SHOWN).join(', ')}
                      {names.length > FEATURES_SHOWN
                        ? t('moreFeatures', { count: names.length - FEATURES_SHOWN })
                        : ''}
                    </td>
                    <td className="dig-frag__add">
                      <AddButton fragment={f} source={doc} onShelf={copiesOnShelf(shelf, f)} />
                    </td>
                  </tr>
                );
              })}
              {padBottom > 0 && <TableSpacer height={padBottom} columns={columns} />}
            </tbody>
          </table>
        </div>
      )}
      <div className="panel__links">
        <button
          type="button"
          className="link panel__door"
          data-tip={t('benchTip')}
          onClick={() => {
            editorStore.showBench('link');
          }}
        >
          {t('openBench')}
        </button>
      </div>
    </div>
  );
}
