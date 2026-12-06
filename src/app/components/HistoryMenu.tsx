import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { analytics } from '../analytics';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { useMenu } from './useMenu';

/** The Edit menu operates on the document or, with the Bench in front, the shelf. */
export function HistoryMenu() {
  const { t } = useTranslation('common');
  const { history, front, shelfUndo, shelfRedo } = useEditorState();
  const { open, toggle, close, ref } = useMenu({ closeOnFocusOutside: true });
  const trigger = useRef<HTMLButtonElement>(null);
  const bench = front === 'bench';
  const documentHistory = front === 'document' ? history : null;
  const undoLabel = bench ? shelfUndo : documentHistory?.undoLabel;
  const redoLabel = bench ? shelfRedo : documentHistory?.redoLabel;
  const position = documentHistory?.position ?? 0;
  // List the newest step first, with the state before any edits at the bottom.
  const entries =
    open && documentHistory && documentHistory.size > 0
      ? [
          ...documentHistory.labels.map((label, i) => ({ label, position: i + 1 })).reverse(),
          { label: t('openedDoc'), position: 0 },
        ]
      : [];

  const finish = (): void => {
    close();
    trigger.current?.focus();
  };

  const undo = (): void => {
    if (undoLabel == null) return;
    if (bench) editorStore.undoShelf();
    else editorStore.undo();
    finish();
  };

  const redo = (): void => {
    if (redoLabel == null) return;
    if (bench) editorStore.redoShelf();
    else editorStore.redo();
    finish();
  };

  return (
    <div
      className="menu history"
      ref={ref}
      onKeyDown={(event) => {
        if ((!event.ctrlKey && !event.metaKey) || event.altKey) return;
        const key = event.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        event.preventDefault();
        event.stopPropagation();
        analytics.shortcut('ctrl+z');
        if (key === 'y' || event.shiftKey) redo();
        else undo();
      }}
    >
      <button
        type="button"
        className="toolbar__command"
        ref={trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        {t('edit')}
      </button>
      {open && (
        <div
          className="menu__list menu__list--start history__list"
          role="menu"
          aria-label={t('edit')}
        >
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            disabled={undoLabel == null}
            aria-keyshortcuts="Control+Z Meta+Z"
            data-tip={undoLabel == null ? t('undoTip') : t('undoAction', { action: undoLabel })}
            onClick={undo}
          >
            <span>{t('undo')}</span>
            <span className="menu__shortcut" aria-hidden="true">
              Ctrl+Z
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu__item"
            disabled={redoLabel == null}
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
            data-tip={redoLabel == null ? t('redoTip') : t('redoAction', { action: redoLabel })}
            onClick={redo}
          >
            <span>{t('redo')}</span>
            <span className="menu__shortcut" aria-hidden="true">
              Ctrl+Shift+Z
            </span>
          </button>
          {entries.length > 0 && (
            <>
              <div className="menu__separator" role="separator" />
              <p className="menu__group-label">{t('history')}</p>
              <div role="group" aria-label={t('history')}>
                {entries.map((entry) => {
                  const current = entry.position === position;
                  const undone = entry.position > position;
                  return (
                    <button
                      key={entry.position}
                      type="button"
                      role="menuitemradio"
                      aria-checked={current}
                      className={`menu__item history__item${current ? ' history__item--current' : ''}${undone ? ' history__item--undone' : ''}`}
                      data-tip={
                        current
                          ? t('currentState')
                          : undone
                            ? t('redoToChange')
                            : entry.position === 0
                              ? t('undoEverything')
                              : t('undoToChange')
                      }
                      onClick={() => {
                        editorStore.jumpHistory(entry.position);
                        finish();
                      }}
                    >
                      <span className="history__step">
                        {entry.position === 0 ? '' : String(entry.position)}
                      </span>
                      <span className="history__label">{entry.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
