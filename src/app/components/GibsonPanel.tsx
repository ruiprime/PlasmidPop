import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';

import { gibson, recordGibson } from '@/core';

import { AssemblyProblemNote } from './AssemblyProblemNote';
import { methodMessage } from './methodMessage';
import { analytics } from '../analytics';
import { FIXED_BY, cloneCheckFromParts, longestPart, openCloneCheck } from '../cloneCheck';
import { GIBSON_OVERLAPS } from '../state/benchSettings';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { AssemblyOrder, DroppedParts } from './AssemblyOrder';
import { gibsonVerdict } from './assemblyVerdict';
import { OverlapPrimerDesign } from './OverlapPrimerDesign';
import { PartsTube } from './PartsTube';
import { BenchProduct } from './BenchProduct';
import { useTube } from './tube';

/**
 * Gibson assembly: no enzyme, no site, no scar. Each piece is made to end in
 * the bases the next one starts with, and the reaction joins them in the one
 * order that homology allows. So the panel asks only which documents are in
 * the tube and how much homology to insist on, and then reports the order it
 * found and what each junction is made of.
 */
export function GibsonPanel() {
  const { t } = useTranslation('bench', { keyPrefix: 'assembly' });
  const { documents, shelf, bench } = useEditorState();
  const { minOverlap, circular, name } = bench.gibson;
  const excluded = useMemo(() => new Set(bench.gibson.excluded), [bench.gibson.excluded]);
  const setExcluded = (next: ReadonlySet<string>): void => {
    editorStore.updateBench('gibson', { excluded: [...next] });
  };
  const setMinOverlap = (next: number): void => {
    editorStore.updateBench('gibson', { minOverlap: next });
  };
  const setCircular = (next: boolean): void => {
    editorStore.updateBench('gibson', { circular: next });
  };
  const setName = (next: string): void => {
    editorStore.updateBench('gibson', { name: next });
  };

  const { ingredients, used, docs } = useTube(documents, shelf, excluded);
  // Finding the junctions is a handful of string comparisons per pair of
  // ends, so it is done here rather than in a worker, like the Golden Gate
  // above it (docs/perf-notes.md).
  const result = useMemo(
    () => (docs.length === 0 ? null : gibson(docs, { minOverlap, circular })),
    [docs, minOverlap, circular],
  );

  const toggle = (id: string): void => {
    const next = new Set(excluded);
    if (!next.delete(id)) next.add(id);
    setExcluded(next);
  };

  /** Assembles and opens the product; with `check`, on the clone-check page with its context (item 120). */
  const assemble = (check = false): void => {
    const trimmed = name.trim();
    const run = gibson(docs, {
      minOverlap,
      circular,
      ...(trimmed === '' ? {} : { name: trimmed }),
    });
    if (run.assembly === null) {
      editorStore.fail(methodMessage(t, run.problem ?? t('notAssembled'), run.problemMessage));
      return;
    }
    analytics.track('cloning', 'gibson');
    const product = recordGibson(run.assembly, {
      kit: 'gibson',
      circular,
      overlap: minOverlap,
    });
    if (check) {
      const vector = longestPart(used);
      const context =
        vector === undefined
          ? null
          : cloneCheckFromParts(
              product,
              vector,
              used.filter((i) => i !== vector),
              'Gibson',
              { open: false, note: FIXED_BY.homology },
            );
      openCloneCheck(product, context, { scratch: true }, 'gibson');
    } else {
      editorStore.openDocument(product, null, [], { scratch: true });
      editorStore.setSidebarTab('features');
    }
    setName('');
  };

  if (ingredients.length === 0) {
    return <p className="panel__note">{t('empty')}</p>;
  }

  const assembly = result?.assembly ?? null;

  return (
    <>
      <BenchProduct
        product={assembly?.product ?? null}
        parts={used}
        onCheckPrimers={
          assembly === null || !circular
            ? undefined
            : () => {
                assemble(true);
              }
        }
      />
      <div className="panel__controls">
        <label className="panel__field">
          <span>{t('overlap')}</span>
          <select
            className="panel__select"
            value={minOverlap}
            data-tip={t('overlapTip')}
            onChange={(e) => {
              setMinOverlap(Number(e.target.value));
            }}
          >
            {GIBSON_OVERLAPS.map((n) => (
              <option key={n} value={n}>
                {t('atLeast', { length: n })}
              </option>
            ))}
          </select>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={circular}
            onChange={(e) => {
              setCircular(e.target.checked);
            }}
          />
          {t('circular')}
        </label>
      </div>

      <PartsTube
        ingredients={ingredients}
        excluded={excluded}
        onToggle={toggle}
        label={t('gibsonTube')}
      />

      {docs.length === 0 ? (
        <p className="panel__note">{t('chooseParts')}</p>
      ) : assembly !== null ? (
        <AssemblyOrder
          assembly={assembly}
          circular={circular}
          label={t('gibsonOrder')}
          judge={gibsonVerdict}
        />
      ) : (
        <AssemblyProblemNote report={result} />
      )}

      {result !== null && result.dropped.length > 0 && (
        <DroppedParts dropped={result.dropped} minOverlap={minOverlap} />
      )}

      {assembly !== null && (
        <div className="panel__controls">
          <input
            className="panel__search"
            type="text"
            placeholder={assembly.product.name}
            aria-label={t('gibsonName')}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
          />
          <div className="panel__buttons">
            <button
              type="button"
              className="button button--primary button--small"
              aria-label={t('gibsonAssemble')}
              data-tip={t('openTip')}
              onClick={() => {
                assemble();
              }}
            >
              {t('assemble')}
            </button>
          </div>
        </div>
      )}

      {/* The tails that make an amplicon join a linearised vector. The
          reaction is the one above, so the design sits with it (#63). */}
      <OverlapPrimerDesign />
    </>
  );
}
