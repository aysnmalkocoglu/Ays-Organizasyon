import { LOCALE_META, normalizeLocale } from '../../routing/locales';
import { arInvitationCopy } from './locales/ar';
import { deInvitationCopy } from './locales/de';
import { enInvitationCopy } from './locales/en';
import { esInvitationCopy } from './locales/es';
import { itInvitationCopy } from './locales/it';
import { ruInvitationCopy } from './locales/ru';
import { trInvitationCopy } from './locales/tr';
import {
  DEFAULT_INVITATION_LOCALE,
  INVITATION_LOCALES,
  type InvitationDictionary,
  type InvitationDirection,
  type InvitationEventTypeKey,
  type InvitationLocale,
  type PluralCategory,
  type PluralForms,
} from './types';

export {
  DEFAULT_INVITATION_LOCALE,
  INVITATION_LOCALES,
  type InvitationDictionary,
  type InvitationDirection,
  type InvitationEventTypeKey,
  type InvitationLocale,
  type PluralCategory,
  type PluralForms,
};

/**
 * Complete, synchronous, strongly-typed dictionary map for all seven
 * independent invitation locales. Never reads or mutates global i18next state.
 */
export const INVITATION_DICTIONARIES: Record<InvitationLocale, InvitationDictionary> = {
  tr: trInvitationCopy,
  en: enInvitationCopy,
  de: deInvitationCopy,
  es: esInvitationCopy,
  it: itInvitationCopy,
  ar: arInvitationCopy,
  ru: ruInvitationCopy,
};

const pluralRulesCache = new Map<InvitationLocale, Intl.PluralRules>();

function getPluralRules(locale: InvitationLocale): Intl.PluralRules {
  let cached = pluralRulesCache.get(locale);
  if (!cached) {
    cached = new Intl.PluralRules(locale);
    pluralRulesCache.set(locale, cached);
  }
  return cached;
}

/**
 * Resolves any untrusted or optional invitation locale input to a supported
 * InvitationLocale, always falling back to 'tr' when missing or unsupported.
 */
export function resolveInvitationLocale(value: unknown): InvitationLocale {
  if (typeof value !== 'string') {
    return DEFAULT_INVITATION_LOCALE;
  }
  const normalized = normalizeLocale(value.trim());
  return normalized ?? DEFAULT_INVITATION_LOCALE;
}

/**
 * Returns the invitation system dictionary for the given locale without
 * touching global i18next state. Safe to call from React and non-React modules
 * and across multiple locales simultaneously on the same screen.
 */
export function getInvitationCopy(locale?: unknown): InvitationDictionary {
  return INVITATION_DICTIONARIES[resolveInvitationLocale(locale)];
}

/**
 * Returns true if the resolved invitation locale is right-to-left (Arabic).
 */
export function isInvitationRtl(locale?: unknown): boolean {
  const resolved = resolveInvitationLocale(locale);
  return LOCALE_META[resolved].dir === 'rtl';
}

/**
 * Returns the text direction ('rtl' | 'ltr') for the resolved invitation locale.
 */
export function getInvitationDir(locale?: unknown): InvitationDirection {
  const resolved = resolveInvitationLocale(locale);
  return LOCALE_META[resolved].dir;
}

/**
 * Resolves only the display label for an internal canonical eventType value
 * (e.g. 'Düğün', 'Nikah', 'Doğum Günü') in the requested invitation locale,
 * leaving custom or unknown values untouched as a safe fallback.
 */
export function getLocalizedInvitationEventType(
  eventType: string,
  locale?: unknown
): string {
  const copy = getInvitationCopy(locale);
  if (Object.prototype.hasOwnProperty.call(copy.eventTypes, eventType)) {
    return copy.eventTypes[eventType as InvitationEventTypeKey];
  }
  return eventType;
}

/**
 * Pure interpolation helper for dictionary templates using `{{key}}` tokens.
 */
export function formatInvitationMessage(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    if (Object.prototype.hasOwnProperty.call(params, key)) {
      return String(params[key]);
    }
    return match;
  });
}

/**
 * Selects the appropriate CLDR plural form via Intl.PluralRules for the
 * given invitation locale and interpolates `{{count}}`.
 */
export function formatInvitationPlural(
  forms: PluralForms,
  count: number,
  locale?: unknown
): string {
  const resolved = resolveInvitationLocale(locale);
  const category = getPluralRules(resolved).select(count);
  const pattern = forms[category] ?? forms.other;
  return formatInvitationMessage(pattern, { count });
}

export * from './dateParser';
export * from './timeZone';
export * from './formatters';
export * from './fontFallback';
export * from './sampleContent';
export * from './presetMessages';


