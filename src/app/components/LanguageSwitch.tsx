import { useTranslation } from 'react-i18next';

import { getLanguagePreference, setLanguagePreference } from '@/i18n';

export function LanguageSwitch() {
  const { t, i18n } = useTranslation('common');
  return (
    <label className="button toolbar__language" data-tip={t('language')}>
      <span aria-hidden="true">{i18n.resolvedLanguage === 'zh-CN' ? '中文' : 'EN'} ▾</span>
      <select
        aria-label={t('language')}
        value={getLanguagePreference()}
        onChange={(event) => {
          const value = event.target.value;
          if (value === 'system' || value === 'en' || value === 'zh-CN')
            setLanguagePreference(value);
        }}
      >
        <option value="system">{t('systemLanguage')}</option>
        <option value="zh-CN" lang="zh-CN">
          简体中文
        </option>
        <option value="en" lang="en">
          English
        </option>
      </select>
    </label>
  );
}
