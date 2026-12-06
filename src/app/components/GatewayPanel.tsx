import type { TFunction } from 'i18next';
import { methodMessage } from './methodMessage';
import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';

import { type GatewayReaction, type SeqDocument, attSites, gateway, recordGateway } from '@/core';

import { analytics } from '../analytics';
import { FIXED_BY, cloneCheckFromParts, openCloneCheck } from '../cloneCheck';
import { cloningDocuments, editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { AssemblyWarnings } from './AssemblyWarnings';
import { BenchProduct } from './BenchProduct';
import { ProductSummary } from './ProductSummary';

const REACTIONS: readonly GatewayReaction[] = ['BP', 'LR'];

/** A document with the att sites it annotates, for the picker's second line. */
function describe(doc: SeqDocument, noSites: string): string {
  const sites = attSites(doc);
  return sites.length === 0 ? noSites : sites.map((s) => `att${s.kind}${s.number}`).join(', ');
}

/** The two circles and what to say about them, once a reaction has run. */
function renderProduct(
  t: TFunction<'bench'>,
  product: SeqDocument | null,
  byproduct: SeqDocument | null,
  reaction: GatewayReaction,
  warnings: readonly string[],
  open: (doc: SeqDocument) => void,
): React.ReactElement | null {
  if (product === null) return null;
  return (
    <>
      <p className="panel__note">{t(reaction === 'BP' ? 'entryResult' : 'expressionResult')}</p>
      <ProductSummary product={product} />
      <AssemblyWarnings texts={warnings} />
      <div className="panel__controls">
        <div className="panel__buttons">
          <button
            type="button"
            className="button button--primary button--small"
            onClick={() => {
              open(product);
            }}
          >
            {t('openClone')}
          </button>
          {byproduct !== null && (
            <button
              type="button"
              className="button button--quiet button--small"
              data-tip={t('byproductTip')}
              onClick={() => {
                open(byproduct);
              }}
            >
              {t('openByproduct')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * Gateway cloning (#62). Both molecules come from open tabs, since a
 * recombination needs two whole plasmids and neither is "the document in
 * front of you" more than the other.
 */
export function GatewayPanel() {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  const { documents, bench } = useEditorState();
  const { reaction, insertId, vectorId } = bench.gateway;
  const firstRole = t(reaction === 'BP' ? 'substrate' : 'entry');
  const secondRole = t(reaction === 'BP' ? 'donor' : 'destinationVector');
  const setReaction = (next: GatewayReaction): void => {
    editorStore.updateBench('gateway', { reaction: next });
  };
  const setInsertId = (next: string): void => {
    editorStore.updateBench('gateway', { insertId: next });
  };
  const setVectorId = (next: string): void => {
    editorStore.updateBench('gateway', { vectorId: next });
  };

  const docs = useMemo(
    () => cloningDocuments(documents).map((d) => ({ id: d.documentId, doc: d.history.present })),
    [documents],
  );
  const insert = docs.find((d) => d.id === insertId)?.doc;
  const vector = docs.find((d) => d.id === vectorId)?.doc;

  const result = useMemo(
    () =>
      insert === undefined || vector === undefined || insert === vector
        ? null
        : gateway(insert, vector, reaction),
    [insert, vector, reaction],
  );

  const open = (doc: SeqDocument): void => {
    analytics.track('cloning', 'gateway', reaction);
    // With the two molecules it recombined from (#67).
    const made =
      insert === undefined || vector === undefined
        ? doc
        : recordGateway(doc, insert, vector, reaction, doc === result?.byproduct);
    editorStore.openDocument(made, null, [], { scratch: true });
    editorStore.setSidebarTab('features');
  };
  /** The clone with the uncut vector as the empty vector and the att sites fixing the orientation (item 120). */
  const check = (doc: SeqDocument): void => {
    if (insert === undefined || vector === undefined) return;
    analytics.track('cloning', 'gateway', reaction);
    const made = recordGateway(doc, insert, vector, reaction, false);
    openCloneCheck(
      made,
      cloneCheckFromParts(made, { document: vector }, [{ document: insert }], 'Gateway', {
        open: false,
        note: FIXED_BY.att,
      }),
      { scratch: true },
      'gateway',
    );
  };

  if (docs.length < 2) {
    return (
      <p className="panel__note">{t('gatewayEmpty', { first: firstRole, second: secondRole })}</p>
    );
  }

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
        {docs.map((d) => (
          <option key={d.id} value={d.id}>
            {d.doc.name} — {describe(d.doc, t('noSites'))}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <BenchProduct
        product={result?.problem === null ? result.product : null}
        onCheckPrimers={(() => {
          const clone = result?.problem === null ? result.product : null;
          return clone === null
            ? undefined
            : () => {
                check(clone);
              };
        })()}
        parts={[insert, vector].flatMap((d, i) =>
          d === undefined
            ? []
            : [
                {
                  id: i === 0 ? insertId : vectorId,
                  document: d,
                  detail: describe(d, t('noSites')),
                },
              ],
        )}
      />
      <div className="panel__controls">
        <div className="segmented" role="group" aria-label={t('reaction')}>
          {REACTIONS.map((r) => (
            <button
              key={r}
              type="button"
              className={`segmented__button${reaction === r ? ' segmented__button--active' : ''}`}
              aria-pressed={reaction === r}
              data-tip={t(r === 'BP' ? 'bpTip' : 'lrTip')}
              onClick={() => {
                setReaction(r);
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="panel__controls">
        {picker(firstRole, insertId, setInsertId)}
        {picker(secondRole, vectorId, setVectorId)}
      </div>

      {result === null ? (
        <p className="panel__note">
          {t('gatewayChoose', {
            first: firstRole,
            second: secondRole,
            reaction,
            a: reaction === 'BP' ? 'attB' : 'attL',
            b: reaction === 'BP' ? 'attP' : 'attR',
          })}
        </p>
      ) : result.problem !== null ? (
        <p className="panel__error">{methodMessage(t, result.problem, result.problemMessage)}</p>
      ) : (
        renderProduct(
          t,
          result.product,
          result.byproduct,
          reaction,
          result.warnings.map((w, index) => methodMessage(t, w, result.warningMessages?.[index])),
          open,
        )
      )}
    </>
  );
}
