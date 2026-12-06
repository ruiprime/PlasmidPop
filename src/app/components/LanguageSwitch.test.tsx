// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { setLanguagePreference, systemLanguage } from '@/i18n';

import { LanguageSwitch } from './LanguageSwitch';

afterEach(() => {
  vi.restoreAllMocks();
  act(() => {
    setLanguagePreference('system');
  });
});

it('uses the first supported browser language and falls back to English', () => {
  expect(systemLanguage(['fr', 'zh-Hant', 'en-US'])).toBe('zh-CN');
  expect(systemLanguage(['en-GB', 'zh-CN'])).toBe('en');
  expect(systemLanguage(['ja'])).toBe('en');
});

it('persists an explicit choice and resumes following the browser on request', () => {
  const languages = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);
  render(<LanguageSwitch />);
  const menu = screen.getByRole('button', { name: 'Language' });
  fireEvent.click(menu);
  expect(screen.getByRole('menuitemradio', { name: 'Follow system' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  fireEvent.click(screen.getByRole('menuitemradio', { name: '简体中文' }));
  expect(menu).toHaveFocus();
  expect(menu).toHaveTextContent('语言');
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(localStorage.getItem('plasmidpop.language')).toBe('zh-CN');
  expect(document.documentElement.lang).toBe('zh-CN');
  fireEvent(window, new Event('languagechange'));
  fireEvent.click(menu);
  expect(screen.getByRole('menuitemradio', { name: '简体中文' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(document.documentElement.lang).toBe('zh-CN');
  fireEvent.click(screen.getByRole('menuitemradio', { name: '跟随系统' }));
  expect(localStorage.getItem('plasmidpop.language')).toBeNull();
  expect(document.documentElement.lang).toBe('en');
  languages.mockReturnValue(['zh-TW']);
  fireEvent(window, new Event('languagechange'));
  fireEvent.click(menu);
  expect(screen.getByRole('menuitemradio', { name: '跟随系统' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(document.documentElement.lang).toBe('zh-CN');
});
