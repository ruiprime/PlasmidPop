import { useTranslation } from 'react-i18next';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { type Feature, type TranslationScope, GC_WINDOW_CHOICES } from '@/core';
import { type MapTranslate } from '@/view/mapText';
import { type FontSize, type ResidueNumbering, FONT_SIZES } from '@/view/linear';
import {
  describeTranscript,
  transcriptOptionLabel,
  planTranscripts,
  transcriptKey,
  transcriptVariants,
} from '@/view/transcriptPick';
import { drawableTypes, hiddenTypeCount } from '@/view/visibleFeatures';

import { analytics } from '../analytics';
import { type TraceSize, editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { type Choice, SegmentedChoices } from './SegmentedChoices';
import { useAltKey, useBindingLabel } from './useAltKey';
import { useMenu } from './useMenu';
import { ToolbarContent } from './ToolbarIcon';

const SIZE_LABELS: Readonly<Record<FontSize, string>> = {
  11: 'small',
  13: 'medium',
  16: 'large',
};

/** Row widths offered beside "Fit"; wider than the window scrolls sideways. */
const ROW_WIDTHS: readonly number[] = [30, 60, 90, 120];

/**
 * The tick is decoration: `aria-checked` is what says which item is chosen.
 * A `hint` before it is the item's key, which `aria-keyshortcuts` carries.
 */
function Tick({ on, hint }: { readonly on: boolean; readonly hint?: string }) {
  return (
    <span className="menu__shortcut" aria-hidden="true">
      {hint}
      {on ? (hint === undefined ? '✓' : ' ✓') : ''}
    </span>
  );
}

/** A read's trace: how tall above its bases, or not drawn (#55). */
const traceSizes = (f: MapTranslate): readonly Choice<TraceSize>[] => [
  { value: 'off', label: f('traceHidden'), title: f('traceHiddenTip') },
  { value: 'short', label: f('traceShort'), title: f('traceShortTip') },
  {
    value: 'tall',
    label: f('traceTall'),
    title: f('traceTallTip'),
  },
];

/** Which CDS features get a translation line (#304). */
const translationScopes = (f: MapTranslate): readonly Choice<TranslationScope>[] => [
  { value: 'all', label: f('allCds'), title: f('allCdsTip') },
  { value: 'selected', label: f('selectedCds'), title: f('selectedCdsTip') },
  {
    value: 'gene',
    label: f('perGene'),
    title: f('perGeneTip'),
  },
];

/** Which residues of a CDS translation carry their number (#97). */
const residueNumberings = (f: MapTranslate): readonly Choice<ResidueNumbering>[] => [
  { value: 'off', label: f('off'), title: f('offTip') },
  {
    value: 'tens',
    label: f('everyTenth'),
    title: f('everyTenthTip'),
  },
  {
    value: 'every',
    label: f('all'),
    title: f('allTip'),
  },
];

const textSizes = (f: MapTranslate): readonly Choice<FontSize>[] =>
  FONT_SIZES.map((size) => ({
    value: size,
    label: f(SIZE_LABELS[size]),
    title: f('sizeTip', { size: f(SIZE_LABELS[size]) }),
  }));

const rowChoices = (f: MapTranslate): readonly Choice<number | null>[] => [
  { value: null, label: f('fit'), title: f('fitTip') },
  ...ROW_WIDTHS.map((bases) => ({
    value: bases,
    label: String(bases),
    title: f('fixedRow', { bases }),
  })),
];

/**
 * A setting's row: its name on the left and its control on the right, as in
 * a settings list. `sub` indents a row that belongs to the one above it.
 */
function Row({
  label,
  note,
  sub = false,
  tip,
  children,
}: {
  readonly label: string;
  readonly note?: string | undefined;
  readonly sub?: boolean;
  readonly tip?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <div className={`menu__item menu__row${sub ? ' menu__row--sub' : ''}`} data-tip={tip}>
      <span className="menu__row-label">
        {label}
        {note !== undefined && <span className="menu__group-note"> · {note}</span>}
      </span>
      {children}
    </div>
  );
}

/**
 * A setting with a few choices, as a row of buttons (`SegmentedChoices`):
 * every choice in view and one click to try it. Disabled as a whole when
 * the setting has nothing to apply to, with the reason as the row's tooltip.
 */
function Choices<T extends string | number | null>({
  label,
  note,
  choices,
  value,
  disabled = false,
  disabledTip,
  onChange,
}: {
  readonly label: string;
  readonly note?: string | undefined;
  readonly choices: readonly Choice<T>[];
  /** The chosen one; `undefined` when the setting holds a value not offered here. */
  readonly value: T | undefined;
  readonly disabled?: boolean;
  readonly disabledTip?: string | undefined;
  readonly onChange: (value: T) => void;
}) {
  return (
    <Row label={label} note={note} tip={disabled ? disabledTip : undefined}>
      <SegmentedChoices
        label={label}
        choices={choices}
        value={value}
        disabled={disabled}
        small
        onChange={onChange}
      />
    </Row>
  );
}

/**
 * The feature types the document has, each a tick: unticked, the map, the
 * sequence view and the ribbon leave that type out (#305). The Features list
 * still shows them, and nothing is written to the file.
 */
function FeatureTypes({ features }: { readonly features: readonly Feature[] }) {
  const { t: f } = useTranslation('map', { keyPrefix: 'formatMenu' });
  const { hiddenFeatureTypes } = useEditorState();
  const types = drawableTypes(features);
  const hidden = hiddenTypeCount(features, hiddenFeatureTypes);
  if (types.length === 0) return null;
  return (
    <>
      <p className="menu__group-label">
        {f('featureTypes')}
        {hidden > 0 && (
          <span className="menu__group-note"> · {f('hiddenTypes', { count: hidden })}</span>
        )}
      </p>
      {types.map((type) => {
        const on = !hiddenFeatureTypes.has(type);
        return (
          <button
            key={type}
            type="button"
            role="menuitemcheckbox"
            aria-checked={on}
            className="menu__item"
            data-tip={f('drawType', { type })}
            onClick={() => {
              analytics.trackOnce('view', 'format', 'feature-types');
              editorStore.setFeatureTypeHidden(type, on);
            }}
          >
            <span>{type}</span>
            <Tick on={on} />
          </button>
        );
      })}
      {hidden > 0 && (
        <button
          type="button"
          role="menuitem"
          className="menu__item"
          onClick={() => {
            editorStore.setHiddenFeatureTypes([]);
          }}
        >
          <span>{f('showAllTypes')}</span>
        </button>
      )}
      <div className="menu__separator" role="separator" />
    </>
  );
}

/**
 * One row per gene with two or more transcript variants (item 119): a select
 * of **All** and each variant's accession. Picking one leaves the gene's
 * other mRNAs, and the CDSs and peptides only they carry, out of the views
 * and the Features list; nothing is removed, and All brings them back.
 * Absent when the document has no gene with variants.
 */
function TranscriptPicker({
  features,
  seqLength,
}: {
  readonly features: readonly Feature[];
  readonly seqLength: number;
}) {
  const { t: f } = useTranslation('map', { keyPrefix: 'formatMenu' });
  const { transcriptPicks } = useEditorState();
  const variants = useMemo(() => transcriptVariants(features, seqLength), [features, seqLength]);
  const picked = useMemo(
    () => planTranscripts(features, transcriptPicks, seqLength).picked,
    [features, transcriptPicks, seqLength],
  );
  if (variants.size === 0) return null;
  return (
    <>
      <p className="menu__group-label">
        {f('transcripts')}
        {picked.size > 0 && (
          <span className="menu__group-note">
            {' '}
            · {f('pickedTranscripts', { count: picked.size })}
          </span>
        )}
      </p>
      {[...variants].map(([gene, mRNAs]) => {
        const chosen = picked.get(gene)?.[0];
        return (
          <Row key={gene} label={gene} tip={f('transcriptTip', { gene, count: mRNAs.length })}>
            <select
              aria-label={f('geneTranscript', { gene })}
              value={chosen === undefined ? 'all' : transcriptKey(chosen)}
              onChange={(e) => {
                analytics.trackOnce('view', 'format', 'transcript');
                editorStore.pickTranscript(gene, e.target.value === 'all' ? null : e.target.value);
              }}
            >
              <option value="all">{f('allTranscripts', { count: mRNAs.length })}</option>
              {mRNAs.map((m) => (
                <option key={m.id} value={transcriptKey(m)} title={describeTranscript(m)}>
                  {transcriptOptionLabel(m)}
                </option>
              ))}
            </select>
          </Row>
        );
      })}
      {picked.size > 0 && (
        <button
          type="button"
          role="menuitem"
          className="menu__item"
          onClick={() => {
            editorStore.setTranscriptPicks(new Map());
          }}
        >
          <span>{f('showAllTranscripts')}</span>
        </button>
      )}
      <div className="menu__separator" role="separator" />
    </>
  );
}

/**
 * How the sequence view draws — text size, how many bases go in a row,
 * whether the complement is numbered too and whether bases are coloured,
 * then the tracks around the strands — and, since it is the other thing
 * about the arrangement rather than the document, a way back from wherever
 * the splitters were dragged to. These are preferences for the app, not the
 * document, and they are remembered between sessions.
 *
 * Laid out as a settings list rather than a menu of one item per choice
 * (item 92): a setting is one row, its choices side by side, so the whole
 * menu is in view on a laptop screen and a choice is one click without
 * reading past the others.
 */
export function FormatMenu() {
  const { t } = useTranslation('common');
  const { t: f } = useTranslation('map', { keyPrefix: 'formatMenu' });
  const {
    seqFontSize,
    seqBasesPerRow,
    numberComplement,
    translationScope,
    residueNumbering,
    colorBases,
    showGc,
    gcWindow,
    traceSize,
    history,
    baseColors,
    hiddenFeatureTypes,
    transcriptPicks,
  } = useEditorState();
  const features = history?.present.features.all() ?? [];
  const seqLength = history?.present.length ?? 0;
  const hiddenTypes = hiddenTypeCount(features, hiddenFeatureTypes);
  const pickedGenes = planTranscripts(features, transcriptPicks, seqLength).picked.size;
  const notes = [
    ...(hiddenTypes > 0 ? [f('countHidden', { count: hiddenTypes })] : []),
    ...(pickedGenes > 0 ? [f('countPicked', { count: pickedGenes })] : []),
  ];
  // Typed values are committed on Enter or on leaving the box, not per key.
  const [rowDraft, setRowDraft] = useState<string | null>(null);
  const customRow = seqBasesPerRow !== null && !ROW_WIDTHS.includes(seqBasesPerRow);
  const commitRow = (): void => {
    if (rowDraft === null) return;
    const n = Number.parseInt(rowDraft, 10);
    if (Number.isFinite(n)) {
      analytics.trackOnce('view', 'format', 'bases-per-row');
      editorStore.setSeqBasesPerRow(n);
    }
    setRowDraft(null);
  };

  // The colour pickers start from what is drawn: the user's own, or the theme's.
  const shownColors = (): Record<'a' | 'c' | 'g' | 't', string> => {
    if (baseColors !== null) return { ...baseColors };
    const css = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string): string => {
      const raw = css.getPropertyValue(name).trim();
      return /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback;
    };
    return {
      a: v('--seq-base-a', '#2f7d32'),
      c: v('--seq-base-c', '#1b6ec8'),
      g: v('--seq-base-g', '#8a5a00'),
      t: v('--seq-base-t', '#c0392b'),
    };
  };
  // The trace sizes can be set only while a read with a trace is in front.
  const hasTrace = history?.present.read?.trace != null;
  const isProtein = history?.present.isProtein === true;
  // Every item leaves the menu open: the point is to try a size or a row
  // width and see the view change behind it. Escape or a click outside closes.
  const { open, toggle, ref } = useMenu();
  // Alt+O opens it with its first item focused, so Tab walks the items (#34).
  const focusFirst = useRef(false);
  useAltKey('format-menu', () => {
    analytics.shortcut('alt+o');
    focusFirst.current = !open;
    toggle();
  });
  const key = useBindingLabel('format-menu');
  const gcKey = useBindingLabel('toggle-gc');
  useEffect(() => {
    if (!open || !focusFirst.current) return;
    focusFirst.current = false;
    ref.current?.querySelector<HTMLElement>('[role="menu"] button')?.focus();
  }, [open, ref]);

  return (
    <div className="menu" ref={ref}>
      <button
        type="button"
        className="button"
        aria-label={t('format')}
        aria-keyshortcuts={key}
        data-tip={[
          f('menuTip', { key }),
          hiddenTypes > 0 && f('hiddenTypes', { count: hiddenTypes }),
          pickedGenes > 0 && f('pickedTranscripts', { count: pickedGenes }),
        ]
          .filter(Boolean)
          .join(f('separator'))}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <ToolbarContent icon="format">{t('format')}</ToolbarContent>
        {notes.map((note) => (
          <span key={note} className="menu__group-note toolbar__label">
            {' '}
            · {note}
          </span>
        ))}{' '}
        <span className="button__caret">▾</span>
      </button>
      {open && (
        <div className="menu__list menu__list--settings" role="menu" aria-label={f('formatLayout')}>
          <p className="menu__group-label">{f('seqView')}</p>
          <Choices
            label={f('textSize')}
            choices={textSizes(f)}
            value={seqFontSize}
            onChange={(size) => {
              analytics.trackOnce('view', 'format', 'font-size');
              editorStore.setSeqFontSize(size);
            }}
          />
          <Choices
            label={f('rowBases')}
            choices={rowChoices(f)}
            value={customRow ? undefined : seqBasesPerRow}
            onChange={(bases) => {
              analytics.trackOnce('view', 'format', 'bases-per-row');
              editorStore.setSeqBasesPerRow(bases);
            }}
          />
          <label className="menu__item menu__row menu__row--sub" data-tip={f('rowTip')}>
            <span className="menu__row-label">{f('other')}</span>
            <span className="menu__row-control">
              <input
                className="panel__number"
                type="number"
                min={10}
                max={1000}
                aria-label={f('rowBases')}
                value={rowDraft ?? (customRow ? String(seqBasesPerRow) : '')}
                placeholder={f('bases')}
                onChange={(e) => {
                  setRowDraft(e.target.value);
                }}
                onBlur={commitRow}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRow();
                }}
              />
              <Tick on={customRow} />
            </span>
          </label>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={numberComplement}
            className="menu__item"
            data-tip={f('numberComplementTip')}
            onClick={() => {
              analytics.trackOnce('view', 'format', 'number-complement');
              editorStore.setNumberComplement(!numberComplement);
            }}
          >
            <span>{f('numberComplement')}</span>
            <Tick on={numberComplement} />
          </button>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={colorBases}
            className="menu__item"
            data-tip={f('colorBasesTip')}
            onClick={() => {
              analytics.trackOnce('view', 'format', 'color-bases');
              editorStore.setColorBases(!colorBases);
            }}
          >
            <span>{f('colorBases')}</span>
            <Tick on={colorBases} />
          </button>
          {colorBases && (
            <div
              className="menu__item menu__row menu__row--sub menu__row--swatches"
              role="group"
              aria-label={f('baseColors')}
            >
              {(['a', 'c', 'g', 't'] as const).map((base) => (
                <label
                  key={base}
                  className="menu__swatch"
                  data-tip={f('colorTip', { base: base.toUpperCase() })}
                >
                  {base.toUpperCase()}
                  <input
                    type="color"
                    aria-label={f('baseColor', { base: base.toUpperCase() })}
                    value={shownColors()[base]}
                    onChange={(e) => {
                      analytics.trackOnce('view', 'format', 'base-colours');
                      editorStore.setBaseColors({ ...shownColors(), [base]: e.target.value });
                    }}
                  />
                </label>
              ))}
              <button
                type="button"
                className="button button--quiet button--small"
                disabled={baseColors === null}
                data-tip={f('resetColorsTip')}
                onClick={() => {
                  editorStore.setBaseColors(null);
                }}
              >
                {f('resetColors')}
              </button>
            </div>
          )}
          <div className="menu__separator" role="separator" />
          <p className="menu__group-label">{f('tracks')}</p>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={showGc}
            aria-keyshortcuts={gcKey}
            className="menu__item"
            disabled={isProtein}
            data-tip={isProtein ? f('proteinGc') : f('gcTip', { key: gcKey })}
            onClick={() => {
              analytics.trackOnce('view', 'format', 'gc');
              editorStore.setShowGc(!showGc);
            }}
          >
            <span>{f('gcTrack')}</span>
            <Tick on={showGc} hint={gcKey} />
          </button>
          {showGc && !isProtein && (
            <Row label={f('window')} sub tip={f('windowTip')}>
              <select
                aria-label={f('gcWindow')}
                value={gcWindow === null ? 'auto' : String(gcWindow)}
                onChange={(e) => {
                  analytics.trackOnce('view', 'format', 'gc-window');
                  editorStore.setGcWindow(
                    e.target.value === 'auto' ? null : Number(e.target.value),
                  );
                }}
              >
                <option value="auto">{f('automatic')}</option>
                {GC_WINDOW_CHOICES.map((w) => (
                  <option key={w} value={w}>
                    {w} bp
                  </option>
                ))}
              </select>
            </Row>
          )}
          <Choices
            label={f('translations')}
            note={isProtein ? f('cdsNote') : undefined}
            choices={translationScopes(f)}
            value={translationScope}
            // A protein has no CDS to translate (#66).
            disabled={isProtein}
            disabledTip={f('noCds')}
            onChange={(scope) => {
              analytics.trackOnce('view', 'format', 'translation-scope');
              editorStore.setTranslationScope(scope);
            }}
          />
          <Choices
            label={f('residueNumbers')}
            note={isProtein ? f('cdsNote') : undefined}
            choices={residueNumberings(f)}
            value={residueNumbering}
            // A protein's ruler already counts its residues (#66).
            disabled={isProtein}
            disabledTip={f('proteinRuler')}
            onChange={(numbering) => {
              analytics.trackOnce('view', 'format', 'residue-numbers');
              editorStore.setResidueNumbering(numbering);
            }}
          />
          <Choices
            label={f('trace')}
            note={hasTrace ? undefined : f('traceNote')}
            choices={traceSizes(f)}
            value={traceSize}
            // Always listed, so it can be found; set only with a trace to see.
            disabled={!hasTrace}
            disabledTip={f('noTrace')}
            onChange={(size) => {
              analytics.trackOnce('view', 'format', 'trace');
              editorStore.setTraceSize(size);
            }}
          />
          <div className="menu__separator" role="separator" />
          <FeatureTypes features={features} />
          <TranscriptPicker features={features} seqLength={seqLength} />
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            data-tip={f('resetLayoutTip')}
            onClick={() => {
              editorStore.resetLayout();
            }}
          >
            <span>{f('resetLayout')}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            data-tip={f('shortcutsTip')}
            onClick={() => {
              toggle();
              editorStore.showKeysDialog(true);
            }}
          >
            <span>{f('shortcuts')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
