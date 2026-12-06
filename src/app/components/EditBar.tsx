import { useTranslation } from 'react-i18next';
import { useState } from 'react';

import { type SeqDocument, hasOverhang, hasTool, isEmptyRange, unitName } from '@/core';

import { analytics } from '../analytics';
import { deleteSelection } from '../editing';
import { BaseStyleMenu } from './BaseStyleMenu';
import { CaseMenu } from './CaseMenu';
import { editorStore } from '../state/editorStore';
import { VIEW_MENU_QUERY } from '../state/layout';
import { useEditorState } from '../state/useEditorStore';
import { tipWithKey, useBindingLabel } from './useAltKey';
import { useMediaQuery } from './useMediaQuery';
import { ViewMenu } from './ViewMenu';
import { VIEWS } from './viewChoices';

function FindIcon() {
  return (
    <svg className="editbar__icon" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="6.5" cy="6.5" r="4.5" />
      <path d="M10 10l4.5 4.5" />
    </svg>
  );
}

function BinIcon() {
  return (
    <svg className="editbar__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.5 6.5v5M9.5 6.5v5" />
    </svg>
  );
}

interface Props {
  readonly doc: SeqDocument;
}

export function EditBar({ doc }: Props) {
  const { t } = useTranslation('common');
  const units = t(unitName(doc.alphabet, true));
  const { selection, view, showCutSites } = useEditorState();
  const viewAsMenu = useMediaQuery(VIEW_MENU_QUERY);
  const viewKey = useBindingLabel('cycle-view');
  const cutSitesKey = useBindingLabel('toggle-cut-sites');
  const hasRange = selection !== null && !isEmptyRange(selection);
  const hasCaret = selection !== null;
  // The less-used controls sit behind More on a narrow bar (container query
  // in styles.css); on a wide one the group is not there to see (#292).
  const [more, setMore] = useState(false);

  return (
    <div className="editbar" role="toolbar" aria-label={t('edit')}>
      <button
        type="button"
        className="button button--small"
        disabled={!hasRange}
        data-tip={t('newFeatureTip', { units })}
        onClick={() => {
          editorStore.addFeatureFromSelection();
        }}
      >
        {t('addFeature')}
      </button>
      <button
        type="button"
        className="button button--small"
        disabled={!hasRange}
        aria-label={t('delSelection')}
        data-tip={t('delSelection')}
        onClick={() => {
          if (selection !== null) editorStore.applyPlan(deleteSelection(doc, selection));
        }}
      >
        <BinIcon />
      </button>
      <span className="editbar__divider" />
      {hasTool(doc, 'reverseComplement') && (
        <button
          type="button"
          className="button button--small"
          data-tip={t('revTip')}
          onClick={() => {
            editorStore.apply({ type: 'reverseComplement' });
          }}
        >
          {t('revComp')}
        </button>
      )}
      {/* Only a sticky-ended linear molecule has anything to blunt (#8). */}
      {hasOverhang(doc.ends) && (
        <>
          <button
            type="button"
            className="button button--small"
            data-tip="Klenow or T4 DNA polymerase: fill 5′ overhangs in, chew 3′ ones back"
            onClick={() => {
              editorStore.apply({ type: 'bluntEnds', method: 'fill' });
            }}
          >
            Blunt (fill in)
          </button>
          <button
            type="button"
            className="button button--small"
            data-tip="Mung bean nuclease: remove every overhang, 5′ or 3′"
            onClick={() => {
              editorStore.apply({ type: 'bluntEnds', method: 'trim' });
            }}
          >
            Blunt (trim)
          </button>
        </>
      )}
      <div className={`editbar__more${more ? ' editbar__more--open' : ''}`}>
        <button
          type="button"
          className="button button--small editbar__more-toggle"
          aria-haspopup="true"
          aria-expanded={more}
          onClick={() => {
            setMore(!more);
          }}
        >
          {t('more')} <span className="button__caret">▾</span>
        </button>
        <div className="editbar__more-items">
          <BaseStyleMenu doc={doc} selection={selection} />
          <CaseMenu selection={selection} />
          {hasTool(doc, 'circular') && doc.isCircular && (
            <button
              type="button"
              className="button button--small"
              disabled={!hasCaret}
              data-tip={t('originTip')}
              onClick={() => {
                if (selection !== null)
                  editorStore.apply({ type: 'setOrigin', position: selection.start });
              }}
            >
              {t('origin')}
            </button>
          )}
        </div>
      </div>
      {hasTool(doc, 'circular') && (
        <div className="editbar__views">
          <button
            type="button"
            className="button button--small"
            data-tip={doc.isCircular ? t('linearTip') : t('circularTip')}
            onClick={() => {
              editorStore.apply({
                type: 'setTopology',
                topology: doc.isCircular ? 'linear' : 'circular',
              });
            }}
          >
            {doc.isCircular ? t('makeLinear') : t('makeCircular')}
          </button>
          {viewAsMenu ? (
            <ViewMenu />
          ) : (
            <div
              className="segmented segmented--small"
              role="group"
              aria-label={t('view')}
              data-tip={viewKey ? t('viewTip', { key: viewKey }) : undefined}
            >
              {VIEWS.map(({ mode }) => (
                <button
                  key={mode}
                  type="button"
                  className={`segmented__button${view === mode ? ' segmented__button--active' : ''}`}
                  aria-pressed={view === mode}
                  onClick={() => {
                    analytics.trackOnce('view', 'mode', mode);
                    editorStore.setView(mode);
                  }}
                >
                  {t(mode)}
                </button>
              ))}
            </div>
          )}
          {hasTool(doc, 'enzymes') && (
            <button
              type="button"
              className="button button--small button--toggle"
              aria-pressed={showCutSites}
              aria-keyshortcuts={cutSitesKey || undefined}
              data-tip={tipWithKey(t('cutSitesTip'), cutSitesKey)}
              onClick={() => {
                analytics.trackOnce('view', 'toggle', 'cut-sites');
                editorStore.setShowCutSites(!showCutSites);
              }}
            >
              {t('cutSites')}
            </button>
          )}
        </div>
      )}
      <button
        type="button"
        className="button button--small"
        aria-label={t('find')}
        data-tip={t('findTip', { units })}
        onClick={() => {
          editorStore.setFindOpen(true);
        }}
      >
        <FindIcon />
      </button>
      <span className="editbar__hint" data-tip={t('insertTip', { units })}>
        {t('insert', { units })}
      </span>
    </div>
  );
}
