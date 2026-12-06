import { useTranslation } from 'react-i18next';
import { useEffect, useRef } from 'react';

import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';

/**
 * What opening several files, or a ZIP of them, came to (#213): how many
 * documents are open now, which files were left out and why, and what the
 * parsers had to say about each record. Opening hundreds of files and then
 * seeing only the last of them would hide all of that.
 */
export function ImportSummaryDialog() {
  const { t } = useTranslation('files');
  const { importSummary } = useEditorState();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (importSummary === null) return;
    closeRef.current?.focus();
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') editorStore.dismissImportSummary();
    };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
    };
  }, [importSummary]);

  if (importSummary === null) return null;
  const { source, opened, alreadyOpen, skipped, warnings } = importSummary;

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog dialog--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-summary-title"
      >
        <h2 id="import-summary-title" className="dialog__title">
          {t('summary.title', {
            source:
              importSummary.sourceCount === undefined
                ? source
                : t('summary.files', { count: importSummary.sourceCount }),
          })}
        </h2>
        <p className="dialog__body">
          {t('summary.opened', { count: opened })}
          {alreadyOpen > 0 && t('summary.already', { count: alreadyOpen })}
          {skipped.length > 0 && t('summary.skippedCount', { count: skipped.length })}
          {t('summary.period')}
        </p>
        {skipped.length > 0 && (
          <>
            <h3>{t('summary.skipped')}</h3>
            <ul className="import-summary__list" aria-label={t('summary.skippedFiles')}>
              {skipped.map((s) => (
                <li key={s.name}>
                  <strong>{s.name}</strong>:{' '}
                  {s.display === undefined ? s.reason : t(s.display.key, s.display.values ?? {})}
                  {s.display?.formats && ' ' + t('error.acceptedFormats')}
                </li>
              ))}
            </ul>
          </>
        )}
        {warnings.length > 0 && (
          <>
            <h3>{t('summary.warnings')}</h3>
            <ul className="import-summary__list" aria-label={t('summary.warnings')}>
              {warnings.map((w, i) => (
                <li key={`${w.name}-${i}`}>
                  <strong>{w.name}</strong>
                  <ul>
                    {w.messages.map((m, j) => (
                      <li key={j}>{m}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="dialog__actions">
          <button
            ref={closeRef}
            type="button"
            className="button button--primary"
            onClick={() => {
              editorStore.dismissImportSummary();
            }}
          >
            {t('summary.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
