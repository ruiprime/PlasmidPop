import { useTranslation } from 'react-i18next';

import type { CloningProblemReport } from '@/core/cloning/cloningMessage';

import { methodMessage } from './methodMessage';

export function AssemblyProblemNote({ report }: { readonly report: CloningProblemReport | null }) {
  const { t, i18n } = useTranslation('bench', { keyPrefix: 'assembly' });
  if (report?.problem == null) return null;
  if (i18n.resolvedLanguage === 'zh-CN' && report.problemMessage === undefined) {
    return (
      <details className="panel__error">
        <summary>{t('noProductDetails')}</summary>
        <span lang="en">{report.problem}</span>
      </details>
    );
  }
  return (
    <p className="panel__error">
      {i18n.resolvedLanguage === 'en'
        ? report.problem
        : methodMessage(t, report.problem, report.problemMessage)}
    </p>
  );
}
