import { useTranslation } from 'react-i18next';
import { analytics } from '../analytics';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { ToolbarContent } from './ToolbarIcon';
import { useBindingLabel } from './useAltKey';
import { useMenu } from './useMenu';
import { VIEWS } from './viewChoices';

/**
 * The view switch where the toolbar has no room for three buttons (#495,
 * `VIEW_MENU_QUERY`): one button that shows the view in front by its drawing,
 * and a menu of the three with a check on the current one. Alt+V steps
 * through them as it does beside the three-way control.
 */
export function ViewMenu() {
  const { t } = useTranslation('common');
  const { view } = useEditorState();
  const { open, toggle, close, ref } = useMenu();
  const viewKey = useBindingLabel('cycle-view');
  const current = VIEWS.find((v) => v.mode === view) ?? VIEWS[0];
  if (current === undefined) return null;
  const label = t('viewChoice', { view: t(current.mode) });

  return (
    <div className="menu view-menu" ref={ref}>
      <button
        type="button"
        className="button button--small"
        data-tip={viewKey ? t('viewChoiceTip', { view: t(current.mode), key: viewKey }) : label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <ToolbarContent icon={current.icon}>{t(current.mode)}</ToolbarContent>{' '}
        <span className="button__caret">▾</span>
      </button>
      {open && (
        <div className="menu__list" role="menu" aria-label={t('view')}>
          {VIEWS.map(({ mode }) => (
            <button
              key={mode}
              type="button"
              role="menuitemradio"
              aria-checked={view === mode}
              className="menu__item"
              onClick={() => {
                close();
                analytics.trackOnce('view', 'mode', mode);
                editorStore.setView(mode);
              }}
            >
              <span>{t(mode)}</span>
              <span className="menu__shortcut" aria-hidden="true">
                {view === mode ? '✓' : ''}
              </span>
            </button>
          ))}
          {viewKey && (
            <>
              <div className="menu__separator" />
              <p className="view-menu__note">{t('viewTip', { key: viewKey })}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
