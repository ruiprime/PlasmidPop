import { useTranslation } from 'react-i18next';
import { type RebaseImportSummary, persistence } from '../state/persistence';
import { useEditorState } from '../state/useEditorStore';
import { useFileImport } from '../useFileImport';

import type { DigestT } from './gelText';
import { FileDrop } from './FileDrop';

/**
 * The file to send people to. `withrefm` is the monthly format that carries
 * the two things the bundled table lacks — commercial suppliers and the
 * methylation site — along with isoschizomers.
 */
const REBASE_URL = 'https://rebase.neb.com/rebase/link_withrefm';

/** What was left out of an import, as a sentence, or null when nothing was. */
function describeSkipped(s: RebaseImportSummary['skipped'], t: DigestT): string | null {
  const parts: string[] = [];
  if (s.cutUnknown > 0) parts.push(t('missingCut', { count: s.cutUnknown }));
  if (s.tooUnspecific > 0) {
    parts.push(t('unspecific', { count: s.tooUnspecific }));
  }
  if (s.noSite > 0) parts.push(t('missingSite', { count: s.noSite }));
  if (parts.length === 0) return null;
  return t('skipped', { parts: parts.join(', ') });
}

/**
 * Importing an enzyme table from the user's own REBASE download.
 *
 * REBASE is free to use but its files say "all rights reserved", and
 * `rebase.neb.com` sends no CORS header, so the app can neither ship the
 * data nor fetch it. What it can do is make the round trip short: a link
 * straight to the file, then a file picker. See docs/design/07-rebase-enzymes.md.
 * Without `onClose` it is a section of a page, open, and has nothing to close.
 */
export function EnzymeImport({ onClose }: { readonly onClose?: () => void }) {
  const { t } = useTranslation('digest');
  const { enzymeSetInfo } = useEditorState();
  const { busy, summary, error, take, fail } = useFileImport((file) =>
    persistence.importEnzymeFile(file),
  );

  return (
    <div className="panel__section enzyme-import">
      <h3 className="panel__heading">{t('importTable')}</h3>
      <ol className="enzyme-import__steps">
        <li>
          <a className="link" href={REBASE_URL} target="_blank" rel="noreferrer noopener">
            {t('downloadTable')}
          </a>{' '}
          {t('saveTable')}
        </li>
        <li>{t('openTable')}</li>
      </ol>
      <FileDrop accept={'text/plain,.txt,.dat'} hint={t('dropTable')} busy={busy} onFile={take} />
      {error !== null && (
        <p className="panel__note panel__note--error">
          {error === 'This does not look like a REBASE withrefm file: no <1> enzyme records in it.'
            ? t('badRebaseFile')
            : error === 'No enzymes with a known cut position were found in this file.'
              ? t('noImportedEnzymes')
              : error}
        </p>
      )}
      {summary !== null && (
        <p className="panel__note">
          {t('imported', {
            count: summary.count,
            label: summary.label === 'Imported enzymes' ? t('importedLabel') : summary.label,
            version: summary.released === null ? '' : ` (${summary.released})`,
          })}{' '}
          {describeSkipped(summary.skipped, t)}
        </p>
      )}
      {summary !== null && summary.warnings.length > 0 && (
        <div className="panel__note panel__note--error" role="status">
          <p>{t('checkRebase')}</p>
          <ul>
            {summary.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      {!enzymeSetInfo.bundled && (
        <p className="panel__note">
          <button
            type="button"
            className="link"
            onClick={() => {
              persistence.useBundledEnzymes().catch(() => {
                fail(t('clearFailed'));
              });
            }}
          >
            {t('backBundled')}
          </button>
        </p>
      )}
      <p className="panel__note panel__note--quiet">{t('copyright')}</p>
      {onClose !== undefined && (
        <p className="panel__buttons">
          <button type="button" className="button button--quiet button--small" onClick={onClose}>
            {t('close')}
          </button>
        </p>
      )}
    </div>
  );
}
