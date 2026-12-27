import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { DEFAULT_MARKET_CODE, type UiLocale } from './locales';
import { getSafeLocaleFallback, parseLocaleFromPathname, switchPathLocale } from './paths';

export interface LocaleContextValue {
  /** UI language derived strictly from the active URL prefix (/tr, /en, ...). */
  uiLocale: UiLocale;
  /** Independent invitation content language (future per-project persistence ready). */
  invitationLocale: UiLocale;
  /** Independent commercial market code (never auto-derived from uiLocale). */
  marketCode: string;
  /** Navigate to the equivalent path under another uiLocale without touching drafts or market. */
  switchUiLocale: (nextLocale: UiLocale) => void;
  setInvitationLocale: (nextLocale: UiLocale) => void;
  setMarketCode: (nextMarketCode: string) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Derived purely from URL prefix; never mutated by invitationLocale or marketCode.
  const uiLocale = useMemo(
    () => getSafeLocaleFallback(location.pathname),
    [location.pathname]
  );

  // Kept strictly independent from uiLocale. No schema changes to existing drafts.
  const [invitationLocale, setInvitationLocale] = useState<UiLocale>('tr');
  const [marketCode, setMarketCode] = useState<string>(DEFAULT_MARKET_CODE);

  const switchUiLocale = useCallback(
    (nextLocale: UiLocale) => {
      const currentPathLocale = parseLocaleFromPathname(location.pathname).locale;
      if (currentPathLocale === nextLocale) return;
      const target = switchPathLocale(
        location.pathname,
        nextLocale,
        location.search,
        location.hash
      );
      navigate(target);
    },
    [location.hash, location.pathname, location.search, navigate]
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      uiLocale,
      invitationLocale,
      marketCode,
      switchUiLocale,
      setInvitationLocale,
      setMarketCode,
    }),
    [invitationLocale, marketCode, switchUiLocale, uiLocale]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleContext(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocaleContext must be used inside LocaleProvider.');
  }
  return ctx;
}
