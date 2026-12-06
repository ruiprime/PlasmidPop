import { useTranslation } from 'react-i18next';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import {
  type BrowseFilters,
  type DocumentSummary,
  type TagFilter,
  type MoleculeFilter,
  type SortKey,
  type TopologyFilter,
  type UpdatedFilter,
  ALL_FILES,
  NO_FILTERS,
  STALE_DAYS,
  activeFilterCount,
  applyFilters,
  capOpen,
  displayOrder,
  effectiveFamily,
  familiesOf,
  effectiveTagFilter,
  filterByTags,
  groupByParent,
  idsBetween,
  invertWithin,
  hasTag,
  resolveTagName,
  searchRows,
  sameTag,
  sortRows,
  staleIds,
  tagCounts,
  toggleTagInFilter,
  toggleUntaggedInFilter,
  unkeptIds,
} from '@/storage';

import { InlineRename } from './InlineRename';
import { type RowActions, StoredList } from './StoredRow';

/** What the browse panel does with tags (#491); the page decides how they are stored. */
export interface TagActions {
  /** Adds a tag (a name as typed or chosen) to documents. */
  readonly onAddTag: (docs: readonly DocumentSummary[], tag: string) => void;
  /** Takes a tag off documents. */
  readonly onRemoveTag: (docs: readonly DocumentSummary[], tag: string) => void;
  readonly onRenameTag: (from: string, to: string) => void;
  readonly onDeleteTag: (name: string, count: number) => void;
}

/** What the panel does with a selection beyond Keep, Remove and Move (#491, stage B). */
export interface SelectionActions {
  /** Writes the documents as one ZIP of GenBank files and downloads it. */
  readonly onDownloadZip: (docs: readonly DocumentSummary[]) => void;
  /** Opens the documents in tabs, the first in front; the panel has already capped how many. */
  readonly onOpenMany: (docs: readonly DocumentSummary[]) => void;
}

/** Most documents "Open selected in tabs" opens at once: a hundred tabs is the problem this panel is for. */
export const MAX_OPEN_AT_ONCE = 10;

interface Props {
  readonly children?: ReactNode;
  /** Everything stored, kept and unkept. */
  readonly documents: readonly DocumentSummary[];
  readonly actions: Omit<
    RowActions,
    'selected' | 'onSelect' | 'openGroups' | 'showTags' | 'hideTags'
  >;
  readonly tagActions: TagActions;
  readonly selectionActions: SelectionActions;
  readonly onClose: () => void;
}

/** The Add tag… menu's values: a tag is `tag:` and its name, so no name can be mistaken for New tag…. */
const TAG_NEW = 'new';
const TAG_PREFIX = 'tag:';

const SORTS: readonly { readonly key: SortKey; readonly label: string }[] = [
  { key: 'updated', label: 'browse.sortOption.updated' },
  { key: 'name', label: 'browse.sortOption.name' },
  { key: 'size', label: 'browse.sortOption.size' },
];

/** The filter menus' choices, in the order shown; the first of each is "no filter". */
const MOLECULES: readonly { readonly value: MoleculeFilter; readonly label: string }[] = [
  { value: 'any', label: 'browse.moleculeOption.any' },
  { value: 'dna', label: 'browse.moleculeOption.dna' },
  { value: 'protein', label: 'browse.moleculeOption.protein' },
];
const TOPOLOGIES: readonly { readonly value: TopologyFilter; readonly label: string }[] = [
  { value: 'any', label: 'browse.topologyOption.any' },
  { value: 'circular', label: 'browse.topologyOption.circular' },
  { value: 'linear', label: 'browse.topologyOption.linear' },
];
const UPDATES: readonly { readonly value: UpdatedFilter; readonly label: string }[] = [
  { value: 'any', label: 'browse.ageOption.any' },
  { value: 'day', label: 'browse.ageOption.day' },
  { value: 'week', label: 'browse.ageOption.week' },
  { value: 'month', label: 'browse.ageOption.month' },
  { value: 'older', label: 'browse.ageOption.older' },
];
const FAMILY_ANY = '';

/**
 * Every stored document, kept and unkept (item 111): search by name or file
 * name, sort by update, name or size, tick several and Remove or Keep them
 * at once. The scratch products of one parent are one collapsed line.
 */
export function BrowseFilesDialog({
  children,
  documents,
  actions,
  tagActions,
  selectionActions,
  onClose,
}: Props) {
  const { t } = useTranslation('files');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('updated');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [tagFilter, setTagFilter] = useState<TagFilter>(ALL_FILES);
  const [filters, setFilters] = useState<BrowseFilters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [renamingTag, setRenamingTag] = useState(false);
  const [namingTag, setNamingTag] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  // The row last ticked by itself: where a Shift-click range starts.
  const anchor = useRef<string | null>(null);
  // The age selection counts from when the panel was opened.
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    searchRef.current?.focus();
    // A name being edited has its own Escape; only one outside a text field closes.
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) onClose();
    };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);

  const { tags, untagged } = tagCounts(documents);
  // A tag that is gone (deleted, or taken off its last document) is not one to look for.
  const filter: TagFilter = effectiveTagFilter(tagFilter, tags);
  // A family whose documents have gone is not one to look at.
  const families = familiesOf(documents);
  const active: BrowseFilters = { ...filters, family: effectiveFamily(filters.family, families) };
  const filterCount = activeFilterCount(active);
  const narrowed = query.trim() !== '' || filter.kind !== 'all' || filterCount > 0;
  const shown = sortRows(
    searchRows(applyFilters(filterByTags(documents, filter), active, openedAt), query),
    sort,
  );
  const grouped = groupByParent(shown);
  // The order the list shows, which a Shift-click range and the actions follow.
  const order = displayOrder(grouped);
  const byId = new Map(shown.map((d) => [d.id, d]));
  // Only what is shown counts: a tick on a row the search hides waits for the
  // row to come back, and no action reaches it.
  const chosen = order.flatMap((id) => {
    const d = byId.get(id);
    return d !== undefined && selected.has(id) ? [d] : [];
  });
  const allShown = shown.length > 0 && chosen.length === shown.length;
  const chosenScratch = chosen.filter((d) => d.kind === 'scratch');
  const unkept = unkeptIds(shown);
  const stale = staleIds(shown, openedAt);
  const { open: toOpen, left } = capOpen(chosen, MAX_OPEN_AT_ONCE);

  const select = (ids: readonly string[], on: boolean, range = false): void => {
    const only = ids.length === 1 ? ids[0] : undefined;
    const targets =
      range && only !== undefined && anchor.current !== null
        ? idsBetween(order, anchor.current, only)
        : ids;
    const next = new Set(selected);
    for (const id of targets) {
      if (on) next.add(id);
      else next.delete(id);
    }
    // A group's box does not move the anchor; a row's does.
    if (only !== undefined) anchor.current = only;
    setSelected(next);
  };

  const addAll = (ids: readonly string[]): void => {
    setSelected(new Set([...selected, ...ids]));
  };

  // What is ticked belongs to the view it was ticked in.
  const look = (next: TagFilter): void => {
    setTagFilter(next);
    setRenamingTag(false);
    setSelected(new Set());
    anchor.current = null;
  };

  const tagNames = tags.map((t) => t.name);
  // What the ticked documents carry, for Remove tag…, each with how many of them.
  const chosenTags = tagCounts(chosen).tags;

  const setFilter = (change: Partial<BrowseFilters>): void => {
    setFilters({ ...active, ...change });
  };
  // Everything that narrows the list goes: search, the filters and the tags chosen.
  const clearFilters = (): void => {
    setQuery('');
    setFilters(NO_FILTERS);
    if (filter.kind !== 'all') look(ALL_FILES);
  };

  // A made-from group's own actions (#491, stage C): they act on the group's
  // rows as shown, never on a member the search or a filter has hidden.
  const groupActions = {
    openLimit: MAX_OPEN_AT_ONCE,
    onOpenGroup: (docs: readonly DocumentSummary[]): void => {
      selectionActions.onOpenMany(capOpen(docs, MAX_OPEN_AT_ONCE).open);
    },
    onTagGroup: (docs: readonly DocumentSummary[], parentName: string): void => {
      const to = resolveTagName(tagNames, parentName);
      if (to === null) return;
      tagActions.onAddTag(docs, to);
    },
  };

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog dialog--wide browse stored-files-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="browse-title"
      >
        <h2 id="browse-title" className="dialog__title">
          {t('browse.allFiles')}
        </h2>
        {children}
        <div className="browse__controls">
          <input
            ref={searchRef}
            className="panel__search"
            type="search"
            aria-label={t('browse.search')}
            placeholder={t('browse.search')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query !== '') setQuery('');
              else if (e.key === 'Escape') onClose();
            }}
          />
          <label className="browse__sort">
            <span>{t('browse.sort')}</span>
            <select
              className="panel__select"
              value={sort}
              onChange={(e) => {
                setSort(SORTS.find((s) => s.key === e.target.value)?.key ?? 'updated');
              }}
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {t(s.label)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button button--small browse__filter-toggle"
            aria-expanded={filtersOpen}
            aria-controls="browse-filters"
            data-tip={t('browse.filterTip')}
            onClick={() => {
              setFiltersOpen(!filtersOpen);
            }}
          >
            {filterCount > 0 ? t('browse.filterCount', { count: filterCount }) : t('browse.filter')}
          </button>
          {narrowed && (
            <button
              type="button"
              className="button button--quiet button--small browse__clear"
              data-tip={t('browse.clearTip')}
              onClick={clearFilters}
            >
              {t('browse.clear')}
            </button>
          )}
        </div>
        {filtersOpen && (
          <div
            id="browse-filters"
            className="browse__filters"
            role="group"
            aria-label={t('browse.filter')}
          >
            <label className="browse__filter">
              <span>{t('browse.molecule')}</span>
              <select
                className="panel__select"
                value={active.molecule}
                onChange={(e) => {
                  setFilter({
                    molecule: MOLECULES.find((m) => m.value === e.target.value)?.value ?? 'any',
                  });
                }}
              >
                {MOLECULES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {t(m.label)}
                  </option>
                ))}
              </select>
            </label>
            <label className="browse__filter">
              <span>{t('browse.topology')}</span>
              <select
                className="panel__select"
                value={active.topology}
                onChange={(e) => {
                  setFilter({
                    topology: TOPOLOGIES.find((t) => t.value === e.target.value)?.value ?? 'any',
                  });
                }}
              >
                {TOPOLOGIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </label>
            <label className="browse__filter" data-tip={t('browse.updatedTip')}>
              <span>{t('browse.updated')}</span>
              <select
                className="panel__select"
                value={active.updated}
                onChange={(e) => {
                  setFilter({
                    updated: UPDATES.find((u) => u.value === e.target.value)?.value ?? 'any',
                  });
                }}
              >
                {UPDATES.map((u) => (
                  <option key={u.value} value={u.value}>
                    {t(u.label)}
                  </option>
                ))}
              </select>
            </label>
            {families.length > 0 && (
              <label className="browse__filter" data-tip={t('browse.familyTip')}>
                <span>{t('browse.family')}</span>
                <select
                  className="panel__select"
                  value={active.family ?? FAMILY_ANY}
                  onChange={(e) => {
                    setFilter({ family: e.target.value === FAMILY_ANY ? null : e.target.value });
                  }}
                >
                  <option value={FAMILY_ANY}>{t('browse.anyParent')}</option>
                  {families.map((f) => (
                    <option key={f.parentChecksum} value={f.parentChecksum}>
                      {f.parentName} ({f.count})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
        {(tags.length > 0 || filter.kind !== 'all') && (
          <div className="browse__tags" role="group" aria-label={t('browse.tags')}>
            <button
              type="button"
              className="button button--small button--toggle features__chip"
              aria-pressed={filter.kind === 'all'}
              onClick={() => {
                look(ALL_FILES);
              }}
            >
              <span className="features__chip-type">{t('browse.all')}</span>
              <span className="features__chip-count">{documents.length.toLocaleString()}</span>
            </button>
            <button
              type="button"
              className="button button--small button--toggle features__chip"
              aria-pressed={filter.kind === 'untagged'}
              onClick={() => {
                look(toggleUntaggedInFilter(filter));
              }}
            >
              <span className="features__chip-type">{t('browse.untagged')}</span>
              <span className="features__chip-count">{untagged.toLocaleString()}</span>
            </button>
            {tags.map((tag) => (
              <button
                key={tag.name}
                type="button"
                className="button button--small button--toggle features__chip"
                aria-pressed={filter.kind === 'tags' && hasTag(filter.names, tag.name)}
                data-tip={t('browse.tagTip')}
                onClick={() => {
                  look(toggleTagInFilter(filter, tag.name));
                }}
              >
                <span className="features__chip-type">{tag.name}</span>
                <span className="features__chip-count">{tag.count.toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}
        {filter.kind === 'tags' && filter.names.length === 1 && filter.names[0] !== undefined && (
          <div className="browse__tag-tools">
            {renamingTag ? (
              <InlineRename
                value={filter.names[0]}
                label={t('browse.tagName')}
                className="recent__rename browse__tag-name"
                onCommit={(to) => {
                  const from = filter.names[0] ?? '';
                  tagActions.onRenameTag(from, to);
                  // The tag stays chosen under its new name, or the one it joined.
                  const others = tagNames.filter((n) => !sameTag(n, from));
                  const name = resolveTagName(others, to);
                  if (name !== null) setTagFilter({ kind: 'tags', names: [name] });
                }}
                onDone={() => {
                  setRenamingTag(false);
                }}
              />
            ) : (
              <>
                <span className="browse__tag-title">
                  {t('browse.tagTitle', { tag: filter.names[0] })}
                </span>
                <button
                  type="button"
                  className="button button--quiet button--small"
                  data-tip={t('browse.renameTip')}
                  onClick={() => {
                    setRenamingTag(true);
                  }}
                >
                  {t('browse.renameTag')}
                </button>
                <button
                  type="button"
                  className="button button--quiet button--small"
                  data-tip={t('browse.deleteTip')}
                  onClick={() => {
                    const name = filter.names[0] ?? '';
                    tagActions.onDeleteTag(
                      name,
                      tags.find((t) => sameTag(t.name, name))?.count ?? 0,
                    );
                    look(ALL_FILES);
                  }}
                >
                  {t('browse.deleteTag')}
                </button>
              </>
            )}
          </div>
        )}
        <p className="recent__note" role="status">
          {!narrowed
            ? t('browse.count', { count: documents.length })
            : t('browse.shown', {
                documents: t('browse.count', { count: shown.length }),
                total: documents.length,
              })}
          {chosen.length > 0 && t('browse.selected', { count: chosen.length, total: shown.length })}
        </p>
        <div className="browse__select" role="group" aria-label={t('browse.select')}>
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={() => {
              if (allShown) setSelected(new Set());
              else addAll(order);
            }}
            disabled={shown.length === 0}
          >
            {allShown ? t('browse.clearSelect') : t('browse.selectShown')}
          </button>
          <button
            type="button"
            className="button button--quiet button--small"
            data-tip={t('browse.invertTip')}
            disabled={shown.length === 0}
            onClick={() => {
              setSelected(invertWithin(order, selected));
            }}
          >
            {t('browse.invert')}
          </button>
          <button
            type="button"
            className="button button--quiet button--small"
            data-tip={t('browse.scratchTip')}
            disabled={unkept.length === 0}
            onClick={() => {
              addAll(unkept);
            }}
          >
            {t('browse.scratch')}
          </button>
          <button
            type="button"
            className="button button--quiet button--small"
            data-tip={t('browse.staleTip', { days: STALE_DAYS })}
            disabled={stale.length === 0}
            onClick={() => {
              addAll(stale);
            }}
          >
            {t('browse.stale', { days: STALE_DAYS })}
          </button>
        </div>
        <div className="browse__list">
          {shown.length === 0 ? (
            <p className="recent__note">
              {documents.length === 0 ? t('browse.empty') : t('browse.noMatch')}
            </p>
          ) : (
            <StoredList
              entries={grouped}
              actions={{
                ...actions,
                selected,
                onSelect: select,
                openGroups: query.trim() !== '',
                showTags: true,
                hideTags: filter.kind === 'tags' ? filter.names : [],
                ...groupActions,
              }}
            />
          )}
        </div>
        {left > 0 && (
          <p className="recent__note browse__cap">
            {t('browse.cap', { limit: MAX_OPEN_AT_ONCE, count: chosen.length })}
          </p>
        )}
        <div className="dialog__actions browse__actions">
          <button
            type="button"
            className="button"
            disabled={chosenScratch.length === 0}
            data-tip={t('browse.keepTip')}
            onClick={() => {
              actions.onKeep?.(chosenScratch.map((d) => d.id));
              select(
                chosenScratch.map((d) => d.id),
                false,
              );
            }}
          >
            {t('browse.keep')}
          </button>
          {namingTag ? (
            <InlineRename
              value=""
              label={t('browse.newTagName')}
              placeholder={t('browse.tagName')}
              className="recent__rename browse__new-tag"
              onCommit={(name) => {
                const to = resolveTagName(tagNames, name);
                if (to !== null) tagActions.onAddTag(chosen, to);
              }}
              onDone={() => {
                setNamingTag(false);
              }}
            />
          ) : (
            <select
              className="panel__select browse__tag-menu"
              aria-label={t('browse.addTag')}
              disabled={chosen.length === 0}
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (v === TAG_NEW) setNamingTag(true);
                else if (v.startsWith(TAG_PREFIX)) {
                  tagActions.onAddTag(chosen, v.slice(TAG_PREFIX.length));
                }
              }}
            >
              <option value="" disabled>
                {t('browse.addTag')}
              </option>
              {tagNames.map((name) => (
                <option key={name} value={`${TAG_PREFIX}${name}`}>
                  {name}
                </option>
              ))}
              <option value={TAG_NEW}>{t('browse.newTag')}</option>
            </select>
          )}
          <select
            className="panel__select browse__tag-menu"
            aria-label={t('browse.removeTag')}
            disabled={chosenTags.length === 0}
            value=""
            onChange={(e) => {
              const v = e.target.value;
              if (v.startsWith(TAG_PREFIX))
                tagActions.onRemoveTag(chosen, v.slice(TAG_PREFIX.length));
            }}
          >
            <option value="" disabled>
              {t('browse.removeTag')}
            </option>
            {chosenTags.map((t) => (
              <option key={t.name} value={`${TAG_PREFIX}${t.name}`}>
                {t.name} ({t.count.toLocaleString()})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="button"
            disabled={chosen.length === 0}
            data-tip={t('browse.zipTip')}
            onClick={() => {
              selectionActions.onDownloadZip(chosen);
            }}
          >
            {t('browse.zip')}
          </button>
          <button
            type="button"
            className="button"
            disabled={chosen.length === 0}
            data-tip={
              left > 0
                ? t('browse.openFirstTip', { limit: MAX_OPEN_AT_ONCE, count: chosen.length })
                : t('browse.openTip')
            }
            onClick={() => {
              selectionActions.onOpenMany(toOpen);
            }}
          >
            {left > 0 ? t('browse.openFirst', { limit: MAX_OPEN_AT_ONCE }) : t('browse.open')}
          </button>
          <button
            type="button"
            className="button"
            disabled={chosen.length === 0}
            onClick={() => {
              actions.onRemove(chosen);
              setSelected(new Set());
            }}
          >
            {t('browse.remove')}
          </button>
          <button type="button" className="button button--primary" onClick={onClose}>
            {t('browse.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
