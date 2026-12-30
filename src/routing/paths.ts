import {
  DEFAULT_LOCALE,
  getCategoryNameFromSlug,
  getCategorySlug,
  normalizeLocale,
  type UiLocale,
} from './locales.ts';

/**
 * Preserved legacy short-link path pattern (root-level, no locale prefix).
 */
export const SHORT_INVITATION_PATH_RE = /^\/d\/([a-z0-9]{6,10})\/?$/i;

/**
 * Reserved route segments planned for future stages.
 * Not mounted yet; requests to these routes return 404 until implemented.
 */
export const RESERVED_FUTURE_SEGMENTS = [
  'pricing',
  'auth',
  'dashboard',
  'projects',
  'business',
  'admin',
  'help',
  'legal',
] as const;

export interface ParsedLocalePath {
  locale: UiLocale | null;
  rawFirstSegment: string | null;
  restSegments: string[];
}

export function splitPathname(pathname: string): string[] {
  return pathname.split('/').filter((segment) => segment.length > 0);
}

export function parseLocaleFromPathname(pathname: string): ParsedLocalePath {
  const segments = splitPathname(pathname);
  if (segments.length === 0) {
    return { locale: null, rawFirstSegment: null, restSegments: [] };
  }
  const first = segments[0];
  const locale = normalizeLocale(first);
  return {
    locale,
    rawFirstSegment: first,
    restSegments: locale ? segments.slice(1) : segments,
  };
}

export function buildLocalePath(locale: UiLocale, subpath = ''): string {
  const cleaned = subpath.replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${locale}/${cleaned}` : `/${locale}`;
}

export function buildTemplatesPath(locale: UiLocale): string {
  return `/${locale}/templates`;
}

export function buildCategoryPath(locale: UiLocale, categoryNameOrSlug: string): string {
  const slug = getCategorySlug(categoryNameOrSlug) ?? categoryNameOrSlug.toLowerCase();
  return `/${locale}/category/${slug}`;
}

export function buildTemplatePreviewPath(locale: UiLocale, templateId: string): string {
  return `/${locale}/templates/${encodeURIComponent(templateId)}`;
}

export const AUTH_CALLBACK_PATH = '/auth/callback';
export const AUTH_RESET_PASSWORD_PATH = '/auth/reset-password';

const AUTH_PAGE_SEGMENTS = new Set(['login', 'signup', 'account']);

export function buildAuthLoginPath(locale: UiLocale): string {
  return `/${locale}/auth/login`;
}

export function buildAuthSignupPath(locale: UiLocale): string {
  return `/${locale}/auth/signup`;
}

export function buildAuthAccountPath(locale: UiLocale): string {
  return `/${locale}/auth/account`;
}

/**
 * Identifies authentication routes (both root-level callback/reset/redirect paths
 * and locale-prefixed auth pages) so server headers and PWA rules can prevent caching
 * and strip referrers.
 */
export function isAuthPathname(pathname: string): boolean {
  const normalizedPath = pathname.split('?')[0].split('#')[0];
  if (normalizedPath === '/auth' || normalizedPath.startsWith('/auth/')) {
    return true;
  }
  const { locale, restSegments } = parseLocaleFromPathname(normalizedPath);
  return Boolean(locale && restSegments[0] === 'auth');
}

export function buildStudioPath(locale: UiLocale, templateId: string): string {
  return `/${locale}/studio/${encodeURIComponent(templateId)}`;
}

/**
 * Replaces the URL locale prefix while keeping the current sub-path, query string, and hash
 * for valid localized routes (and root paths).
 * When invoked from an invalid-locale 404 pathname (no valid locale prefix and non-empty segments),
 * returns the clean target locale home path without carrying invalid segments, query, or hash.
 * Does not alter invitation drafts, custom audio, invitationLocale, or marketCode.
 */
export function switchPathLocale(
  pathname: string,
  targetLocale: UiLocale,
  search = '',
  hash = ''
): string {
  const parsed = parseLocaleFromPathname(pathname);
  if (!parsed.locale) {
    if (parsed.restSegments.length === 0) {
      return `${buildLocalePath(targetLocale)}${search}${hash}`;
    }
    return buildLocalePath(targetLocale);
  }
  const rest = parsed.restSegments.join('/');
  const base = buildLocalePath(targetLocale, rest);
  return `${base}${search}${hash}`;
}

/**
 * Single source of truth for deciding whether a pathname matches an active route.
 * Used by Express to emit accurate HTTP 200 vs HTTP 404 responses for page requests.
 */
export function isActiveAppRoute(
  pathname: string,
  validTemplateIds: ReadonlySet<string>
): boolean {
  const normalizedPath = pathname.split('?')[0].split('#')[0];
  if (normalizedPath === '/' || normalizedPath === '') {
    return true;
  }
  if (SHORT_INVITATION_PATH_RE.test(normalizedPath)) {
    return true;
  }

  const trimmedPath =
    normalizedPath.length > 1 && normalizedPath.endsWith('/')
      ? normalizedPath.slice(0, -1)
      : normalizedPath;

  if (trimmedPath === AUTH_CALLBACK_PATH || trimmedPath === AUTH_RESET_PASSWORD_PATH) {
    return true;
  }

  if (
    trimmedPath === '/auth/login' ||
    trimmedPath === '/auth/signup' ||
    trimmedPath === '/auth/account'
  ) {
    return true;
  }

  const { locale, restSegments } = parseLocaleFromPathname(normalizedPath);
  if (!locale) {
    return false;
  }

  if (restSegments.length === 0) {
    return true;
  }

  if (restSegments.length === 1 && restSegments[0] === 'templates') {
    return true;
  }

  if (
    restSegments.length === 2 &&
    restSegments[0] === 'auth' &&
    AUTH_PAGE_SEGMENTS.has(restSegments[1])
  ) {
    return true;
  }

  if (restSegments.length === 2 && restSegments[0] === 'category') {
    return getCategoryNameFromSlug(restSegments[1]) !== null;
  }

  if (
    restSegments.length === 2 &&
    (restSegments[0] === 'templates' || restSegments[0] === 'studio')
  ) {
    let decodedId = restSegments[1];
    try {
      decodedId = decodeURIComponent(restSegments[1]);
    } catch {
      return false;
    }
    return validTemplateIds.has(decodedId);
  }

  return false;
}

export function getSafeLocaleFallback(pathname: string): UiLocale {
  return parseLocaleFromPathname(pathname).locale ?? DEFAULT_LOCALE;
}
