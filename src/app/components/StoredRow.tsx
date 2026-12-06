import { useTranslation } from 'react-i18next';
import { formatLength } from '@/core';
import { type DocumentSummary, type ListEntry, sameTag } from '@/storage';

import { formatWhen } from '../formatWhen';
import { InlineRename } from './InlineRename';

/** What a stored document's row and the groups of them do; the lists differ only in which they pass. */
export interface RowActions {
  readonly openIds: ReadonlySet<string>;
  readonly renamingId: string | null;
  readonly onOpen: (id: string) => void;
  readonly onStartRename: (id: string) => void;
  readonly onRename: (id: string, name: string) => void;
  readonly onDoneRename: () => void;
  readonly onKeep?: (ids: readonly string[]) => void;
  readonly onRemove: (docs: readonly DocumentSummary[]) => void;
  /** Present in the browse panel: which rows are ticked, and ticking them. */
  readonly selected?: ReadonlySet<string>;
  /** `range` is a Shift-click: a row's box then ticks everything since the last one ticked. */
  readonly onSelect?: (ids: readonly string[], on: boolean, range?: boolean) => void;
  /** Groups start open (a search is looking inside them). */
  readonly openGroups?: boolean;
  /** Shows the tags a document carries (#491) as badges, but not the ones named in `hideTags`. */
  readonly showTags?: boolean;
  /** Tags the panel is already narrowed to: every row has them, so a badge would say nothing. */
  readonly hideTags?: readonly string[];
  /**
   * Group actions of the browse panel (#491, stage C). Open all hands over the
   * group's rows as they are listed; `openLimit` is how many of them it will
   * open, and the button says so when the group is bigger.
   */
  readonly onOpenGroup?: (docs: readonly DocumentSummary[]) => void;
  readonly openLimit?: number;
  /** Tags a made-from group with a tag named for its parent, in a click. */
  readonly onTagGroup?: (docs: readonly DocumentSummary[], parentName: string) => void;
}

function Row({ doc, actions }: { doc: DocumentSummary; actions: RowActions }) {
  const { t, i18n } = useTranslation('files');
  const { openIds, renamingId, selected, onSelect } = actions;
  return (
    <li className="recent__item">
      {onSelect !== undefined && (
        <input
          type="checkbox"
          className="recent__select"
          aria-label={t('row.select', { name: doc.name })}
          checked={selected?.has(doc.id) ?? false}
          onMouseDown={(e) => {
            // A Shift-click would also select the text between the rows.
            if (e.shiftKey) e.preventDefault();
          }}
          onChange={(e) => {
            // The change of a checkbox is its click, which knows the Shift key.
            const range = 'shiftKey' in e.nativeEvent && e.nativeEvent.shiftKey === true;
            onSelect([doc.id], e.target.checked, range);
          }}
        />
      )}
      {renamingId === doc.id ? (
        <InlineRename
          value={doc.name}
          label={t('row.docName')}
          className="recent__rename"
          onCommit={(name) => {
            actions.onRename(doc.id, name);
          }}
          onDone={actions.onDoneRename}
        />
      ) : (
        <button
          type="button"
          className="recent__open"
          onClick={() => {
            actions.onOpen(doc.id);
          }}
        >
          <span className="recent__name">
            <span className="recent__title-text">{doc.name}</span>
            {openIds.has(doc.id) && (
              <span className="recent__badge" data-tip={t('row.openedTip')}>
                {t('row.opened')}
              </span>
            )}
            {actions.showTags === true &&
              (doc.tags ?? [])
                .filter((t) => !(actions.hideTags ?? []).some((h) => sameTag(h, t)))
                .map((tag) => (
                  <span
                    key={tag}
                    className="recent__badge recent__badge--tag"
                    data-tip={t('row.tag')}
                  >
                    {tag}
                  </span>
                ))}
          </span>
          <span className="recent__meta">
            {t('row.meta', {
              length: formatLength(doc.length, doc.alphabet, i18n.language),
              topology: t(doc.alphabet === 'protein' ? 'row.protein' : `row.${doc.topology}`),
              count: doc.featureCount,
            })}
            {doc.fileName === null ? '' : `, ${doc.fileName}`}
          </span>
          <span className="recent__when">{formatWhen(doc.updatedAt, t, i18n.language)}</span>
        </button>
      )}
      {doc.kind === 'scratch' && actions.onKeep !== undefined && (
        <button
          type="button"
          className="button button--quiet button--small"
          data-tip={t('row.keepTip')}
          onClick={() => {
            actions.onKeep?.([doc.id]);
          }}
        >
          {t('row.keep')}
        </button>
      )}
      <button
        type="button"
        className="button button--quiet button--small"
        data-tip={t('row.renameTip')}
        onClick={() => {
          actions.onStartRename(doc.id);
        }}
      >
        {t('row.rename')}
      </button>
      <button
        type="button"
        className="button button--quiet button--small"
        data-tip={t('row.removeTip')}
        onClick={() => {
          actions.onRemove([doc]);
        }}
      >
        {t('row.remove')}
      </button>
    </li>
  );
}

/**
 * A list of stored documents, the scratch products of one parent folded into
 * one collapsed line (item 111) that opens to them, with Keep all and Remove
 * all for the group.
 */
export function StoredList({
  entries,
  actions,
}: {
  entries: readonly ListEntry<DocumentSummary>[];
  actions: RowActions;
}) {
  const { t } = useTranslation('files');
  const { selected, onSelect } = actions;
  return (
    <ul className="recent__list">
      {entries.map((e) => {
        if (e.type === 'row') return <Row key={e.row.id} doc={e.row} actions={actions} />;
        const ids = e.rows.map((r) => r.id);
        const limit = actions.openLimit ?? e.rows.length;
        const capped = e.rows.length > limit;
        return (
          <li key={`group-${e.parentChecksum}`} className="recent__group">
            <details open={actions.openGroups === true ? true : undefined}>
              <summary className="recent__group-summary">
                {onSelect !== undefined && (
                  <input
                    type="checkbox"
                    className="recent__select"
                    aria-label={t('row.selectProducts', {
                      count: e.rows.length,
                      name: e.parentName,
                    })}
                    checked={ids.every((id) => selected?.has(id) ?? false)}
                    onClick={(ev) => {
                      ev.stopPropagation();
                    }}
                    onChange={(ev) => {
                      onSelect(ids, ev.target.checked);
                    }}
                  />
                )}
                <span className="recent__title-text">
                  {t('row.products', { count: e.rows.length, name: e.parentName })}
                </span>
                <span
                  className="recent__group-actions"
                  onClick={(ev) => {
                    ev.stopPropagation();
                  }}
                >
                  {actions.onKeep !== undefined && (
                    <button
                      type="button"
                      className="button button--quiet button--small"
                      onClick={() => {
                        actions.onKeep?.(ids);
                      }}
                    >
                      {t('row.keepAll')}
                    </button>
                  )}
                  {actions.onOpenGroup !== undefined && (
                    <button
                      type="button"
                      className="button button--quiet button--small"
                      data-tip={
                        capped
                          ? t('row.openFirstTip', { limit, count: e.rows.length })
                          : t('row.openAllTip')
                      }
                      onClick={() => {
                        actions.onOpenGroup?.(e.rows);
                      }}
                    >
                      {capped
                        ? t('row.openFirst', { limit, count: e.rows.length })
                        : t('row.openAll')}
                    </button>
                  )}
                  {actions.onTagGroup !== undefined && (
                    <button
                      type="button"
                      className="button button--quiet button--small"
                      data-tip={t('row.tagProducts', { name: e.parentName })}
                      onClick={() => {
                        actions.onTagGroup?.(e.rows, e.parentName);
                      }}
                    >
                      {t('row.tagFamily')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="button button--quiet button--small"
                    onClick={() => {
                      actions.onRemove(e.rows);
                    }}
                  >
                    {t('row.removeAll')}
                  </button>
                </span>
              </summary>
              <ul className="recent__list recent__list--nested">
                {e.rows.map((r) => (
                  <Row key={r.id} doc={r} actions={actions} />
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
