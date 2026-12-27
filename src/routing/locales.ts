export const SUPPORTED_LOCALES = ['tr', 'en', 'de', 'es', 'it', 'ar', 'ru'] as const;

export type UiLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: UiLocale = 'tr';

export type TextDirection = 'ltr' | 'rtl';

export interface LocaleMeta {
  code: UiLocale;
  label: string;
  htmlLang: string;
  hreflang: string;
  dir: TextDirection;
}

/**
 * Metadata registry prepared for future i18next, RTL, and SEO stages.
 * RTL layout styles and translations are intentionally NOT applied in this stage.
 */
export const LOCALE_META: Record<UiLocale, LocaleMeta> = {
  tr: { code: 'tr', label: 'Türkçe', htmlLang: 'tr', hreflang: 'tr', dir: 'ltr' },
  en: { code: 'en', label: 'English', htmlLang: 'en', hreflang: 'en', dir: 'ltr' },
  de: { code: 'de', label: 'Deutsch', htmlLang: 'de', hreflang: 'de', dir: 'ltr' },
  es: { code: 'es', label: 'Español', htmlLang: 'es', hreflang: 'es', dir: 'ltr' },
  it: { code: 'it', label: 'Italiano', htmlLang: 'it', hreflang: 'it', dir: 'ltr' },
  ar: { code: 'ar', label: 'العربية', htmlLang: 'ar', hreflang: 'ar', dir: 'rtl' },
  ru: { code: 'ru', label: 'Русский', htmlLang: 'ru', hreflang: 'ru', dir: 'ltr' },
};

const LOCALE_SET = new Set<string>(SUPPORTED_LOCALES);

export function isValidLocale(value: string | null | undefined): value is UiLocale {
  return typeof value === 'string' && LOCALE_SET.has(value.toLowerCase());
}

export function normalizeLocale(value: string | null | undefined): UiLocale | null {
  if (typeof value !== 'string') return null;
  const lower = value.toLowerCase();
  return LOCALE_SET.has(lower) ? (lower as UiLocale) : null;
}

export const DEFAULT_MARKET_CODE = 'TR';

export const CATEGORY_SLUG_BY_NAME = {
  'Düğün': 'dugun',
  'Nikah': 'nikah',
  'Baby Shower': 'baby-shower',
  'Doğum Günü': 'dogum-gunu',
  'Kişiye Özel': 'kisiye-ozel',
} as const;

export type KnownCategoryName = keyof typeof CATEGORY_SLUG_BY_NAME;
export type CategorySlug = (typeof CATEGORY_SLUG_BY_NAME)[KnownCategoryName];

export const CATEGORY_NAME_BY_SLUG: Record<CategorySlug, KnownCategoryName> = {
  'dugun': 'Düğün',
  'nikah': 'Nikah',
  'baby-shower': 'Baby Shower',
  'dogum-gunu': 'Doğum Günü',
  'kisiye-ozel': 'Kişiye Özel',
};

export function getCategorySlug(category: string): CategorySlug | null {
  if (category in CATEGORY_SLUG_BY_NAME) {
    return CATEGORY_SLUG_BY_NAME[category as KnownCategoryName];
  }
  return null;
}

export function getCategoryNameFromSlug(slug: string | null | undefined): KnownCategoryName | null {
  if (typeof slug !== 'string') return null;
  const lower = slug.toLowerCase();
  if (lower in CATEGORY_NAME_BY_SLUG) {
    return CATEGORY_NAME_BY_SLUG[lower as CategorySlug];
  }
  return null;
}
