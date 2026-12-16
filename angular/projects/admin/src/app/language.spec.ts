import { afterEach, expect, it } from 'vitest';
import { LanguageService } from './language';

afterEach(() => { localStorage.removeItem('adminLanguage'); document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr'; });

it('switches language and direction and restores the preference', () => {
  localStorage.removeItem('adminLanguage');
  const language = new LanguageService();
  expect(language.t('Username')).toBe('Username');
  language.toggle();
  expect(language.t('Username')).toBe('نام کاربری');
  expect(document.documentElement.lang).toBe('fa');
  expect(document.documentElement.dir).toBe('rtl');
  const restored = new LanguageService();
  expect(restored.language()).toBe('fa');
  restored.toggle();
  expect(document.documentElement.dir).toBe('ltr');
});
