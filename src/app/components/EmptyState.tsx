import { Trans, useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';

import {
  type DocumentSummary,
  RECENT_FILES_LIMIT,
  SCRATCH_LIFETIME_DAYS,
  expiringScratch,
  groupByParent,
} from '@/storage';

import { analytics } from '../analytics';
import { EXAMPLES } from '../examples';
import { openGuide } from '../help/openGuide';
import { openExample, openPastedText } from '../openFile';
import { editorStore } from '../state/editorStore';
import { persistence } from '../state/persistence';
import { useEditorState } from '../state/useEditorStore';
import { BrowseFilesDialog, type TagActions, type SelectionActions } from './BrowseFilesDialog';
import { StoragePanel } from './StoragePanel';
import { StoredList } from './StoredRow';
import { useMediaQuery } from './useMediaQuery';

const REPOSITORY_URL = 'https://github.com/BooneAndrewsLab/PlasmidPop';

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target.isContentEditable)
  );
}

export function EmptyState() {
  const { t, i18n } = useTranslation('files');
  const example = EXAMPLES[0];
  const exampleLabel = example && t(`examples.${example.id}`, { defaultValue: example.label });
  // A touch screen has nothing to drag a file from, so the lead names no drop.
  const touch = useMediaQuery('(pointer: coarse)');
  const [recent, setRecent] = useState<DocumentSummary[] | null>(null);
  // When the listing was read, which the notice about documents going soon is judged by.
  const [listedAt, setListedAt] = useState(() => Date.now());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const { documents, removalNotices } = useEditorState();
  const openIds = new Set(documents.map((d) => d.documentId));

  // A listing that resolves after unmount is dropped: setting state then
  // reaches React after the page (or a test's jsdom) is gone.
  const mounted = useRef(true);

  const refresh = (): void => {
    persistence
      .listStored()
      .then((list) => {
        if (!mounted.current) return;
        setListedAt(Date.now());
        setRecent(list);
      })
      .catch(() => {
        if (mounted.current) setRecent([]);
      });
  };

  useEffect(() => {
    mounted.current = true;
    // Scratch documents past their time go as the page loads, before it lists
    // them (item 110); a failure only leaves them for the next load.
    void persistence
      .pruneScratch()
      .catch(() => 0)
      .then(refresh);
    return () => {
      mounted.current = false;
    };
  }, []);

  // The listing follows the Undo toasts: documents are hidden while theirs is
  // up and listed again when Undo brings them back or the hold ends.
  const noticed = useRef(removalNotices);
  useEffect(() => {
    if (noticed.current === removalNotices) return;
    noticed.current = removalNotices;
    refresh();
  }, [removalNotices]);

  // Ctrl+V with nothing open: a record or bare bases pasted anywhere becomes a document.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      if (isTextField(e.target)) return;
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (text.trim() === '') return;
      e.preventDefault();
      openPastedText(text);
    };
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('paste', onPaste);
    };
  }, []);

  const report = (p: Promise<unknown>): void => {
    p.then(refresh).catch((e: unknown) => {
      editorStore.fail(e instanceof Error ? e.message : String(e));
    });
  };

  const kept = (recent ?? []).filter((d) => d.kind === 'file');
  const unkept = (recent ?? []).filter((d) => d.kind === 'scratch');
  const shown = kept.slice(0, RECENT_FILES_LIMIT);
  const expiring = expiringScratch(unkept, listedAt, openIds);

  const open = (id: string): void => {
    persistence.openStored(id).catch((e: unknown) => {
      editorStore.fail(e instanceof Error ? e.message : String(e));
    });
  };

  // Remove holds the documents for a few seconds with an Undo (item 111).
  const remove = (docs: readonly DocumentSummary[]): void => {
    const only = docs[0];
    const message =
      docs.length === 1 && only !== undefined
        ? t('status.removed', { name: only.name })
        : t('status.removedMany', { count: docs.length });
    report(
      persistence.removeStoredWithUndo(
        docs.map((d) => d.id),
        message,
      ),
    );
  };

  // The tag changes hold an Undo beside Remove's (#491).
  const tagActions: TagActions = {
    onAddTag: (docs, tag) => {
      const only = docs[0];
      // Counts the documents the tag really went on, not those selected.
      const message = (changed: number): string =>
        docs.length === 1 && only !== undefined
          ? t('status.tagged', { name: only.name, tag })
          : t('status.taggedMany', { count: changed, tag });
      report(
        persistence.tagStored(
          docs.map((d) => d.id),
          tag,
          message,
        ),
      );
    },
    onRemoveTag: (docs, tag) => {
      const only = docs[0];
      // Counts the documents that carried the tag, not those selected.
      const message = (changed: number): string =>
        docs.length === 1 && only !== undefined
          ? t('status.untagged', { name: only.name, tag })
          : t('status.untaggedMany', { count: changed, tag });
      report(
        persistence.untagStored(
          docs.map((d) => d.id),
          tag,
          message,
        ),
      );
    },
    onRenameTag: (from, to) => {
      report(persistence.renameTag(from, to));
    },
    onDeleteTag: (name, count) => {
      report(persistence.deleteTag(name, t('status.deleted', { count, name })));
    },
  };

  // Download as ZIP and Open in tabs act on a selection (#491, stage B).
  const selectionActions: SelectionActions = {
    onDownloadZip: (docs) => {
      persistence
        .downloadStoredZip(docs)
        .then((fileName) => {
          if (fileName !== null) editorStore.noteDownload(fileName);
        })
        .catch((e: unknown) => {
          editorStore.fail(
            t('status.zipFailed', { detail: e instanceof Error ? e.message : String(e) }),
          );
        });
    },
    onOpenMany: (docs) => {
      persistence
        .openStoredMany(docs.map((d) => d.id))
        .then(refresh)
        .catch((e: unknown) => {
          editorStore.fail(e instanceof Error ? e.message : String(e));
        });
    },
  };

  const actions = {
    openIds,
    renamingId,
    onOpen: open,
    onStartRename: setRenamingId,
    onRename: (id: string, name: string): void => {
      report(persistence.renameStored(id, name));
    },
    onDoneRename: (): void => {
      setRenamingId(null);
    },
    onKeep: (ids: readonly string[]): void => {
      report(persistence.keepStored(ids));
    },
    onRemove: remove,
  };
  // Everything under Recent files is kept, so there is nothing to Keep.
  const { onKeep: _onKeep, ...recentActions } = actions;

  const ways = (
    <>
      <div className="empty__ways">
        {example !== undefined && (
          <button
            type="button"
            className="button button--primary empty__way"
            aria-label={t('home.openExample', { name: exampleLabel })}
            data-tip={exampleLabel}
            onClick={() => {
              openExample(example);
            }}
          >
            {t('home.example')}
          </button>
        )}
        <button
          type="button"
          className="button empty__way"
          onClick={() => {
            editorStore.requestNewDocument();
          }}
        >
          {t('home.newSequence')}
        </button>
        <button
          type="button"
          className="button empty__way"
          onClick={() => {
            editorStore.requestNcbi();
          }}
        >
          {t('home.ncbi')}
        </button>
        <button
          type="button"
          className="button empty__way"
          onClick={() => {
            editorStore.requestMsa();
          }}
        >
          {t('home.align')}
        </button>
      </div>
      <p className="empty__hint empty__paste">{t('home.paste')}</p>
    </>
  );

  const privacy = (
    <>
      <details className="empty__privacy">
        <summary>{t('home.privacy')}</summary>
        <p className="empty__hint">{t('home.privacyDetails')}</p>
      </details>
      <p className="empty__hint empty__licence">
        <Trans
          ns="files"
          i18nKey="home.licence"
          components={{
            license: (
              <a
                className="link"
                href={`${REPOSITORY_URL}/blob/main/LICENSE`}
                target="_blank"
                rel="noreferrer noopener"
              />
            ),
            sourceLink: (
              <a className="link" href={REPOSITORY_URL} target="_blank" rel="noreferrer noopener" />
            ),
          }}
        />
      </p>
    </>
  );

  return (
    <div className="empty">
      <div className="empty__card">
        <p className="empty__lead">{touch ? t('home.touch') : t('home.drop')}</p>
        {ways}
        <div className="empty__start">
          <p className="empty__start-text">{t('home.start')}</p>
          <div className="empty__start-buttons">
            {/* The standalone tutorials (#312): a page of the site, not of the app. */}
            <a
              className="button empty__start-button"
              href={`${import.meta.env.BASE_URL}tutorials/`}
              target="_blank"
              rel="noopener"
              onClick={() => {
                analytics.trackOnce('help', 'tutorials');
              }}
            >
              {t('home.tutorials')}
            </a>
            <button
              type="button"
              className="button empty__start-button"
              onClick={() => {
                openGuide('01-getting-started');
              }}
            >
              {t('home.guide')}
            </button>
          </div>
        </div>
        {privacy}
      </div>
      {expiring !== null && (
        <p className="recent__notice" role="status">
          {t('home.expiring', {
            count: expiring.ids.length,
            date: new Date(expiring.firstAt).toLocaleDateString(i18n.language),
          })}{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              report(persistence.keepStored(expiring.ids));
            }}
          >
            {t('home.keep', { count: expiring.ids.length })}
          </button>
        </p>
      )}
      {shown.length > 0 && (
        <section className="recent" aria-label={t('home.recent')}>
          <h2 className="recent__title">{t('home.recent')}</h2>
          <StoredList
            entries={shown.map((row) => ({ type: 'row' as const, row }))}
            actions={recentActions}
          />
        </section>
      )}
      {unkept.length > 0 && (
        <details className="recent recent--unkept" aria-label={t('home.unkeptLabel')}>
          <summary className="recent__title">{t('home.unkept', { count: unkept.length })}</summary>
          <p className="recent__note">
            {t('home.unkeptHint', { days: SCRATCH_LIFETIME_DAYS })}{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                report(persistence.keepStored(unkept.map((d) => d.id)));
              }}
            >
              {t('home.keepAll')}
            </button>
          </p>
          <StoredList entries={groupByParent(unkept)} actions={actions} />
        </details>
      )}
      {(recent?.length ?? 0) > 0 && (
        <p className="recent__browse">
          <button
            type="button"
            className="button"
            onClick={() => {
              setBrowsing(true);
            }}
          >
            {t('home.browse')}
          </button>
        </p>
      )}
      {browsing && (
        <BrowseFilesDialog
          documents={recent ?? []}
          actions={actions}
          tagActions={tagActions}
          selectionActions={selectionActions}
          onClose={() => {
            setBrowsing(false);
          }}
        />
      )}
      <StoragePanel documents={recent ?? []} onChanged={refresh} />
    </div>
  );
}
