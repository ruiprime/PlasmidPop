import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type DocumentSummary, SCRATCH_LIFETIME_DAYS, expiringScratch } from '@/storage';

import { editorStore } from '../state/editorStore';
import { persistence } from '../state/persistence';
import { useEditorState } from '../state/useEditorStore';
import { BrowseFilesDialog, type TagActions, type SelectionActions } from './BrowseFilesDialog';
import { StoragePanel } from './StoragePanel';

export type StoredFilesView = 'browse' | 'storage';

export function StoredFilesDialog({
  view,
  onClose,
}: {
  readonly view: StoredFilesView;
  readonly onClose: () => void;
}) {
  const { t, i18n } = useTranslation('files');
  const [stored, setStored] = useState<DocumentSummary[]>([]);
  const [listedAt, setListedAt] = useState(() => Date.now());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const { documents, removalNotices } = useEditorState();
  const openIds = new Set(documents.map((d) => d.documentId));
  const mounted = useRef(false);
  const generation = useRef(0);

  const refresh = useCallback((): void => {
    if (!mounted.current) return;
    const order = ++generation.current;
    persistence
      .listStored()
      .then((list) => {
        if (mounted.current && generation.current === order) {
          setStored(list);
          setListedAt(Date.now());
        }
      })
      .catch((e: unknown) => {
        if (mounted.current && generation.current === order)
          editorStore.fail(e instanceof Error ? e.message : String(e));
      });
  }, []);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void persistence
      .pruneScratch()
      .catch(() => 0)
      .then(() => {
        if (active) refresh();
      });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, [refresh]);

  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (view === 'storage') closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent): void => {
      const dialog =
        event.target instanceof HTMLElement
          ? event.target.closest<HTMLElement>('.stored-files-dialog')
          : null;
      if (!dialog) return;
      // Library shortcuts belong to this dialog while the editor is visible behind it.
      if (event.altKey || event.ctrlKey || event.metaKey) event.stopPropagation();
      if (view === 'storage' && event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:enabled, input:enabled, select:enabled, summary, a[href]',
        ),
      ).filter((control) => control.getClientRects().length > 0);
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose, view]);

  // The listing follows the Undo toasts: documents are hidden while theirs is
  // up and listed again when Undo brings them back or the hold ends.
  const noticed = useRef(removalNotices);
  useEffect(() => {
    if (noticed.current === removalNotices) return;
    noticed.current = removalNotices;
    refresh();
  }, [removalNotices, refresh]);

  const report = (p: Promise<unknown>): void => {
    p.then(refresh).catch((e: unknown) => {
      editorStore.fail(e instanceof Error ? e.message : String(e));
    });
  };

  const unkept = stored.filter((d) => d.kind === 'scratch');
  const expiring = expiringScratch(unkept, listedAt, openIds);
  const showOpened = (ids: readonly string[]): void => {
    if (!mounted.current) return;
    const active = editorStore.getState().documentId;
    if (active !== null && ids.includes(active)) onClose();
    else refresh();
  };

  const open = (id: string): void => {
    persistence
      .openStored(id)
      .then(() => {
        showOpened([id]);
      })
      .catch((e: unknown) => {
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
      const ids = docs.map((d) => d.id);
      persistence
        .openStoredMany(ids)
        .then(() => {
          showOpened(ids);
        })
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
  if (view === 'storage') {
    return (
      <div className="dialog-backdrop">
        <div
          className="dialog stored-files-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={t('storage.heading')}
        >
          <StoragePanel documents={stored} onChanged={refresh} />
          <div className="dialog__actions">
            <button
              ref={closeRef}
              type="button"
              className="button button--primary"
              onClick={onClose}
            >
              {t('browse.close')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <BrowseFilesDialog
      documents={stored}
      actions={actions}
      tagActions={tagActions}
      selectionActions={selectionActions}
      onClose={onClose}
    >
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
        </details>
      )}
    </BrowseFilesDialog>
  );
}
