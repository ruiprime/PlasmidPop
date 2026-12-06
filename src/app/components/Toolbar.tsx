import { useTranslation } from 'react-i18next';
import { type ChangeEvent, type RefObject, useCallback, useRef, useState } from 'react';
import { pickerAccept } from '../pickerAccept';

import { type SeqDocument, formatLength } from '@/core';

import { describeMapEnds } from '@/view/mapText';
import { analytics } from '../analytics';
import { compareWithFile } from '../compare';
import { SEQUENCE_FILE_ACCEPT, openFiles } from '../openFile';
import { persistence } from '../state/persistence';
import { HelpButton } from '../help/HelpButton';
import { BackupNotice } from './BackupNotice';
import { CompareChooser } from './CompareChooser';
import { EditsMenu } from './EditsMenu';
import { FileMenu } from './FileMenu';
import { StoredFilesDialog, type StoredFilesView } from './StoredFilesDialog';
import { FormatMenu } from './FormatMenu';
import { useAltKey } from './useAltKey';
import { HistoryMenu } from './HistoryMenu';
import { InlineRename } from './InlineRename';
import { LanguageSwitch } from './LanguageSwitch';
import { navigateApplicationMenu } from './applicationMenuKeys';
import { renameNote, topologyNote } from '../editsView';
import { useIdentityChange } from '../state/editDiff';
import { editorStore, effectiveEditsBaseline } from '../state/editorStore';
import { PHONE_QUERY } from '../state/layout';
import { useEditorState } from '../state/useEditorStore';
import { useMediaQuery } from './useMediaQuery';

interface Props {
  readonly doc: SeqDocument | null;
}

export function Toolbar({ doc }: Props) {
  const { t, i18n } = useTranslation('common');
  const { t: mapT } = useTranslation('map');
  const state = useEditorState();
  const { dirty, front, documents } = state;
  // A rename or a change of topology marks no base, so the toolbar, where the
  // name and the shape are written, is where the edit marks say so (#31).
  const identity = useIdentityChange();
  const comparedName =
    effectiveEditsBaseline(state) === 'compared' ? (state.compared?.name ?? null) : null;
  const nameWas = identity?.nameWas ?? null;
  const topologyWas = identity?.topologyWas ?? null;
  const renamedNote = nameWas === null ? null : renameNote(nameWas, comparedName);
  const shapeNote = topologyWas === null ? null : topologyNote(topologyWas, comparedName);
  const inputRef = useRef<HTMLInputElement>(null);
  const compareRef = useRef<HTMLInputElement>(null);
  /** The picker where it exists, the hidden input where it does not. */
  const pickFile = (
    handle: (files: File[]) => Promise<unknown>,
    fallback: RefObject<HTMLInputElement | null>,
    multiple = false,
  ): void => {
    persistence
      .openWithPicker(handle, multiple)
      .then((handled) => {
        if (!handled) fallback.current?.click();
      })
      .catch((e: unknown) => {
        editorStore.fail(e instanceof Error ? e.message : String(e));
      });
  };
  const openViaPicker = (): void => {
    pickFile(openFiles, inputRef, true);
  };
  const compareViaPicker = (): void => {
    pickFile(async ([file]) => {
      if (file !== undefined) await compareWithFile(file);
    }, compareRef);
  };
  // With another tab open there is a choice to make first (#37); with none,
  // the only thing to compare with is a file, and the picker is the question.
  const compare = (): void => {
    if (documents.length > 1) editorStore.requestComparison();
    else compareViaPicker();
  };
  // Alt+K: Compare with…, while there is a document to compare (#34).
  useAltKey(
    'compare-with',
    doc === null
      ? null
      : () => {
          analytics.shortcut('alt+k');
          compare();
        },
  );
  const [storedFiles, setStoredFiles] = useState<StoredFilesView | null>(null);
  const menusRef = useRef<HTMLDivElement>(null);
  const closeStoredFiles = useCallback(() => {
    setStoredFiles(null);
    menusRef.current?.querySelector<HTMLButtonElement>('.toolbar__command')?.focus();
  }, []);
  const [renaming, setRenaming] = useState(false);
  const phone = useMediaQuery(PHONE_QUERY);

  /** The hidden inputs' handler; `handle` is what to do with the file picked. */
  const onPick =
    (handle: (file: File) => Promise<unknown>) =>
    (e: ChangeEvent<HTMLInputElement>): void => {
      const file = e.target.files?.[0];
      if (file !== undefined) void handle(file);
      e.target.value = '';
    };
  /** The same for the Open input, which takes several files at once (#213). */
  const onPickMany = (e: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) void openFiles(files);
    e.target.value = '';
  };

  return (
    <>
      <header className="toolbar">
        <h1 className="visually-hidden">PlasmidPop</h1>
        <div
          ref={menusRef}
          className="toolbar__menus"
          role="toolbar"
          aria-label={t('applicationMenu')}
          onKeyDown={navigateApplicationMenu}
        >
          <FileMenu
            key={state.documentId ?? front}
            doc={doc}
            onOpenFile={openViaPicker}
            onCompare={compare}
            onBrowseFiles={() => {
              setStoredFiles('browse');
            }}
            onStorage={() => {
              setStoredFiles('storage');
            }}
          />
          {!phone && (
            <>
              {doc !== null || front === 'bench' ? (
                <HistoryMenu />
              ) : (
                <button type="button" className="toolbar__command" disabled>
                  {t('edit')}
                </button>
              )}
              {doc !== null ? (
                <>
                  <FormatMenu />
                  <EditsMenu />
                </>
              ) : (
                <>
                  <button type="button" className="toolbar__command" disabled>
                    {t('format')}
                  </button>
                  <button type="button" className="toolbar__command" disabled>
                    {t('edits')}
                  </button>
                </>
              )}
            </>
          )}
          <LanguageSwitch />
          <HelpButton />
        </div>
        {doc !== null && (
          <div className="toolbar__doc">
            {renaming ? (
              <InlineRename
                value={doc.name}
                label={t('documentName')}
                className="toolbar__rename"
                onCommit={(name) => {
                  editorStore.apply({ type: 'rename', name });
                }}
                onDone={() => {
                  setRenaming(false);
                }}
              />
            ) : (
              <button
                type="button"
                className={`toolbar__name${renamedNote === null ? '' : ' toolbar__name--changed'}`}
                data-tip={`${renamedNote === null ? '' : `${renamedNote}\n`}${doc.metadata.description === '' ? '' : `${doc.metadata.description}\n`}${t('renameTip', { name: doc.name })}`}
                onClick={() => {
                  setRenaming(true);
                }}
              >
                {doc.name}
                {dirty && (
                  <span className="toolbar__dirty" data-tip={t('dirty')}>
                    {' '}
                    •
                  </span>
                )}
              </button>
            )}
            <span className="toolbar__meta">
              {formatLength(doc.length, doc.alphabet, i18n.language)},{' '}
              {shapeNote === null ? (
                doc.isProtein ? (
                  t('protein')
                ) : (
                  t(doc.topology)
                )
              ) : (
                <span className="toolbar__changed" data-tip={shapeNote}>
                  {t(doc.topology)}
                </span>
              )}
              {/* Only a molecule something has cut has ends worth naming. */}
              {doc.ends !== null && (
                <span data-tip={t('ends', { ends: describeMapEnds(doc.ends, mapT) })}>
                  {' '}
                  · {describeMapEnds(doc.ends, mapT)}
                </span>
              )}
            </span>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={pickerAccept(SEQUENCE_FILE_ACCEPT)}
          multiple
          hidden
          onChange={onPickMany}
        />
        <input
          ref={compareRef}
          type="file"
          accept={pickerAccept(SEQUENCE_FILE_ACCEPT)}
          aria-label={t('compareFile')}
          hidden
          onChange={onPick(compareWithFile)}
        />
        {storedFiles !== 'storage' && <BackupNotice />}
        {doc !== null && <CompareChooser onPickFile={compareViaPicker} />}
      </header>
      {storedFiles !== null && <StoredFilesDialog view={storedFiles} onClose={closeStoredFiles} />}
    </>
  );
}
