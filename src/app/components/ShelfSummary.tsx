import { useTranslation } from 'react-i18next';

import { useEditorState } from '../state/useEditorStore';

/**
 * The shelf as the sidebar's Cloning tab shows it since the Bench (item 49):
 * a line saying what is on it; the Cloning panel's links row is the way over
 * to the Bench, where it is arranged and joined. A fragment added here is seen landing in the count.
 */
export function ShelfSummary() {
  const { t } = useTranslation('bench', { keyPrefix: 'shelf' });
  const { shelf } = useEditorState();
  const total = shelf.reduce((n, p) => n + p.fragment.sequence.length, 0);
  return (
    <div className="panel__section shelf-summary">
      <p className="panel__note">
        {shelf.length === 0
          ? t('summaryEmpty')
          : t('summary', { parts: t('count', { count: shelf.length, total }) })}
      </p>
    </div>
  );
}
