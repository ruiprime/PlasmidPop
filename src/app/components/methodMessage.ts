import type { TFunction } from 'i18next';
import type { CloningMessage } from '@/core/cloning/cloningMessage';

export function methodMessage(
  t: TFunction<'bench'>,
  text: string,
  message?: CloningMessage,
): string {
  return message === undefined
    ? text
    : t(`diagnostics.${message.key}`, { ...message.values, defaultValue: text });
}
