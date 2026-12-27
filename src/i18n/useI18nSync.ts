import { useEffect } from 'react';
import { useLocaleContext } from '../routing/LocaleContext';
import { syncI18nLanguage } from './index';

/**
 * Keeps i18next and document.documentElement.lang strictly synchronized with
 * LocaleContext.uiLocale (derived from the URL).
 * Never reads browser language, IP address, invitationLocale, or marketCode,
 * and never triggers full-page reloads or component remounts.
 */
export function useI18nSync(): void {
  const { uiLocale } = useLocaleContext();

  useEffect(() => {
    void syncI18nLanguage(uiLocale);
  }, [uiLocale]);
}
