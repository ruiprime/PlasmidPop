import { Trans, useTranslation } from 'react-i18next';
import { useEffect } from 'react';

import { analytics } from '../analytics';
import { EXAMPLES } from '../examples';
import { helpPath } from '../help/helpPaths';
import { openGuide } from '../help/openGuide';
import { openExample, openPastedText } from '../openFile';
import { editorStore } from '../state/editorStore';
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
  // Ctrl+V with nothing open: a record or bare bases pasted anywhere becomes a document.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      if (isTextField(e.target) || document.querySelector('[aria-modal="true"]')) return;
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
              href={
                import.meta.env.BASE_URL +
                helpPath('tutorials', null, i18n.resolvedLanguage === 'zh-CN' ? 'zh-CN' : 'en')
              }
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
    </div>
  );
}
