import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';

import {
  type AssemblyInsert,
  type JunctionSplit,
  type OverlapKit,
  type OverlapPrimer,
  type SeqDocument,
  KIT_NAMES,
  KIT_OVERLAP,
  YEAST_OVERLAP,
  designMultiOverlapPrimers,
  designOverlapPrimers,
  recordOverlapDesign,
} from '@/core';

import { AssemblyProblemNote } from './AssemblyProblemNote';
import { analytics } from '../analytics';
import { FIXED_BY, cloneCheckFromParts, openCloneCheck } from '../cloneCheck';
import { OVERLAP_MAX_INSERTS, type OverlapSlot } from '../state/benchSettings';
import { cloningDocuments, editorStore } from '../state/editorStore';
import { savePrimers } from '../state/primerCollection';
import { useEditorState } from '../state/useEditorStore';
import { AssemblyWarnings } from './AssemblyWarnings';
import { type InsertChoice, insertChoices } from './insertChoices';
import { PrimerLine } from './PrimerLine';
import { ProductSummary } from './ProductSummary';

const KITS: readonly OverlapKit[] = ['in-fusion', 'nebuilder', 'yeast'];

const SPLITS: readonly JunctionSplit[] = ['both', 'forward', 'reverse'];

function OverlapPrimerLine({
  label,
  primer,
  tailOf = 'vector',
}: {
  readonly label: string;
  readonly primer: OverlapPrimer;
  /** What the 5′ tail is taken from: the vector's end, or (several inserts) a mix with the neighbour. */
  readonly tailOf?: 'vector' | 'homology';
}) {
  const { t } = useTranslation('bench', { keyPrefix: 'assembly' });
  return (
    <PrimerLine label={label} sequence={primer.sequence}>
      {t('overlapPrimer', {
        length: primer.sequence.length,
        tail: primer.tail.length,
        source: t(tailOf === 'vector' ? 'vectorTail' : 'homologyTail'),
        anneal: primer.annealLength,
        tm: primer.tm.toFixed(0),
      })}
    </PrimerLine>
  );
}

/**
 * In-Fusion and NEBuilder HiFi (#63): the primer tails that make an
 * amplicon join a linearised vector. The reaction is the Gibson above, so
 * this sits inside that panel and designs the oligos it would need.
 *
 * Yeast assembly (#411) is the same design with longer tails. Its panel
 * passes `fixedKit`, so the design is for that kit whatever the Gibson panel's
 * buttons were left at, and the buttons are not shown.
 */
export function OverlapPrimerDesign({ fixedKit }: { readonly fixedKit?: OverlapKit } = {}) {
  const { t } = useTranslation('bench', { keyPrefix: 'assembly' });
  const { documents, bench } = useEditorState();
  const { vectorId, templateId, insert, reverse, more, split, overlap } = bench.overlap;
  const kit = fixedKit ?? bench.overlap.kit;
  const [saved, setSaved] = useState<number | null>(null);
  const kitLabel = (k: OverlapKit): string => (k === 'yeast' ? t('yeastKit') : KIT_NAMES[k]);
  const setKit = (next: OverlapKit): void => {
    editorStore.updateBench('overlap', { kit: next });
  };
  const setVectorId = (next: string): void => {
    editorStore.updateBench('overlap', { vectorId: next });
  };
  const setTemplateId = (next: string): void => {
    // Another template's features are not this one's: start from its selection.
    editorStore.updateBench('overlap', { templateId: next, insert: '' });
  };
  const setInsert = (next: string): void => {
    editorStore.updateBench('overlap', { insert: next });
  };
  const setMore = (next: readonly OverlapSlot[]): void => {
    editorStore.updateBench('overlap', { more: next });
  };
  const setSlot = (n: number, patch: Partial<OverlapSlot>): void => {
    setMore(more.map((m, i) => (i === n ? { ...m, ...patch } : m)));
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
  const vector = tabs.find((t) => t.id === vectorId);
  const template = tabs.find((t) => t.id === templateId);
  // The insert is picked here rather than by going to the template's tab to
  // select it (item 49): its selection there, one of its features, or the
  // whole of a linear template.
  const choices = useMemo(() => insertChoices(template, t), [template, t]);
  const region = (choices.find((c) => c.value === insert) ?? choices[0])?.range ?? null;

  const design = useMemo(
    () =>
      more.length > 0 ||
      vector === undefined ||
      template === undefined ||
      region === null ||
      vector === template
        ? null
        : designOverlapPrimers(vector.doc, template.doc, region, kit),
    [more.length, vector, template, region, kit],
  );

  // Two or more inserts (#413): each further one is a tab and a part of it,
  // like the first, and the design is run on the whole assembly.
  const further = useMemo(
    () =>
      more.map((m) => {
        const tab = tabs.find((t) => t.id === m.templateId);
        const options = insertChoices(tab, t);
        const picked = options.find((c) => c.value === m.insert) ?? options[0];
        return { tab, options, value: picked?.value ?? '', range: picked?.range ?? null };
      }),
    [more, tabs, t],
  );
  const assemblyInserts = useMemo((): readonly AssemblyInsert[] | null => {
    if (more.length === 0 || template === undefined || region === null) return null;
    const out: AssemblyInsert[] = [{ template: template.doc, region, reverse }];
    for (const [n, f] of further.entries()) {
      if (f.tab === undefined || f.range === null) return null;
      out.push({ template: f.tab.doc, region: f.range, reverse: more[n]?.reverse ?? false });
    }
    return out;
  }, [more, further, template, region, reverse]);
  const multi = useMemo(
    () =>
      assemblyInserts === null || vector === undefined
        ? null
        : designMultiOverlapPrimers(vector.doc, assemblyInserts, kit, {
            split,
            overlap,
          }),
    [assemblyInserts, vector, kit, split, overlap],
  );

  const picker = (label: string, value: string, set: (id: string) => void): React.ReactElement => (
    <label className="panel__field panel__field--row">
      <span>{label}</span>
      <select
        className="panel__select"
        aria-label={label}
        value={value}
        onChange={(e) => {
          set(e.target.value);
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
  );

  const open = (product: SeqDocument): void => {
    analytics.track('cloning', 'overlap-primers', KIT_NAMES[kit]);
    editorStore.openDocument(product, null, [], { scratch: true });
    editorStore.setSidebarTab('features');
  };

  /** The two tail primers, in My primers as `<template>-YA-F` and `-R` (#411). */
  const save = (): void => {
    if (design === null || template === undefined) return;
    analytics.track('cloning', 'yeast-oligos');
    const drafts = [
      {
        name: `${template.doc.name}-YA-F`,
        sequence: design.forward.sequence,
        notes: `Yeast assembly, forward tail primer for ${template.doc.name}`,
      },
      {
        name: `${template.doc.name}-YA-R`,
        sequence: design.reverse.sequence,
        notes: `Yeast assembly, reverse tail primer for ${template.doc.name}`,
      },
    ];
    void savePrimers(drafts, 'design').then((r) => {
      setSaved(r.added.length);
    });
  };

  /** Every insert's two primers, as `<template>-YA<n>-F` and `-R` (#413). */
  const saveMulti = (): void => {
    if (multi === null || assemblyInserts === null) return;
    analytics.track('cloning', 'yeast-oligos');
    const drafts = multi.inserts.flatMap((m, n) => {
      const name = `${assemblyInserts[n]?.template.name ?? 'insert'}-YA${n + 1}`;
      const notes = `Yeast assembly, insert ${n + 1} of ${multi.inserts.length}`;
      return [
        { name: `${name}-F`, sequence: m.forward.sequence, notes: `${notes}, forward tail primer` },
        { name: `${name}-R`, sequence: m.reverse.sequence, notes: `${notes}, reverse tail primer` },
      ];
    });
    void savePrimers(drafts, 'design').then((r) => {
      setSaved(r.added.length);
    });
  };

  return (
    <details className="panel__details">
      <summary className="panel__details-summary">
        <span className="panel__details-title">
          {t('designPrimers', {
            kits: fixedKit === undefined ? 'In-Fusion, NEBuilder' : kitLabel(fixedKit),
          })}
        </span>
        <span className="panel__details-note">
          {t(fixedKit === 'yeast' ? 'yeastDesignerDetail' : 'designerDetail', {
            length: YEAST_OVERLAP.default,
          })}
        </span>
      </summary>
      {fixedKit === undefined && (
        <div className="panel__controls">
          <div className="segmented" role="group" aria-label={t('kit')}>
            {KITS.map((k) => (
              <button
                key={k}
                type="button"
                className={`segmented__button${kit === k ? ' segmented__button--active' : ''}`}
                aria-pressed={kit === k}
                data-tip={t('kitTip', { kit: kitLabel(k), length: KIT_OVERLAP[k] })}
                onClick={() => {
                  setKit(k);
                }}
              >
                {kitLabel(k)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="panel__controls">
        {picker(t('linearVector'), vectorId, setVectorId)}
        {picker(t('insertFrom'), templateId, setTemplateId)}
        {template !== undefined && choices.length > 0 && (
          <label className="panel__field panel__field--row">
            <span>{t('insert')}</span>
            <select
              className="panel__select"
              aria-label={t('insert')}
              value={choices.some((c) => c.value === insert) ? insert : (choices[0]?.value ?? '')}
              onChange={(e) => {
                setInsert(e.target.value);
              }}
            >
              {choices.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {more.length > 0 && (
          <label className="panel__field panel__field--row">
            <input
              type="checkbox"
              aria-label={t('insertNReverse', { index: 1 })}
              checked={reverse}
              onChange={(e) => {
                editorStore.updateBench('overlap', { reverse: e.target.checked });
              }}
            />
            <span>{t('insertNOnReverse', { index: 1 })}</span>
          </label>
        )}
        {more.map((m, n) => (
          <div
            key={n}
            className="panel__controls"
            role="group"
            aria-label={t('insertN', { index: n + 2 })}
          >
            <label className="panel__field panel__field--row">
              <span>{t('insertNFrom', { index: n + 2 })}</span>
              <select
                className="panel__select"
                aria-label={t('insertNFrom', { index: n + 2 })}
                value={m.templateId}
                onChange={(e) => {
                  setSlot(n, { templateId: e.target.value, insert: '' });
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
            {(further[n]?.options.length ?? 0) > 0 && (
              <label className="panel__field panel__field--row">
                <span>{t('insertN', { index: n + 2 })}</span>
                <select
                  className="panel__select"
                  aria-label={t('insertN', { index: n + 2 })}
                  value={further[n]?.value ?? ''}
                  onChange={(e) => {
                    setSlot(n, { insert: e.target.value });
                  }}
                >
                  {(further[n]?.options ?? []).map((c: InsertChoice) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="panel__field panel__field--row">
              <input
                type="checkbox"
                aria-label={t('insertNReverse', { index: n + 2 })}
                checked={m.reverse}
                onChange={(e) => {
                  setSlot(n, { reverse: e.target.checked });
                }}
              />
              <span>{t('insertNOnReverse', { index: n + 2 })}</span>
            </label>
            <button
              type="button"
              className="button button--quiet button--small"
              aria-label={t('removeInsert', { index: n + 2 })}
              onClick={() => {
                setMore(more.filter((_, i) => i !== n));
              }}
            >
              {t('remove')}
            </button>
          </div>
        ))}
        <div className="panel__buttons">
          <button
            type="button"
            className="button button--small"
            disabled={more.length + 1 >= OVERLAP_MAX_INSERTS}
            data-tip={t('addInsertTip')}
            onClick={() => {
              setMore([...more, { templateId, insert: '', reverse: false }]);
            }}
          >
            {t('addInsert')}
          </button>
        </div>
        {more.length > 0 && (
          <>
            <label className="panel__field panel__field--row">
              <span>{t('betweenInserts')}</span>
              <select
                className="panel__select"
                aria-label={t('betweenInserts')}
                value={split}
                onChange={(e) => {
                  const v = e.target.value;
                  editorStore.updateBench('overlap', {
                    split: v === 'forward' || v === 'reverse' ? v : 'both',
                  });
                }}
              >
                {SPLITS.map((o) => (
                  <option key={o} value={o}>
                    {t(`split.${o}`)}
                  </option>
                ))}
              </select>
            </label>
            {kit === 'yeast' && (
              <label className="panel__field panel__field--row">
                <span>{t('homology')}</span>
                <input
                  className="panel__input"
                  type="number"
                  aria-label={t('homologyBp')}
                  min={YEAST_OVERLAP.min}
                  max={YEAST_OVERLAP.max}
                  value={overlap}
                  onChange={(e) => {
                    editorStore.updateBench('overlap', { overlap: Number(e.target.value) });
                  }}
                />
              </label>
            )}
          </>
        )}
      </div>
      {more.length > 0 ? (
        multi === null ? (
          <p className="panel__note">{t('chooseMulti')}</p>
        ) : multi.problem !== null ? (
          <AssemblyProblemNote report={multi} />
        ) : (
          <>
            <ol className="pair-list" aria-label={t('insertPrimers')}>
              {multi.inserts.map((m, n) => (
                <li key={n}>
                  <ol className="pair-list" aria-label={t('insertNPrimers', { index: n + 1 })}>
                    <OverlapPrimerLine
                      label={t('insertNForward', { index: n + 1 })}
                      primer={m.forward}
                      tailOf={n === 0 ? 'vector' : 'homology'}
                    />
                    <OverlapPrimerLine
                      label={t('insertNReversePrimer', { index: n + 1 })}
                      primer={m.reverse}
                      tailOf={n === multi.inserts.length - 1 ? 'vector' : 'homology'}
                    />
                  </ol>
                </li>
              ))}
            </ol>
            <p className="panel__note panel__note--quiet">{t('multiCase')}</p>
            {multi.product !== null && (
              <>
                <ProductSummary product={multi.product} />
                <AssemblyWarnings
                  texts={multi.warnings}
                  summaries={[
                    t('multiDesignSummary', {
                      kit: kitLabel(kit),
                      length: multi.overlap,
                      junctions: multi.inserts.length + 1,
                      placement: t(`split.${split}`),
                    }),
                    ...(multi.warnings.length > 1 ? [t('otherPrimerWarnings')] : []),
                  ]}
                />
                <div className="panel__controls">
                  <div className="panel__buttons">
                    <button
                      type="button"
                      className="button button--primary button--small"
                      data-tip={t('openMultiTip')}
                      onClick={() => {
                        if (multi.product !== null) open(multi.product);
                      }}
                    >
                      {t('open')}
                    </button>
                    {kit === 'yeast' && (
                      <button
                        type="button"
                        className="button button--small"
                        data-tip={t('saveTip')}
                        onClick={saveMulti}
                      >
                        {t('savePrimers')}
                      </button>
                    )}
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
        )
      ) : template !== undefined && region === null ? (
        <p className="panel__note">{t('noInsertRegion', { name: template.doc.name })}</p>
      ) : design === null ? (
        <p className="panel__note">
          {t('chooseInsert', { length: KIT_OVERLAP[kit], kit: kitLabel(kit) })}
        </p>
      ) : design.problem !== null ? (
        <AssemblyProblemNote report={design} />
      ) : (
        <>
          <ol className="pair-list" aria-label={t('insertPrimers')}>
            <OverlapPrimerLine label={t('forward')} primer={design.forward} />
            <OverlapPrimerLine label={t('reverse')} primer={design.reverse} />
          </ol>
          <p className="panel__note panel__note--quiet">{t('insertCase')}</p>
          {design.product !== null && (
            <>
              <ProductSummary product={design.product} />
              <AssemblyWarnings
                texts={design.warnings}
                summaries={[
                  t('primerDesignSummary', { kit: kitLabel(kit), length: KIT_OVERLAP[kit] }),
                  ...(design.warnings.length > 1 ? [t('otherPrimerWarnings')] : []),
                ]}
              />
              <div className="panel__controls">
                <div className="panel__buttons">
                  <button
                    type="button"
                    className="button button--primary button--small"
                    data-tip={t('openSingleTip')}
                    onClick={() => {
                      // The circle with the vector and the amplicon it was made of, and the
                      // amplicon with its template and primers (#67).
                      const made =
                        vector === undefined || template === undefined
                          ? design.product
                          : recordOverlapDesign(design, vector.doc, template.doc, kit);
                      if (made !== null) open(made);
                    }}
                  >
                    {t('open')}
                  </button>
                  <button
                    type="button"
                    className="button button--small"
                    data-tip={t('checkCircleTip')}
                    onClick={() => {
                      const amplicon = design.amplicon;
                      if (vector === undefined || template === undefined || amplicon === null) {
                        return;
                      }
                      const made = recordOverlapDesign(design, vector.doc, template.doc, kit);
                      if (made === null) return;
                      analytics.track('cloning', 'overlap-primers', KIT_NAMES[kit]);
                      openCloneCheck(
                        made,
                        cloneCheckFromParts(
                          made,
                          { document: vector.doc },
                          [{ document: amplicon }],
                          KIT_NAMES[kit],
                          { open: false, note: FIXED_BY.homology },
                          [
                            { name: 'Forward', sequence: design.forward.sequence },
                            { name: 'Reverse', sequence: design.reverse.sequence },
                          ],
                        ),
                        { scratch: true },
                        'overlap-primers',
                      );
                    }}
                  >
                    {t('check')}
                  </button>
                  {kit === 'yeast' && (
                    <button
                      type="button"
                      className="button button--small"
                      data-tip={t('saveTip')}
                      onClick={save}
                    >
                      {t('savePrimers')}
                    </button>
                  )}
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
      )}
    </details>
  );
}
