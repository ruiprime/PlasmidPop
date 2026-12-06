import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';

import { analytics } from '../analytics';
import { type EditsBaseline, editorStore, effectiveEditsBaseline } from '../state/editorStore';
import {
  changeStops,
  describeEditDiff,
  describeIdentityChange,
  editsBaselineLabel,
} from '../editsView';
import { goToChange, useEditDiff, useIdentityChange } from '../state/editDiff';
import { useEditorState } from '../state/useEditorStore';
import { useBindingLabel } from './useAltKey';
import { useMenu } from './useMenu';

/**
 * The baselines that can be picked directly; "marked" is set by the action
 * below them, and "compared" by Compare with…'s Mark in the views.
 */
const CHOICES = ['off', 'opened', 'saved'] as const;

/**
 * Picks what the sequence view marks changes against, like tracked changes.
 * The button says whether marks are on and how much is marked; the menu
 * chooses the baseline, can move it to the present state, and steps from
 * one marked change to the next.
 */
export function EditsMenu() {
  const { t } = useTranslation('common');
  const state = useEditorState();
  const { savedDoc, origin, compared, history } = state;
  const editsBaseline = effectiveEditsBaseline(state);
  const diff = useEditDiff();
  const identity = useIdentityChange();
  const { open, toggle, close, ref } = useMenu({ closeOnFocusOutside: true });
  const editsKey = useBindingLabel('toggle-edits');
  const nextKey = useBindingLabel('next-change');
  const previousKey = useBindingLabel('next-change', true);
  const doc = history?.present ?? null;
  const stops = useMemo(
    () => (doc === null ? [] : changeStops(diff, doc.length, doc.topology === 'circular')),
    [diff, doc],
  );

  const on = editsBaseline !== 'off';
  // A rename or a change of shape marks no base but is a change all the same (#31).
  const summary = [describeEditDiff(diff, t), describeIdentityChange(identity, t)]
    .filter((part) => part !== '')
    .join(' · ');
  const label = editsBaselineLabel(editsBaseline, compared?.name ?? null, t);
  const status = !on
    ? t('revision.noMarks')
    : summary === ''
      ? editsBaseline === 'compared'
        ? t('revision.unchangedFrom', { name: compared?.name ?? '' })
        : t('revision.unchanged', { baseline: label.toLowerCase() })
      : t('revision.tally', { baseline: label, summary });

  const choices: readonly EditsBaseline[] = compared === null ? CHOICES : [...CHOICES, 'compared'];

  return (
    <div className="menu edits" ref={ref}>
      <button
        type="button"
        className="toolbar__command"
        data-tip={t(editsKey ? 'revision.menuTip' : 'revision.menuTipUnbound', {
          status,
          key: editsKey,
        })}
        aria-label={t('edits')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        {t('edits')}
        {on && summary !== '' && (
          <span className="edits__dot" data-tip={summary}>
            {' '}
            •
          </span>
        )}
      </button>
      {open && (
        <div className="menu__list" role="menu" aria-label={t('revision.markChanges')}>
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              role="menuitemradio"
              aria-checked={editsBaseline === choice}
              className="menu__item"
              data-tip={t(`revision.${choice}Tip`, { name: compared?.name ?? '' })}
              onClick={() => {
                close();
                analytics.track('edits', 'baseline', choice);
                editorStore.setEditsBaseline(choice);
              }}
            >
              <span>{editsBaselineLabel(choice, compared?.name ?? null, t)}</span>
              <span className="menu__shortcut">
                {editsBaseline === choice ? '✓' : ''}
                {/* A copy falls back to the file it came from, so only a
                    document that came from nowhere has nothing to compare to. */}
                {choice === 'saved' && savedDoc === null && origin === null
                  ? ` ${t('revision.notDownloaded')}`
                  : ''}
              </span>
            </button>
          ))}
          <div className="menu__separator" />
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            data-tip={t('revision.markHereTip')}
            onClick={() => {
              close();
              editorStore.markEditsFromHere();
            }}
          >
            <span>{t('revision.markHere')}</span>
            <span className="menu__shortcut">{editsBaseline === 'marked' ? '✓' : ''}</span>
          </button>
          <div className="menu__separator" />
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            disabled={stops.length === 0}
            data-tip={t('revision.nextTip')}
            onClick={() => {
              close();
              goToChange(1);
            }}
          >
            <span>{t('revision.next')}</span>
            <span className="menu__shortcut">{nextKey}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            disabled={stops.length === 0}
            data-tip={t('revision.previousTip')}
            onClick={() => {
              close();
              goToChange(-1);
            }}
          >
            <span>{t('revision.previous')}</span>
            <span className="menu__shortcut">{previousKey}</span>
          </button>
          <div className="menu__separator" />
          <p className="edits__summary">{summary === '' ? t('revision.empty') : summary}</p>
        </div>
      )}
    </div>
  );
}
