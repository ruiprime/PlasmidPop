import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';

import {
  type SeqDocument,
  formatGc,
  formatLength,
  fractionAtLeast,
  gcContentOfRange,
  hasTool,
  oneBasedEnd,
  unitName,
} from '@/core';

import { copyText } from '../clipboard';
import {
  REPORT_ADDRESS,
  canMailReport,
  currentEnvironment,
  mailtoUrl,
  warningFacts,
  warningReport,
} from '../reportProblem';
import { useDocumentChecksum } from '../state/documentChecksum';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';

interface Props {
  readonly doc: SeqDocument | null;
}

/**
 * The selection's GC content for the status bar, or '' for a protein, a
 * caret, or a selection of bases that say nothing (all N). The range may run
 * on past the end of a circular sequence.
 */
function selectionGc(
  text: string,
  doc: SeqDocument,
  selection: { start: number; end: number },
): string {
  if (selection.end <= selection.start || !hasTool(doc, 'gc')) return '';
  const gc = gcContentOfRange(text, selection.start, selection.end, doc.isCircular);
  return gc === null ? '' : `, GC ${formatGc(gc)}`;
}

function describeSelection(
  doc: SeqDocument,
  selection: { start: number; end: number },
  t: TFunction,
  locale: string,
): string {
  if (selection.start === selection.end) {
    return t('cursor', { unit: t(unitName(doc.alphabet)), position: selection.start });
  }
  const length = selection.end - selection.start;
  const from = selection.start + 1;
  const to = oneBasedEnd(selection.end, doc.length);
  return t('selection', { length: formatLength(length, doc.alphabet, locale), from, to });
}

/**
 * The report offer under the opening warnings (#459): content may have been
 * left out. The report lists the warnings' counts, categories and line
 * numbers, never their text (which can quote the file).
 */
function WarningReport({
  warnings,
  fileName,
}: {
  readonly warnings: readonly { readonly message: string; readonly line?: number }[];
  readonly fileName: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation('common');
  const { t: filesT } = useTranslation('files');
  const report = warningReport(warningFacts(warnings, fileName), currentEnvironment());
  return (
    <p className="statusbar__report">
      {t('contentOmitted')}{' '}
      {canMailReport() && <a href={mailtoUrl(REPORT_ADDRESS, report)}>{filesT('error.report')}</a>}{' '}
      <button
        type="button"
        className="button button--quiet"
        data-tip={filesT('error.copyTip')}
        onClick={() => {
          copyText(report.body);
          setCopied(true);
        }}
      >
        {copied ? filesT('error.copied') : filesT('error.copy')}
      </button>
    </p>
  );
}

export function StatusBar({ doc }: Props) {
  const { t, i18n } = useTranslation('common');
  const { selection, warnings, error, errorCountdown, fileName, front, readConfidentQuality } =
    useEditorState();
  const [showWarnings, setShowWarnings] = useState(false);
  const [copied, setCopied] = useState(false);
  // A plasmid's is a SHA-1 in the render; a large document's comes from the
  // worker a moment later, and is undefined until then (#270).
  const checksum = useDocumentChecksum(doc);
  const read = doc?.read ?? null;
  // The text is fetched only while something is selected, and the count is a
  // single pass over the selection.
  const gcText = useMemo(
    () =>
      doc !== null && selection !== null && selection.end > selection.start
        ? selectionGc(doc.sequence.toString(), doc, selection)
        : '',
    [doc, selection],
  );

  return (
    <footer className="statusbar">
      {showWarnings && warnings.length > 0 && (
        <ul className="statusbar__warnings">
          {warnings.map((w, i) => (
            <li key={i}>
              {w.line === undefined ? '' : t('atLine', { line: w.line })}
              {w.message}
            </li>
          ))}
        </ul>
      )}
      {showWarnings && warnings.length > 0 && (
        <WarningReport warnings={warnings} fileName={fileName} />
      )}
      <div className="statusbar__row">
        <span className="statusbar__selection">
          {front === 'bench'
            ? t('cloningBench')
            : doc === null
              ? t('noDoc')
              : selection === null
                ? t('noSelection')
                : `${describeSelection(doc, selection, t, i18n.language)}${gcText}`}
        </span>
        {error === null ? (
          <span />
        ) : (
          // Keyed by nonce so a repeated rejection restarts the fade and the ring.
          <div
            key={errorCountdown?.nonce}
            className={
              errorCountdown === null
                ? 'statusbar__error'
                : 'statusbar__error statusbar__error--fading'
            }
            style={
              errorCountdown === null
                ? undefined
                : {
                    animationDelay: `${errorCountdown.durationMs}ms`,
                    animationDuration: `${errorCountdown.fadeMs}ms`,
                  }
            }
            role="alert"
          >
            <span data-tip={error}>{error}</span>
            <button
              type="button"
              className="statusbar__dismiss"
              aria-label={t('dismiss')}
              data-tip={t('dismiss')}
              onClick={() => {
                editorStore.dismissError();
              }}
            >
              {errorCountdown === null ? (
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <circle className="statusbar__countdown-track" cx="8" cy="8" r="6" />
                  <circle
                    className="statusbar__countdown-arc"
                    cx="8"
                    cy="8"
                    r="6"
                    style={{ animationDuration: `${errorCountdown.durationMs}ms` }}
                  />
                </svg>
              )}
            </button>
          </div>
        )}
        <span className="statusbar__right">
          {warnings.length > 0 && (
            <button
              type="button"
              className="button button--quiet"
              aria-expanded={showWarnings}
              onClick={() => {
                setShowWarnings((v) => !v);
              }}
            >
              {t('warnings', { count: warnings.length })}
            </button>
          )}
          {read !== null && (
            <span
              className="statusbar__read"
              data-tip={`This document is a sequencing read: its base qualities${read.trace === null ? '' : ' and trace'} are kept with it. Q20 is one error in a hundred bases or fewer, Q30 one in a thousand; the threshold is set in the Align tab.`}
            >
              {`Read, ${String(Math.round(fractionAtLeast(read, readConfidentQuality) * 100))}% Q${String(readConfidentQuality)}+`}
            </span>
          )}
          {checksum === undefined && doc !== null && (
            <span
              className="statusbar__checksum statusbar__checksum--pending"
              aria-busy="true"
              data-tip={t('checksumWait')}
            >
              {`${doc.isProtein ? 'lsseguid' : doc.topology === 'circular' ? 'cdseguid' : 'ldseguid'}=…`}
            </span>
          )}
          {checksum != null && (
            <button
              type="button"
              className="button button--quiet statusbar__checksum"
              data-tip={`${checksum.text}\n${t(doc?.isProtein ? 'checksumProtein' : 'checksumNucleotide')}`}
              onClick={() => {
                copyText(checksum.text);
                setCopied(true);
                window.setTimeout(() => {
                  setCopied(false);
                }, 2000);
              }}
            >
              {copied ? t('checksumCopied') : `${checksum.kind}=${checksum.short}…`}
            </button>
          )}
          {fileName !== null && <span className="statusbar__file">{fileName}</span>}
        </span>
      </div>
    </footer>
  );
}
