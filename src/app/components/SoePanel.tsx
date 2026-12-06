import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';

import {
  type SoeDesign,
  type SoeFragment,
  type SoePrimer,
  SOE_DEFAULTS,
  designOverlapExtension,
  recordOverlapExtension,
} from '@/core';

import { AssemblyProblemNote } from './AssemblyProblemNote';
import { analytics } from '../analytics';
import { fusionContext, openCloneCheck } from '../cloneCheck';
import { SOE_MAX_FRAGMENTS, SOE_OVERLAP_TMS, type SoeSlot } from '../state/benchSettings';
import { cloningDocuments, editorStore } from '../state/editorStore';
import { savePrimers } from '../state/primerCollection';
import { useEditorState } from '../state/useEditorStore';
import { AssemblyWarnings } from './AssemblyWarnings';
import { BenchProduct } from './BenchProduct';
import { insertChoices } from './insertChoices';
import { PrimerLine } from './PrimerLine';
import { ProductSummary } from './ProductSummary';

function PrimerRow({ primer }: { readonly primer: SoePrimer }) {
  const { t } = useTranslation('bench', { keyPrefix: 'assembly' });
  return (
    <PrimerLine
      label={primer.name}
      sequence={primer.sequence}
      copyLabel={t('soeCopy', {
        name: primer.name,
        strand: t(primer.strand === 'forward' ? 'forwardStrand' : 'reverseStrand'),
      })}
    >
      {t(primer.role === 'outer' ? 'soeOuter' : 'soeInner', {
        length: primer.sequence.length,
        strand: t(primer.strand === 'forward' ? 'forwardStrand' : 'reverseStrand'),
        tail: primer.tail.length,
        anneal: primer.annealLength,
        tm: primer.tm.toFixed(0),
      })}
    </PrimerLine>
  );
}

/** What the primers of a fusion are called: the name typed, else the fragments'. */
function primerPrefix(typed: string, names: readonly string[]): string {
  const base = typed.trim() === '' ? `SOE ${names.join('-')}` : typed.trim();
  return `${base.length > 40 ? base.slice(0, 40).trimEnd() : base} `;
}

/**
 * Overlap-extension (SOE) PCR on the Bench (#216): fragments in order, each
 * a part of an open tab, and the primers that fuse them. The design runs
 * every step it describes, so what is shown as the product is what the
 * outer primers would amplify off the fused first-round products.
 */
export function SoePanel() {
  const { t } = useTranslation('bench', { keyPrefix: 'assembly' });
  const { documents, bench } = useEditorState();
  const { fragments: slots, overlapTm, name } = bench.soe;
  const [saved, setSaved] = useState<number | null>(null);

  const setSlots = (next: readonly SoeSlot[]): void => {
    setSaved(null);
    editorStore.updateBench('soe', { fragments: next });
  };
  const setSlot = (i: number, patch: Partial<SoeSlot>): void => {
    setSlots(slots.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  };
  const move = (i: number, by: -1 | 1): void => {
    const to = i + by;
    const a = slots[i];
    const b = slots[to];
    if (a === undefined || b === undefined) return;
    setSlots(slots.map((s, k) => (k === i ? b : k === to ? a : s)));
  };

  const tabs = useMemo(
    () =>
      cloningDocuments(documents).map((d) => ({
        id: d.documentId,
        doc: d.history.present,
        selection: d.selection,
      })),
    [documents],
  );

  // Which part of each tab goes in, resolved as the In-Fusion designer does.
  const resolved = useMemo(
    () =>
      slots.map((slot) => {
        const tab = tabs.find((t) => t.id === slot.templateId);
        const choices = insertChoices(tab, t);
        const choice = choices.find((c) => c.value === slot.insert) ?? choices[0];
        return { tab, choices, choice };
      }),
    [slots, tabs, t],
  );
  const fragments = useMemo((): SoeFragment[] | null => {
    const out: SoeFragment[] = [];
    for (const r of resolved) {
      if (r.tab === undefined || r.choice === undefined) return null;
      out.push({ doc: r.tab.doc, range: r.choice.range });
    }
    return out;
  }, [resolved]);

  const trimmed = name.trim();
  const design = useMemo((): SoeDesign | null => {
    if (fragments === null) return null;
    return designOverlapExtension(fragments, {
      overlapTm,
      primerPrefix: primerPrefix(
        trimmed,
        fragments.map((f) => f.doc.name),
      ),
      ...(trimmed === '' ? {} : { name: trimmed }),
    });
  }, [fragments, overlapTm, trimmed]);
  // The lineage is a checksum of every template, so it is made once per design.
  const recorded = useMemo(
    () =>
      design === null || fragments === null ? null : recordOverlapExtension(design, fragments),
    [design, fragments],
  );

  const open = (): void => {
    if (recorded === null) return;
    analytics.track('cloning', 'soe');
    editorStore.openDocument(recorded, null, [], { scratch: true });
    editorStore.setSidebarTab('features');
  };
  /** The fusion with a pair across each join to confirm it (item 120). */
  const check = (): void => {
    if (recorded === null || design === null || fragments === null) return;
    analytics.track('cloning', 'soe');
    openCloneCheck(
      recorded,
      fusionContext(
        recorded,
        fragments.map((f) => f.doc),
        design.primers.map((p) => ({ name: p.name, sequence: p.sequence })),
      ),
      { scratch: true },
      'soe',
    );
  };
  const save = (): void => {
    if (design === null) return;
    analytics.track('cloning', 'soe-oligos');
    const drafts = design.primers.map((p) => ({
      name: p.name,
      sequence: p.sequence,
      notes: `Overlap-extension PCR, ${p.role} ${p.strand} primer for ${fragments?.[p.fragment]?.doc.name ?? 'a fragment'}`,
    }));
    void savePrimers(drafts, 'design').then((r) => {
      setSaved(r.added.length);
    });
  };

  return (
    <>
      <BenchProduct product={recorded} />
      <p className="panel__note panel__note--quiet">{t('soeDescription')}</p>
      <ol className="part-list" aria-label={t('fuseList')}>
        {slots.map((slot, i) => {
          const r = resolved[i];
          return (
            <li key={i} className="part">
              <span className="part__index">{i + 1}</span>
              <span className="part__text">
                <label className="panel__field panel__field--row">
                  <span>{t('from')}</span>
                  <select
                    className="panel__select"
                    aria-label={t('fragmentFrom', { index: i + 1 })}
                    value={slot.templateId}
                    onChange={(e) => {
                      // Another tab's features are not this one's: start from its selection.
                      setSlot(i, { templateId: e.target.value, insert: '' });
                    }}
                  >
                    <option value="">{t('chooseTab')}</option>
                    {tabs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.doc.name}
                      </option>
                    ))}
                  </select>
                </label>
                {r?.tab !== undefined && r.choices.length > 0 && (
                  <label className="panel__field panel__field--row">
                    <span>{t('part')}</span>
                    <select
                      className="panel__select"
                      aria-label={t('fragmentPart', { index: i + 1 })}
                      value={r.choice?.value ?? ''}
                      onChange={(e) => {
                        setSlot(i, { insert: e.target.value });
                      }}
                    >
                      {r.choices.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {r?.tab !== undefined && r.choices.length === 0 && (
                  <span className="panel__note">{t('noRegion', { name: r.tab.doc.name })}</span>
                )}
              </span>
              <span className="pair__buttons">
                <button
                  type="button"
                  className="button button--quiet button--small"
                  aria-label={t('fragmentUp', { index: i + 1 })}
                  disabled={i === 0}
                  onClick={() => {
                    move(i, -1);
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button button--quiet button--small"
                  aria-label={t('fragmentDown', { index: i + 1 })}
                  disabled={i === slots.length - 1}
                  onClick={() => {
                    move(i, 1);
                  }}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="button button--quiet button--small"
                  aria-label={t('removeFragment', { index: i + 1 })}
                  disabled={slots.length <= 2}
                  onClick={() => {
                    setSlots(slots.filter((_, k) => k !== i));
                  }}
                >
                  {t('remove')}
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="panel__controls">
        <div className="panel__buttons">
          <button
            type="button"
            className="button button--small"
            disabled={slots.length >= SOE_MAX_FRAGMENTS}
            onClick={() => {
              setSlots([...slots, { templateId: '', insert: '' }]);
            }}
          >
            {t('addFragment')}
          </button>
        </div>
        <label className="panel__field">
          <span>{t('overlapTm')}</span>
          <select
            className="panel__select"
            value={overlapTm}
            data-tip={t('overlapTmTip')}
            onChange={(e) => {
              editorStore.updateBench('soe', { overlapTm: Number(e.target.value) });
            }}
          >
            {SOE_OVERLAP_TMS.map((temperature) => (
              <option key={temperature} value={temperature}>
                {temperature} °C{temperature === SOE_DEFAULTS.overlapTm ? t('defaultSuffix') : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      {design === null ? (
        <p className="panel__note">{t('soeChoose')}</p>
      ) : design.problem !== null ? (
        <AssemblyProblemNote report={design} />
      ) : (
        <>
          <ol className="pair-list" aria-label={t('soePrimers')}>
            {design.primers.map((p) => (
              <PrimerRow key={p.name} primer={p} />
            ))}
          </ol>
          <p className="panel__note panel__note--quiet">{t('soeCase')}</p>
          <ul className="panel__warnings" aria-label={t('overlaps')}>
            {design.junctions.map((j) => (
              <li key={j.index}>
                {t('soeJoin', { index: j.index + 1, length: j.length, tm: j.tm.toFixed(0) })} (
                <code>{j.overlap}</code>)
              </li>
            ))}
          </ul>
          <p className="panel__note panel__note--quiet" aria-label={t('firstRound')}>
            {t('roundResult', {
              products: design.firstRound.map((d) => `${d.length.toLocaleString()} bp`).join(', '),
              length: design.fused?.length ?? 0,
            })}
          </p>
          {design.product !== null && <ProductSummary product={design.product} />}
          <AssemblyWarnings texts={design.warnings} summaries={[t('soeWarning')]} />
          <div className="panel__controls">
            <input
              className="panel__search"
              type="text"
              placeholder={design.product?.name ?? t('productName')}
              aria-label={t('fusedName')}
              value={name}
              onChange={(e) => {
                editorStore.updateBench('soe', { name: e.target.value });
              }}
            />
            <div className="panel__buttons">
              <button
                type="button"
                className="button button--primary button--small"
                data-tip={t('openFusedTip')}
                onClick={open}
              >
                {t('open')}
              </button>
              <button
                type="button"
                className="button button--small"
                data-tip={t('checkFusionTip')}
                onClick={check}
              >
                {t('check')}
              </button>
              <button
                type="button"
                className="button button--small"
                data-tip={t('saveTip')}
                onClick={save}
              >
                {t('savePrimers')}
              </button>
            </div>
          </div>
          {saved !== null && (
            <p className="panel__note panel__note--quiet" role="status">
              {saved === 0 ? t('alreadySaved') : t('saved', { count: saved })}
            </p>
          )}
        </>
      )}
    </>
  );
}
