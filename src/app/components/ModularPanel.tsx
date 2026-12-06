import { methodMessage } from './methodMessage';
import type { TFunction } from 'i18next';
import { Trans, useTranslation } from 'react-i18next';
import { useMemo, useRef, useState } from 'react';
import { pickerAccept } from '../pickerAccept';

import {
  type GoldenGateOptions,
  type OverhangStandard,
  type PlanProduct,
  type PlanSlot,
  BUNDLED_STANDARDS,
  defaultGoldenGateEnzyme,
  detectPlacement,
  getEnzyme,
  goldenGateEnzymes,
  goldenGateFragments,
  goldenGateSeed,
  planAssemblies,
  recordGoldenGate,
} from '@/core';

import { analytics } from '../analytics';
import { FIXED_BY, cloneCheckFromParts, longestPart, openCloneCheck } from '../cloneCheck';
import { DESTINATION_TAG, NO_POSITION_TAG } from '../state/benchSettings';
import { editorStore } from '../state/editorStore';
import { persistence } from '../state/persistence';
import { useEditorState } from '../state/useEditorStore';
import { AssemblyWarnings } from './AssemblyWarnings';
import { FidelityReport } from './FidelityReport';
import { PartsTube } from './PartsTube';
import { type Ingredient, useTube } from './tube';

/** Rows of the plan shown; the rest are counted, since each is a full reaction's worth of text. */
const SHOWN = 50;
/** Most products "Assemble all" opens at once: each is a tab. */
const ASSEMBLE_ALL_MAX = 24;

/** What an ingredient is in the plan: a position, the destination, or nothing. */
type Role =
  | { readonly kind: 'position'; readonly position: string; readonly auto: boolean }
  | {
      readonly kind: 'destination';
      readonly left: string;
      readonly right: string;
      readonly auto: boolean;
    }
  | { readonly kind: 'none'; readonly auto: boolean };

function roleOf(
  ingredient: Ingredient,
  standard: OverhangStandard,
  options: GoldenGateOptions | null,
  tag: string | undefined,
): Role {
  const positionNames = new Set(standard.positions.map((p) => p.name));
  if (tag === NO_POSITION_TAG) return { kind: 'none', auto: false };
  if (options === null) return { kind: 'none', auto: true };
  const detected = detectPlacement(ingredient.document, standard, options);
  if (tag === DESTINATION_TAG) {
    const ends =
      detected?.kind === 'destination'
        ? detected
        : (() => {
            const f = goldenGateFragments(ingredient.document, options)[0];
            return {
              left: f?.left.overhang.toUpperCase() ?? '',
              right: f?.right.overhang.toUpperCase() ?? '',
            };
          })();
    return { kind: 'destination', left: ends.left, right: ends.right, auto: false };
  }
  if (tag !== undefined && positionNames.has(tag)) {
    return { kind: 'position', position: tag, auto: false };
  }
  if (detected?.kind === 'position') {
    return { kind: 'position', position: detected.position, auto: true };
  }
  if (detected?.kind === 'destination') {
    return { kind: 'destination', left: detected.left, right: detected.right, auto: true };
  }
  return { kind: 'none', auto: true };
}

function describeRole(
  role: Role,
  t: TFunction<'bench'>,
  positionName: (name: string) => string,
): string {
  switch (role.kind) {
    case 'position':
      return positionName(role.position);
    case 'destination':
      return t('dest');
    case 'none':
      return t(role.auto ? 'noPosition' : 'excluded');
  }
}

function ProductRow({
  product,
  onAssemble,
  onCheck,
}: {
  readonly product: PlanProduct;
  readonly onAssemble: (p: PlanProduct) => void;
  /** Assembles and opens the clone check on the circle (item 120). */
  readonly onCheck: (p: PlanProduct) => void;
}) {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  return (
    <li className="part">
      <span className="part__text">
        <span className="part__name">{product.name}</span>
        <span className="part__detail">
          {product.assembly === null
            ? methodMessage(t, product.problem ?? t('noAssembly'), product.result.problemMessage)
            : t('circle', { size: product.assembly.product.length.toLocaleString() })}
        </span>
      </span>
      {product.assembly !== null && (
        <button
          type="button"
          className="button button--small"
          aria-label={t('assembleNamed', { name: product.name })}
          onClick={() => {
            onAssemble(product);
          }}
        >
          {t('assemble')}
        </button>
      )}
      {product.assembly !== null && (
        <button
          type="button"
          className="button button--small"
          aria-label={t('checkNamed', { name: product.name })}
          data-tip={t('checkTip')}
          onClick={() => {
            onCheck(product);
          }}
        >
          {t('check')}
        </button>
      )}
    </li>
  );
}

/** Import of a standard from a text file, and removal of the ones imported. */
function StandardImport({ custom }: { readonly custom: readonly OverhangStandard[] }) {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<OverhangStandard | null>(null);
  return (
    <details className="gg__left-out">
      <summary>{t('importStandard')}</summary>
      <p className="panel__note panel__note--quiet">
        <Trans
          ns="bench"
          i18nKey="methods.standardHint"
          components={{ row: <code />, header: <code /> }}
        />
      </p>
      <input
        ref={input}
        type="file"
        className="visually-hidden"
        accept={pickerAccept('.csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values')}
        aria-label={t('standardFile')}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file === undefined) return;
          setError(null);
          setAdded(null);
          persistence
            .importStandardFile(file)
            .then((s) => {
              setAdded(s);
              editorStore.updateBench('modular', { standard: s.id });
            })
            .catch((err: unknown) => {
              setError(err instanceof Error ? err.message : String(err));
            });
        }}
      />
      <button type="button" className="button button--small" onClick={() => input.current?.click()}>
        {t('chooseFile')}
      </button>
      {error !== null && (
        <details className="panel__note panel__note--error">
          <summary>{t('standardError')}</summary>
          {error}
        </details>
      )}
      {added !== null && (
        <p className="panel__note">
          {t('added', { name: added.name, count: added.positions.length })}
        </p>
      )}
      {custom.length > 0 && (
        <ul className="gg__parts" aria-label={t('imported')}>
          {custom.map((s) => (
            <li key={s.id} className="gg__part">
              <span className="gg__name">{s.name}</span>
              <button
                type="button"
                className="link"
                aria-label={t('removeName', { name: s.name })}
                onClick={() => {
                  void persistence.removeStandard(s.id);
                }}
              >
                {t('remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

/**
 * Modular cloning (#214): a standard names positions and the overhangs
 * between them; each part in the tube is placed at one, read off its ends or
 * set by hand; and the plan is every way of choosing one part per position,
 * each run as the Golden Gate it is.
 */
export function ModularPanel() {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  const { documents, shelf, bench, enzymeSetInfo, fidelityTable, customStandards } =
    useEditorState();
  const settings = bench.modular;
  const standards = useMemo(() => [...BUNDLED_STANDARDS, ...customStandards], [customStandards]);
  const standard = standards.find((s) => s.id === settings.standard) ?? standards[0];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const defaultEnzyme = useMemo(() => defaultGoldenGateEnzyme(), [enzymeSetInfo]);
  const enzymeName =
    settings.enzyme !== ''
      ? settings.enzyme
      : getEnzyme(standard?.enzyme ?? '') !== undefined
        ? (standard?.enzyme ?? '')
        : (defaultEnzyme?.name ?? '');
  const enzyme = getEnzyme(enzymeName);
  const second = settings.secondEnzyme === '' ? undefined : getEnzyme(settings.secondEnzyme);
  const options = useMemo<GoldenGateOptions | null>(
    () =>
      enzyme === undefined
        ? null
        : second === undefined
          ? { enzyme }
          : { enzyme, secondEnzyme: second },
    [enzyme, second],
  );
  const excluded = useMemo(() => new Set(settings.excluded), [settings.excluded]);
  const { ingredients, used } = useTube(documents, shelf, excluded);

  const roles = useMemo(
    () =>
      standard === undefined
        ? []
        : used.map((i) => ({
            ingredient: i,
            role: roleOf(i, standard, options, settings.tags[i.id]),
          })),
    [used, standard, options, settings.tags],
  );

  const slots = useMemo<PlanSlot[]>(() => {
    if (standard === undefined) return [];
    const out: PlanSlot[] = [];
    const dests = roles.filter((r) => r.role.kind === 'destination');
    const first = dests[0]?.role;
    if (first?.kind === 'destination') {
      out.push({
        label: 'Destination',
        left: first.left,
        right: first.right,
        parts: dests.map((d) => ({ id: d.ingredient.id, document: d.ingredient.document })),
      });
    }
    for (const p of standard.positions) {
      const parts = roles.filter((r) => r.role.kind === 'position' && r.role.position === p.name);
      if (parts.length > 0) {
        out.push({
          label: p.name,
          left: p.left,
          right: p.right,
          parts: parts.map((d) => ({ id: d.ingredient.id, document: d.ingredient.document })),
        });
      }
    }
    return out;
  }, [roles, standard]);

  const plan = useMemo(
    () => (options === null ? null : planAssemblies(slots, options)),
    [slots, options],
  );

  const toggle = (id: string): void => {
    const next = new Set(excluded);
    if (!next.delete(id)) next.add(id);
    editorStore.updateBench('modular', { excluded: [...next] });
  };
  const setTag = (id: string, value: string): void => {
    const tags = Object.fromEntries(Object.entries(settings.tags).filter(([k]) => k !== id));
    if (value !== '') tags[id] = value;
    editorStore.updateBench('modular', { tags });
  };

  const names =
    enzyme === undefined ? [] : second === undefined ? [enzyme.name] : [enzyme.name, second.name];
  const assemble = (p: PlanProduct, check = false): void => {
    if (p.assembly === null) return;
    analytics.track(
      'cloning',
      'modular-assemble',
      standard?.bundled === true ? standard.id : 'custom',
    );
    const product = recordGoldenGate(p.assembly, names);
    const storage = { scratch: true, shownEnzymes: goldenGateSeed(enzyme?.name, second?.name) };
    if (check) {
      // The destination is the circle the backbone comes from: the longest circular part in the order.
      const docs = p.assembly.order.map((o) => ({ document: o.document }));
      const vector = longestPart(docs.filter((d) => d.document.isCircular)) ?? longestPart(docs);
      const context =
        vector === undefined
          ? null
          : cloneCheckFromParts(
              product,
              vector,
              docs.filter((d) => d !== vector),
              'Modular',
              { open: false, note: FIXED_BY.overhangs },
            );
      openCloneCheck(product, context, storage, 'modular');
    } else {
      editorStore.openDocument(product, null, [], storage);
      editorStore.setSidebarTab('features');
    }
  };

  if (ingredients.length === 0 || standard === undefined) {
    return <p className="panel__note">{t('modularEmpty')}</p>;
  }

  const standardName = (s: OverhangStandard): string =>
    s.bundled ? t(`standards.${s.id}`, { defaultValue: s.name }) : s.name;
  const positionName = (name: string): string =>
    standard.bundled ? t(`positionNames.${name}`, { defaultValue: name }) : name;
  const destinationSlot = roles.some((r) => r.role.kind === 'destination') ? slots[0] : undefined;
  const slotName = (slot: PlanSlot): string =>
    slot === destinationSlot ? t('dest') : positionName(slot.label);
  const formed = plan?.products.filter((p) => p.assembly !== null) ?? [];
  const failed = plan?.products.filter((p) => p.assembly === null) ?? [];
  const firstFormed = formed[0]?.assembly ?? null;
  const unplaced = roles.filter((r) => r.role.kind === 'none');
  // Failures first, since they are what the plan is for finding.
  const rows = [...failed, ...formed];

  return (
    <>
      <div className="panel__controls">
        <label className="panel__field panel__field--row">
          <span>{t('standard')}</span>
          <select
            className="panel__select"
            value={standard.id}
            onChange={(e) => {
              editorStore.updateBench('modular', { standard: e.target.value, enzyme: '' });
            }}
          >
            {standards.map((s) => (
              <option key={s.id} value={s.id}>
                {standardName(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="panel__field panel__field--row">
          <span>{t('enzyme')}</span>
          <select
            className="panel__select"
            aria-label={t('enzyme')}
            value={enzymeName}
            onChange={(e) => {
              editorStore.updateBench('modular', { enzyme: e.target.value });
            }}
          >
            {goldenGateEnzymes().map((e) => (
              <option key={e.name} value={e.name}>
                {e.name} {e.site}
              </option>
            ))}
          </select>
        </label>
        <label className="panel__field panel__field--row">
          <span>{t('and')}</span>
          <select
            className="panel__select"
            aria-label={t('second')}
            value={settings.secondEnzyme}
            onChange={(e) => {
              editorStore.updateBench('modular', { secondEnzyme: e.target.value });
            }}
          >
            <option value="">{t('noOther')}</option>
            {goldenGateEnzymes()
              .filter((e) => e.name !== enzymeName)
              .map((e) => (
                <option key={e.name} value={e.name}>
                  {e.name} {e.site}
                </option>
              ))}
          </select>
        </label>
      </div>
      {standard.citation !== '' && (
        <p className="panel__note panel__note--quiet">{standard.citation}</p>
      )}
      <StandardImport custom={customStandards} />

      <PartsTube
        ingredients={ingredients}
        excluded={excluded}
        onToggle={toggle}
        label={t('modularTube')}
      />

      <h4 className="panel__subheading">{t('positions')}</h4>
      <ul className="gg__parts" aria-label={t('partPositions')}>
        {roles.map(({ ingredient, role }) => (
          <li key={ingredient.id} className="gg__part">
            <span className="gg__name">{ingredient.document.name}</span>
            <select
              className="panel__select"
              aria-label={t('positionOf', { name: ingredient.document.name })}
              value={settings.tags[ingredient.id] ?? ''}
              onChange={(e) => {
                setTag(ingredient.id, e.target.value);
              }}
            >
              <option value="">
                {t('detected', {
                  role: describeRole(
                    role.auto ? role : { kind: 'none', auto: true },
                    t,
                    positionName,
                  ),
                })}
              </option>
              <option value={DESTINATION_TAG}>{t('dest')}</option>
              {standard.positions.map((p) => (
                <option key={p.name} value={p.name}>
                  {positionName(p.name)} {p.left}-{p.right}
                </option>
              ))}
              <option value={NO_POSITION_TAG}>{t('leaveOut')}</option>
            </select>
          </li>
        ))}
      </ul>
      {unplaced.length > 0 && (
        <p className="panel__note panel__note--quiet">
          {t('notPlaced', {
            names: unplaced.map((r) => r.ingredient.document.name).join(', '),
            standard: standardName(standard),
            enzyme: enzymeName,
          })}
        </p>
      )}

      {slots.length === 0 || plan === null ? (
        <p className="panel__note">{t('placeParts')}</p>
      ) : (
        <>
          <ul className="gg__parts" aria-label={t('slots')}>
            {slots.map((s) => (
              <li key={s.label} className="gg__part">
                <span className="gg__name">{slotName(s)}</span>
                <span className="gg__detail">
                  {s.left}-{s.right} · {s.parts.map((p) => p.document.name).join(', ')}
                </span>
              </li>
            ))}
          </ul>
          {plan.gapDetails.map(({ slot, side }) => (
            <p key={`${slot.label}-${side}`} className="panel__note panel__note--warn">
              {t(side === 'after' ? 'gapAfter' : 'gapBefore', {
                name: slotName(slot),
                end: side === 'after' ? slot.right : slot.left,
              })}
            </p>
          ))}
          {plan.tooMany ? (
            <p className="panel__error">{t('tooMany', { total: plan.total.toLocaleString() })}</p>
          ) : (
            <>
              <p className="panel__note" aria-label={t('summary')}>
                {t('summaryCount', {
                  count: plan.total,
                  formed: formed.length,
                  failed: failed.length > 0 ? t('failed', { count: failed.length }) : '',
                })}
              </p>
              <ol className="part-list" aria-label={t('products')}>
                {rows.slice(0, SHOWN).map((p) => (
                  <ProductRow
                    key={p.parts.map((x) => x.id).join('|')}
                    product={p}
                    onAssemble={assemble}
                    onCheck={(q) => {
                      assemble(q, true);
                    }}
                  />
                ))}
              </ol>
              {rows.length > SHOWN && (
                <p className="panel__note panel__note--quiet">
                  {t('more', { count: rows.length - SHOWN })}
                </p>
              )}
              {formed.length > 1 && (
                <div className="panel__buttons">
                  <button
                    type="button"
                    className="button button--primary button--small"
                    disabled={formed.length > ASSEMBLE_ALL_MAX}
                    data-tip={
                      formed.length > ASSEMBLE_ALL_MAX
                        ? t('assembleLimit', { max: ASSEMBLE_ALL_MAX })
                        : t('assembleTip')
                    }
                    onClick={() => {
                      for (const p of formed) assemble(p);
                    }}
                  >
                    {t('assembleAll', { count: formed.length })}
                  </button>
                </div>
              )}
              {firstFormed !== null && (
                <>
                  <AssemblyWarnings
                    texts={firstFormed.warnings.map((w) => methodMessage(t, w.text, w.message))}
                  />
                  <FidelityReport
                    overhangs={firstFormed.order.map((p) => p.fragment.left.overhang)}
                    table={fidelityTable}
                  />
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
