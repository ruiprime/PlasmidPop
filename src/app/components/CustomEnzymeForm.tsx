import { Trans, useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';

import { parseCustomEnzyme } from '@/io';

import { persistence } from '../state/persistence';
import { useEditorState } from '../state/useEditorStore';
import { describeEnzyme, notationOf } from './customEnzymeText';

/**
 * Adding one enzyme by hand (#217): a name and a recognition site in REBASE
 * notation. The notation is read by the same function as the REBASE import,
 * so the preview is exactly what the enzyme will do everywhere. Without
 * `onClose` it is a section of a page, open, and has nothing to close.
 */
export function CustomEnzymeForm({ onClose }: { readonly onClose?: () => void }) {
  const { t } = useTranslation('digest');
  const { enzymeSetInfo } = useEditorState();
  const [name, setName] = useState('');
  const [notation, setNotation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const parsed = useMemo(
    () => parseCustomEnzyme(name, notation, (key) => t(`validate-${key}`)),
    [name, notation, t],
  );
  const typed = notation.trim() !== '';
  // Only a site is worth complaining about while the name is still empty.
  const siteError = typed && !parsed.ok && name.trim() !== '' ? parsed.error : null;
  const preview = parsed.ok ? parsed.enzyme : null;

  const save = (): void => {
    if (!parsed.ok) return;
    const added = parsed.enzyme;
    persistence
      .addCustomEnzyme(added)
      .then(() => {
        setError(null);
        setSaved(added.name);
        setName('');
        setNotation('');
      })
      .catch((e: unknown) => {
        setSaved(null);
        setError(e instanceof Error ? e.message : String(e));
      });
  };

  return (
    <div className="panel__section custom-enzyme">
      <h3 className="panel__heading">{t('addEnzyme')}</h3>
      <p className="panel__note">
        <Trans ns="digest" i18nKey="rebaseNotation" components={{ code: <code /> }} />
      </p>
      <div className="panel__form">
        <label>
          <span>{t('name')}</span>
          <input
            type="text"
            aria-label={t('enzymeName')}
            placeholder="MyEnzI"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(null);
            }}
          />
        </label>
        <label>
          <span>{t('site')}</span>
          <input
            type="text"
            aria-label={t('recognitionNotation')}
            placeholder="G^AATTC"
            spellCheck={false}
            value={notation}
            onChange={(e) => {
              setNotation(e.target.value);
              setSaved(null);
            }}
          />
        </label>
      </div>
      {siteError !== null && <p className="panel__note panel__note--error">{siteError}</p>}
      {preview !== null && (
        <div className="panel__note" data-testid="custom-enzyme-preview">
          <p className="panel__mono">{notationOf(preview)}</p>
          <ul>
            {describeEnzyme(preview, t).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      {error !== null && <p className="panel__note panel__note--error">{error}</p>}
      {saved !== null && <p className="panel__note">{t('savedEnzyme', { name: saved })}</p>}
      {enzymeSetInfo.custom.length > 0 && (
        <div className="custom-enzyme__list">
          <p className="panel__note">{t('yourEnzymes')}</p>
          <ul>
            {enzymeSetInfo.custom.map((e) => (
              <li key={e.name}>
                <span className="panel__mono">
                  {e.name} {notationOf(e)}
                </span>{' '}
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    persistence.removeCustomEnzyme(e.name).catch(() => {
                      setError(t('removeFailed', { name: e.name }));
                    });
                  }}
                >
                  {t('remove')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="panel__buttons">
        <button
          type="button"
          className="button button--small"
          disabled={!parsed.ok || name.trim() === ''}
          onClick={save}
        >
          {t('saveEnzyme')}
        </button>
        {onClose !== undefined && (
          <>
            {' '}
            <button type="button" className="button button--quiet button--small" onClick={onClose}>
              {t('close')}
            </button>
          </>
        )}
      </p>
    </div>
  );
}
