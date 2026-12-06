import type { TFunction } from 'i18next';

/** "just now", "5 min ago", "3 h ago", then the date. */
export function formatWhen(timestamp: number, t: TFunction<'files'>, locale: string): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return t('time.now');
  if (minutes < 60) return t('time.minutes', { minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('time.hours', { hours });
  return new Date(timestamp).toLocaleDateString(locale);
}
