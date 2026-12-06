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
  const picker = screen.getByRole('combobox', { name: /Language/ });
  fireEvent.change(picker, { target: { value: 'zh-CN' } });
  expect(localStorage.getItem('plasmidpop.language')).toBe('zh-CN');
  expect(document.documentElement.lang).toBe('zh-CN');
  fireEvent(window, new Event('languagechange'));
  expect(picker).toHaveValue('zh-CN');
  expect(document.documentElement.lang).toBe('zh-CN');
  fireEvent.change(picker, { target: { value: 'system' } });
  expect(localStorage.getItem('plasmidpop.language')).toBeNull();
  expect(document.documentElement.lang).toBe('en');
  languages.mockReturnValue(['zh-TW']);
  fireEvent(window, new Event('languagechange'));
  expect(picker).toHaveValue('system');
  expect(screen.getByRole('option', { name: '跟随系统' })).toHaveProperty('selected', true);
  expect(document.documentElement.lang).toBe('zh-CN');
});
