import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
/**
 * What could make a one-pot reaction give something besides the product
 * shown (#11, #12): the design assembles, and these are the risks a designer
 * would check before ordering. Nothing when there are none.
 */
export function AssemblyWarnings({
  texts,
  summaries,
}: {
  readonly texts: readonly string[];
  /** When provided, keep the original scientific report available beneath the translated summary. */
  readonly summaries?: readonly string[];
}) {
  const { t, i18n } = useTranslation('bench', { keyPrefix: 'assembly' });
  if (texts.length === 0) return null;
  const originals = i18n.resolvedLanguage === 'zh-CN' && summaries !== undefined;
  const list = (messages: readonly string[], lang?: string): ReactNode => (
    <ul className="panel__warnings" aria-label={t('warnings')} lang={lang}>
      {messages.map((text, i) => (
        <li key={i}>{text}</li>
      ))}
    </ul>
  );
  return (
    <>
      <p className="panel__note panel__note--warn">{t('warningsLead')}</p>
      {originals ? (
        <>
          {list([...new Set(summaries)])}
          <details className="panel__details">
            <summary>{t('originalDetails')}</summary>
            {list(texts, 'en')}
          </details>
        </>
      ) : (
        list(texts)
      )}
    </>
  );
}
