import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { getLanguagePreference, setLanguagePreference } from '@/i18n';
import { useMenu } from './useMenu';

const choices = ['system', 'zh-CN', 'en'] as const;

export function LanguageSwitch() {
  const { t } = useTranslation('common');
  const { open, toggle, close, ref } = useMenu({ closeOnFocusOutside: true });
  const button = useRef<HTMLButtonElement>(null);
  const preference = getLanguagePreference();

  return (
    <div className="menu" ref={ref}>
      <button
        type="button"
        ref={button}
        className="toolbar__command"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        {t('language')}
      </button>
      {open && (
        <div className="menu__list menu__list--start" role="menu" aria-label={t('language')}>
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              role="menuitemradio"
              aria-checked={preference === choice}
              className="menu__item"
              onClick={() => {
                setLanguagePreference(choice);
                close();
                button.current?.focus();
              }}
            >
              <span lang={choice === 'system' ? undefined : choice}>
                {choice === 'system'
                  ? t('systemLanguage')
                  : choice === 'en'
                    ? 'English'
                    : '简体中文'}
              </span>
              {preference === choice && (
                <span className="menu__shortcut" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
