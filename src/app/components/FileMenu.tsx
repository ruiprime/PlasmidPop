import { useTranslation } from 'react-i18next';
import { analytics } from '../analytics';
import { type ReactNode, useCallback, useMemo, useState } from 'react';

import { type SeqDocument, extractRange, hasTool, isEmptyRange } from '@/core';

import { backUpAll, pickBackupAndRestore } from '../backup';
import { EXAMPLES } from '../examples';
import { openExample } from '../openFile';
import { cdsProteinFasta, cdsProteinFileName, exportableCds } from '../proteinExport';
import { copyShareLink } from '../share';
import { downloadText, fileNameFor, readSetAside, serialize } from '../saveFile';
import { editDiffOf } from '../state/editDiff';
import { persistence } from '../state/persistence';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { useBindingLabel } from './useAltKey';
import { ExportFigureDialog } from './ExportFigureDialog';
import { useMenu } from './useMenu';
import { ToolbarContent } from './ToolbarIcon';

interface Props {
  readonly doc: SeqDocument;
  /** Opens the file picker (kept in the toolbar, which owns the fallback input). */
  readonly onOpenFile: () => void;
  /** Compare with…: asks which tab or file, or picks a file the same way. */
  readonly onCompare: () => void;
}

interface ItemProps {
  readonly children: ReactNode;
  readonly shortcut?: string;
  readonly tip?: string;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}

function Item({ children, shortcut, tip, disabled, onClick }: ItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className="menu__item"
      data-tip={tip}
      disabled={disabled}
      onClick={onClick}
    >
      <span>{children}</span>
      {shortcut !== undefined && <span className="menu__shortcut">{shortcut}</span>}
    </button>
  );
}

/** Every file-level action for the open document, behind one "File" button. */
export function FileMenu({ doc, onOpenFile, onCompare }: Props) {
  const { t } = useTranslation('files');
  const formatName = doc.isProtein ? 'GenPept' : 'GenBank';
  const shareKey = useBindingLabel('share-link');
  const compareKey = useBindingLabel('compare-with');
  const {
    selection,
    derived,
    scratch,
    documentId,
    showComplement,
    showTranslations,
    translationScope,
    selectedFeatureId,
    hiddenFeatureTypes,
    expandedFeatureGroups,
    transcriptPicks,
    seqBasesPerRow,
    numberComplement,
    residueNumbering,
    colorBases,
    traceSize,
    baseColors,
    history,
    gcWindow,
    showGc,
  } = useEditorState();
  /**
   * The parts of the sequence view's format the export follows. The text
   * size is not one of them: the file keeps the export's own metric so it
   * comes out the same whatever the screen is set to.
   */
  const format = {
    // As the view draws it: a protein has no complement or translations (#66).
    showComplement: showComplement && hasTool(doc, 'complement'),
    showTranslations: showTranslations && hasTool(doc, 'translations'),
    translationScope,
    selectedFeatureId,
    hiddenTypes: hiddenFeatureTypes,
    expandedGroups: expandedFeatureGroups,
    transcriptPicks,
    numberComplement,
    residueNumbering,
    colorBases: colorBases && !doc.isProtein,
    baseColors,
    trace: traceSize,
  };
  const { open, toggle, close, ref } = useMenu();
  /** The Export figure dialog (#240) is open. */
  const [exporting, setExporting] = useState(false);
  const closeExport = useCallback(() => {
    setExporting(false);
  }, []);
  const hasSelection = selection !== null && !isEmptyRange(selection);
  // Translating every CDS is only worth doing while the menu is showing.
  const cdsFeatures = useMemo(() => (open ? exportableCds(doc) : []), [open, doc]);
  const example = EXAMPLES[0];

  const report = (p: Promise<unknown>): void => {
    p.catch((e: unknown) => {
      editorStore.fail(e instanceof Error ? e.message : String(e));
    });
  };
  const stem = fileNameFor(doc, 'genbank').replace(/\.g[bp]$/, '');
  /** Runs an export, showing why it could not be written rather than throwing. */
  const attempt = (fn: () => void): void => {
    try {
      fn();
    } catch (e: unknown) {
      editorStore.fail(e instanceof Error ? e.message : String(e));
    }
  };
  const run = (fn: () => void): (() => void) => {
    return () => {
      close();
      fn();
    };
  };

  return (
    <div className="menu" ref={ref}>
      <button
        type="button"
        className="button"
        aria-label={t('menu.file')}
        data-tip={t('menu.tip')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <ToolbarContent icon="file">{t('menu.file')}</ToolbarContent>{' '}
        <span className="button__caret">▾</span>
      </button>
      {open && (
        <div className="menu__list menu__list--start" role="menu" aria-label={t('menu.file')}>
          <Item
            tip={t('menu.newTip')}
            onClick={run(() => {
              editorStore.requestNewDocument();
            })}
          >
            {t('menu.new')}
          </Item>
          <Item onClick={run(onOpenFile)}>{t('menu.open')}</Item>
          <Item
            tip={t('menu.ncbiTip')}
            onClick={run(() => {
              editorStore.requestNcbi();
            })}
          >
            {t('menu.ncbi')}
          </Item>
          <Item
            tip={t('menu.verifyTip')}
            onClick={run(() => {
              editorStore.requestVerifyClones();
            })}
          >
            {t('menu.verify')}
          </Item>
          <Item
            tip={t('menu.alignTip')}
            onClick={run(() => {
              editorStore.requestMsa();
            })}
          >
            {t('menu.align')}
          </Item>
          {example !== undefined && (
            <Item
              onClick={run(() => {
                openExample(example);
              })}
            >
              {t('menu.example')}
            </Item>
          )}
          <div className="menu__separator" role="separator" />
          {scratch && (
            <Item
              tip={t('menu.keepTip')}
              onClick={run(() => {
                if (documentId !== null) report(persistence.keepStored([documentId]));
              })}
            >
              {t('menu.keep')}
            </Item>
          )}
          <Item
            shortcut="Ctrl+S"
            tip={
              derived
                ? t('menu.downloadCopyTip', { format: formatName })
                : t('menu.downloadTip', { format: formatName })
            }
            onClick={run(() => {
              report(persistence.download());
            })}
          >
            {t('menu.download', { format: formatName })}
          </Item>
          <Item
            tip={t('menu.snapTip', { ext: doc.isProtein ? 'prot' : 'dna' })}
            onClick={run(() => {
              report(persistence.downloadSnapGene());
            })}
          >
            {t('menu.snap')}
          </Item>
          <Item
            shortcut={shareKey}
            tip={t('menu.shareTip')}
            onClick={run(() => {
              report(copyShareLink(doc));
            })}
          >
            {t('menu.share')}
          </Item>
          <Item
            disabled={!hasSelection}
            tip={t('menu.selectionLinkTip')}
            onClick={run(() => {
              if (selection === null) return;
              report(copyShareLink(doc, selection));
            })}
          >
            {t('menu.selectionLink')}
          </Item>
          <Item shortcut={compareKey} tip={t('menu.compareTip')} onClick={run(onCompare)}>
            {t('menu.compare')}
          </Item>
          <div className="menu__separator" role="separator" />
          <Item
            tip={t('menu.backupTip')}
            onClick={run(() => {
              report(backUpAll());
            })}
          >
            {t('menu.backup')}
          </Item>
          <Item
            tip={t('menu.restoreTip')}
            onClick={run(() => {
              report(pickBackupAndRestore());
            })}
          >
            {t('menu.restore')}
          </Item>
          <div className="menu__separator" role="separator" />
          <Item
            tip={t('menu.figureTip')}
            onClick={run(() => {
              setExporting(true);
            })}
          >
            {t('menu.figure')}
          </Item>
          <Item
            onClick={run(() => {
              analytics.track('file', 'export', 'fasta');
              downloadText(fileNameFor(doc, 'fasta'), serialize(doc, 'fasta'));
            })}
          >
            {t('menu.fasta')}
          </Item>
          {doc.read !== null ? (
            <Item
              tip={t('menu.fastqTip')}
              onClick={run(() => {
                analytics.track('file', 'export', 'fastq');
                attempt(() => {
                  downloadText(fileNameFor(doc, 'fastq'), serialize(doc, 'fastq'));
                });
              })}
            >
              {t('menu.fastq')}
            </Item>
          ) : (
            readSetAside(doc, history) && (
              <Item disabled tip={t('menu.fastqEdited')} onClick={() => undefined}>
                {t('menu.fastq')}
              </Item>
            )
          )}
          <Item
            disabled={cdsFeatures.length === 0}
            tip={
              doc.isProtein
                ? t('menu.isProtein')
                : cdsFeatures.length === 0
                  ? t('menu.noCds')
                  : t('menu.cdsTip')
            }
            onClick={run(() => {
              analytics.track('file', 'export', 'protein-fasta');
              downloadText(cdsProteinFileName(doc), cdsProteinFasta(doc, cdsFeatures));
            })}
          >
            {t('menu.protein')}
          </Item>
          <Item
            disabled={!hasSelection}
            onClick={run(() => {
              if (selection === null) return;
              analytics.track('file', 'export', 'selection-genbank');
              const sub = extractRange(doc, selection);
              downloadText(fileNameFor(sub, 'genbank'), serialize(sub, 'genbank'));
            })}
          >
            {t('menu.selectionFormat', { format: formatName })}
          </Item>
          <Item
            disabled={!hasSelection}
            onClick={run(() => {
              if (selection === null) return;
              analytics.track('file', 'export', 'selection-fasta');
              const sub = extractRange(doc, selection);
              downloadText(fileNameFor(sub, 'fasta'), serialize(sub, 'fasta'));
            })}
          >
            {t('menu.selectionFasta')}
          </Item>
          <div className="menu__separator" role="separator" />
          <Item
            tip={t('menu.showTip')}
            onClick={run(() => {
              editorStore.showFiles();
            })}
          >
            {t('menu.show')}
          </Item>
          <Item
            tip={t('menu.closeTip')}
            onClick={run(() => {
              editorStore.closeDocument();
            })}
          >
            {t('menu.close')}
          </Item>
        </div>
      )}
      {exporting && (
        <ExportFigureDialog
          doc={doc}
          selection={selection}
          basesPerRow={seqBasesPerRow}
          format={format}
          cutSites={editorStore.visibleCutSites()}
          edits={editDiffOf(editorStore.getState())}
          gcWindow={gcWindow}
          showGc={showGc}
          stem={stem}
          onClose={closeExport}
        />
      )}
    </div>
  );
}
