import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, LOCALE_META, type UiLocale } from '../routing/locales';

import trCommon from './locales/tr/common.json';
import trCatalog from './locales/tr/catalog.json';
import trStudio from './locales/tr/studio.json';
import trShare from './locales/tr/share.json';
import trErrors from './locales/tr/errors.json';
import trFooter from './locales/tr/footer.json';
import trAuth from './locales/tr/auth.json';

export const I18N_NAMESPACES = [
  'common',
  'catalog',
  'studio',
  'share',
  'errors',
  'footer',
  'auth',
] as const;

export type I18nNamespace = (typeof I18N_NAMESPACES)[number];

type LocaleJsonModule = { default: Record<string, unknown> };
type NamespaceLoader = () => Promise<LocaleJsonModule>;
type LocaleLoaderMap = Record<I18nNamespace, NamespaceLoader>;

/**
 * Turkish reference bundles are bundled eagerly so the default language renders immediately
 * with zero network wait and serves as the reliable fallback.
 */
const TR_RESOURCES: Record<I18nNamespace, Record<string, unknown>> = {
  common: trCommon,
  catalog: trCatalog,
  studio: trStudio,
  share: trShare,
  errors: trErrors,
  footer: trFooter,
  auth: trAuth,
};

/**
 * Explicit Vite-compatible dynamic loaders for all non-default supported locales (en, de, es, it, ar, ru).
 */
export const LOCALE_LOADERS: Partial<Record<UiLocale, LocaleLoaderMap>> = {
  en: {
    common: () => import('./locales/en/common.json'),
    catalog: () => import('./locales/en/catalog.json'),
    studio: () => import('./locales/en/studio.json'),
    share: () => import('./locales/en/share.json'),
    errors: () => import('./locales/en/errors.json'),
    footer: () => import('./locales/en/footer.json'),
    auth: () => import('./locales/en/auth.json'),
  },
  de: {
    common: () => import('./locales/de/common.json'),
    catalog: () => import('./locales/de/catalog.json'),
    studio: () => import('./locales/de/studio.json'),
    share: () => import('./locales/de/share.json'),
    errors: () => import('./locales/de/errors.json'),
    footer: () => import('./locales/de/footer.json'),
    auth: () => import('./locales/de/auth.json'),
  },
  es: {
    common: () => import('./locales/es/common.json'),
    catalog: () => import('./locales/es/catalog.json'),
    studio: () => import('./locales/es/studio.json'),
    share: () => import('./locales/es/share.json'),
    errors: () => import('./locales/es/errors.json'),
    footer: () => import('./locales/es/footer.json'),
    auth: () => import('./locales/es/auth.json'),
  },
  it: {
    common: () => import('./locales/it/common.json'),
    catalog: () => import('./locales/it/catalog.json'),
    studio: () => import('./locales/it/studio.json'),
    share: () => import('./locales/it/share.json'),
    errors: () => import('./locales/it/errors.json'),
    footer: () => import('./locales/it/footer.json'),
    auth: () => import('./locales/it/auth.json'),
  },
  ar: {
    common: () => import('./locales/ar/common.json'),
    catalog: () => import('./locales/ar/catalog.json'),
    studio: () => import('./locales/ar/studio.json'),
    share: () => import('./locales/ar/share.json'),
    errors: () => import('./locales/ar/errors.json'),
    footer: () => import('./locales/ar/footer.json'),
    auth: () => import('./locales/ar/auth.json'),
  },
  ru: {
    common: () => import('./locales/ru/common.json'),
    catalog: () => import('./locales/ru/catalog.json'),
    studio: () => import('./locales/ru/studio.json'),
    share: () => import('./locales/ru/share.json'),
    errors: () => import('./locales/ru/errors.json'),
    footer: () => import('./locales/ru/footer.json'),
    auth: () => import('./locales/ru/auth.json'),
  },
};

const loadedRealLocales = new Set<UiLocale>([DEFAULT_LOCALE]);
const inFlightLocaleLoads = new Map<UiLocale, Promise<boolean>>();
let latestSyncRequestId = 0;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: 'common',
    ns: [...I18N_NAMESPACES],
    resources: {
      [DEFAULT_LOCALE]: TR_RESOURCES,
    },
    interpolation: {
      escapeValue: false,
    },
    returnNull: false,
    returnEmptyString: false,
    react: {
      useSuspense: false,
    },
  });
}

export function hasLoadedLocaleResources(locale: UiLocale): boolean {
  return loadedRealLocales.has(locale);
}

export function getEffectiveUiLocale(): UiLocale {
  const current = i18n.language as UiLocale;
  return loadedRealLocales.has(current) ? current : DEFAULT_LOCALE;
}

/**
 * Keeps document.documentElement.lang and document.documentElement.dir
 * atomically aligned with the actually displayed UI language using
 * LOCALE_META as the single source of truth for text direction.
 */
export function applyDocumentLang(locale: UiLocale): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    const meta = LOCALE_META[locale] ?? LOCALE_META[DEFAULT_LOCALE];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
  }
}

/**
 * Dynamically imports all 6 namespaces for the requested locale and registers them
 * atomically only after every namespace resolves successfully.
 * Deduplicates concurrent requests and never attempts to import unbuilt locales.
 */
export async function loadLocaleResources(locale: UiLocale): Promise<boolean> {
  if (loadedRealLocales.has(locale)) {
    return true;
  }

  const loaderMap = LOCALE_LOADERS[locale];
  if (!loaderMap) {
    return false;
  }

  const existingPromise = inFlightLocaleLoads.get(locale);
  if (existingPromise) {
    return existingPromise;
  }

  const loadPromise = (async (): Promise<boolean> => {
    try {
      const entries = await Promise.all(
        I18N_NAMESPACES.map(async (ns) => {
          const mod = await loaderMap[ns]();
          const data = mod?.default;
          if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error(`Invalid locale bundle for ${locale}:${ns}`);
          }
          return [ns, data] as const;
        }),
      );

      // Register all 6 namespaces atomically so partial translations are never displayed.
      for (const [ns, data] of entries) {
        i18n.addResourceBundle(locale, ns, data, true, true);
      }
      loadedRealLocales.add(locale);
      return true;
    } catch {
      return false;
    } finally {
      inFlightLocaleLoads.delete(locale);
    }
  })();

  inFlightLocaleLoads.set(locale, loadPromise);
  return loadPromise;
}

/**
 * Synchronizes i18next strictly with the URL-driven uiLocale.
 * Uses a monotonic request counter so rapid consecutive switches always finish
 * on the most recently selected locale with zero race conditions.
 * When a locale has no bundle yet or fails to load, Turkish fallback remains active
 * and document.documentElement.lang reflects the real displayed content language.
 */
export async function syncI18nLanguage(nextLocale: UiLocale): Promise<UiLocale> {
  const requestId = ++latestSyncRequestId;
  const loaded = await loadLocaleResources(nextLocale);

  // Drop stale async completion if the user switched languages in the meantime.
  if (requestId !== latestSyncRequestId) {
    return getEffectiveUiLocale();
  }

  const resolvedLocale: UiLocale = loaded ? nextLocale : DEFAULT_LOCALE;

  if (i18n.language !== resolvedLocale) {
    try {
      await i18n.changeLanguage(resolvedLocale);
    } catch {
      // Keep Turkish fallback active silently if switching fails.
      if (requestId === latestSyncRequestId) {
        applyDocumentLang(DEFAULT_LOCALE);
      }
      return DEFAULT_LOCALE;
    }
  }

  if (requestId !== latestSyncRequestId) {
    return getEffectiveUiLocale();
  }

  applyDocumentLang(resolvedLocale);
  return resolvedLocale;
}

export default i18n;
