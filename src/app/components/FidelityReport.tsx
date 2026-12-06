import { Trans, useTranslation } from 'react-i18next';
import { useState } from 'react';

import { type FidelityTable, formatFidelity, setFidelity } from '@/core';

import { persistence } from '../state/persistence';
import { useFileImport } from '../useFileImport';
import { FileDrop } from './FileDrop';

/**
 * What the picker offers (#141): most published tables are Excel workbooks,
 * and the rest are CSV. Older `.xls` and `.ods` files are let through so that
 * reading them can say how to convert them, rather than the picker greying
 * them out without a word.
 */
const FIDELITY_FILE_ACCEPT = [
  '.xlsx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls',
  'application/vnd.ms-excel',
  '.ods',
  'application/vnd.oasis.opendocument.spreadsheet',
  '.csv',
  'text/csv',
  '.tsv',
  'text/tab-separated-values',
  '.txt',
  'text/plain',
].join(',');

/** Mis-joins under this share of a junction's ligations are not worth naming. */
const WORTH_NAMING = 0.001;
/** How many of them to name. */
const NAMED = 3;

/**
 * Importing a ligation-fidelity table (#68). The published tables are not
 * ours to redistribute — the paper's supporting information is the
 * publisher's, and the makers' own tool says all rights reserved — so the
 * app ships the arithmetic and reads a copy the user has got for
 * themselves, as it does for REBASE enzymes (item 7). It is kept in this
 * browser and never uploaded.
 */
function FidelityImport({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  const { busy, summary, error, take } = useFileImport((file) =>
    persistence.importFidelityFile(file),
  );

  return (
    <div className="panel__section enzyme-import">
      <h3 className="panel__heading">{t('fidelityTitle')}</h3>
      <p className="panel__note">{t('fidelityIntro')}</p>
      <p className="panel__note panel__note--quiet">{t('matrixFormat')}</p>
      <FileDrop accept={FIDELITY_FILE_ACCEPT} hint={t('dropTable')} busy={busy} onFile={take} />
      {error !== null && (
        <details className="panel__note panel__note--error">
          <summary>{t('tableError')}</summary>
          {error}
        </details>
      )}
      {summary !== null && (
        <p className="panel__note">
          {t('matrixSummary', {
            label: summary.label,
            ends: summary.overhangs.toLocaleString(),
            length: summary.overhangLength,
            events: summary.events.toLocaleString(),
          })}
        </p>
      )}
      <div className="panel__buttons">
        <button type="button" className="button button--small" onClick={onClose}>
          {t('done')}
        </button>
      </div>
    </div>
  );
}

/**
 * What a measured table says about an assembly's junction overhangs (#68):
 * the share of assemblies that come out right, and the pairs that cost the
 * most. Without a table it offers to import one, and the design-rule
 * warnings above it stand on their own.
 *
 * The rules and the measurement answer different questions, so both are
 * shown: a palindromic overhang, for instance, joins a copy of itself as
 * readily as its partner, and no end-joining table can tell those two
 * apart — they are the same pairing.
 */
export function FidelityReport({
  overhangs,
  table,
}: {
  readonly overhangs: readonly string[];
  readonly table: FidelityTable | null;
}) {
  const { t } = useTranslation('bench', { keyPrefix: 'methods' });
  const [importing, setImporting] = useState(false);

  if (importing) {
    return (
      <FidelityImport
        onClose={() => {
          setImporting(false);
        }}
      />
    );
  }

  if (table === null) {
    return (
      <p className="panel__note panel__note--quiet">
        <Trans
          ns="bench"
          i18nKey="methods.requestTable"
          components={{
            importTable: (
              <button
                type="button"
                className="link"
                onClick={() => {
                  setImporting(true);
                }}
              />
            ),
          }}
        />
      </p>
    );
  }

  const scored = setFidelity(overhangs, table);
  const named = scored.worst.filter((w) => w.rate >= WORTH_NAMING).slice(0, NAMED);
  // Two junctions that can be one another leave the ligase two right
  // answers, which no share of right assemblies describes (#144).
  const ambiguous = scored.ambiguous.length > 0;
  return (
    <div className="fidelity">
      {ambiguous ? (
        <p className="panel__note">
          <strong>{t('notScored')}</strong>{' '}
          <span className="panel__heading-note">
            {t('ambiguous', {
              pairs: scored.ambiguous.map(([a, b]) => t('ambiguousPair', { a, b })).join(', '),
              count: scored.ambiguous.length,
            })}
          </span>
        </p>
      ) : (
        <p className="panel__note">
          <strong>{t('fidelity', { score: formatFidelity(scored.fidelity) })}</strong>{' '}
          <span className="panel__heading-note">
            {t('fidelitySource', { label: table.label, count: scored.junctions.length })}
          </span>
        </p>
      )}
      {named.length > 0 && (
        <ul className="fidelity__worst" aria-label={t('worst')}>
          {named.map((w) => (
            <li key={`${w.a}-${w.b}`}>
              <code>{w.a}</code> + <code>{w.b}</code>{' '}
              <span className="panel__heading-note">
                {t(w.a === w.b ? 'selfJoined' : 'misJoined', { rate: formatFidelity(w.rate) })}
              </span>
            </li>
          ))}
        </ul>
      )}
      {named.length === 0 && (
        <p className="panel__note panel__note--quiet">
          {t('noneWorst', { rate: formatFidelity(WORTH_NAMING) })}
        </p>
      )}
      {scored.unknown.length > 0 && (
        <p className="panel__note panel__note--quiet">
          {t('unknownEnds', { ends: scored.unknown.join(', '), length: table.overhangLength })}
        </p>
      )}
      <p className="panel__note panel__note--quiet">
        <Trans
          ns="bench"
          i18nKey="methods.tableActions"
          components={{
            change: (
              <button
                type="button"
                className="link"
                onClick={() => {
                  setImporting(true);
                }}
              />
            ),
            forget: (
              <button
                type="button"
                className="link"
                onClick={() => {
                  void persistence.forgetFidelityTable();
                }}
              />
            ),
          }}
        />
      </p>
    </div>
  );
}
