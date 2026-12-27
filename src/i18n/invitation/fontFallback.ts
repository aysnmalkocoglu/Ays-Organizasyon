import {
  FONT_OPTIONS,
  type FontCategoryId,
  type FontOption,
  type InvitationFontId,
} from '../../types/invitation';
import { getInvitationDir, resolveInvitationLocale } from './index';
import type { InvitationDirection, InvitationLocale } from './types';

export type InvitationFontCategory = Exclude<FontCategoryId, 'all'>;

export interface InvitationFontCapability {
  id: InvitationFontId;
  familyName: string;
  category: InvitationFontCategory;
  originalCssFamily: string;
  /**
   * Subsets declared by the Google Fonts stylesheet referenced in index.html
   * (CSS unicode-range declarations, distinct from local WOFF2 binary cmap checks).
   */
  googleFontsDeclaredSubsets: readonly string[];
  /** True only when core Cyrillic (U+0400-045F) is declared in Google Fonts CSS. */
  hasDeclaredCyrillicCore: boolean;
  /** True only when Arabic (U+0600-06FF) is declared in Google Fonts CSS. */
  hasDeclaredArabic: boolean;
}

export interface DetectedTextScripts {
  hasArabic: boolean;
  hasCyrillic: boolean;
  hasLatin: boolean;
  isMixed: boolean;
}

export interface ResolveInvitationFontOptions {
  locale?: unknown;
  text?: string;
  /**
   * When true (for container CSS variables where user text script is dynamic),
   * appends both Arabic and Cyrillic fallbacks after the primary font so
   * character-level fallback works automatically without changing Latin rendering.
   */
  includeAllScriptFallbacks?: boolean;
}

export interface ResolvedInvitationFontContext {
  fontId: InvitationFontId;
  category: InvitationFontCategory;
  locale: InvitationLocale;
  textDir: InvitationDirection;
  isRtl: boolean;
  originalCssFamily: string;
  resolvedCssFamily: string;
  sansCssFamily: string;
  serifCssFamily: string;
  appliedArabicFallback: boolean;
  appliedCyrillicFallback: boolean;
}

export const INVITATION_ARABIC_FALLBACK_FONT = '"IBM Plex Sans Arabic"';
export const INVITATION_CYRILLIC_SERIF_FALLBACK_FONT = '"Cormorant Garamond"';
export const INVITATION_CYRILLIC_SANS_FALLBACK_FONT = '"Manrope"';

const DEFAULT_INVITATION_SANS_BASE = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
const DEFAULT_INVITATION_SERIF_BASE = '"Cormorant Garamond", Georgia, "Times New Roman", serif';

/**
 * Exact capability registry for all 18 existing invitation fonts.
 * Verified against `index.html` Google Fonts CSS subset declarations.
 * Local WOFF2 binary cmap verification applies strictly to self-hosted
 * `IBM Plex Sans Arabic` (Arabic) and `Manrope` (Cyrillic + Cyrillic-ext + Basic Latin).
 */
export const INVITATION_FONT_CAPABILITIES: Record<InvitationFontId, InvitationFontCapability> = {
  cormorant: {
    id: 'cormorant',
    familyName: 'Cormorant Garamond',
    category: 'serif',
    originalCssFamily: '"Cormorant Garamond", Georgia, serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  playfair: {
    id: 'playfair',
    familyName: 'Playfair Display',
    category: 'serif',
    originalCssFamily: '"Playfair Display", Georgia, serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  lora: {
    id: 'lora',
    familyName: 'Lora',
    category: 'serif',
    originalCssFamily: '"Lora", Georgia, serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'math', 'symbols', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  'eb-garamond': {
    id: 'eb-garamond',
    familyName: 'EB Garamond',
    category: 'serif',
    originalCssFamily: '"EB Garamond", Georgia, serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'cyrillic-ext', 'greek', 'greek-ext', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  'bodoni-moda': {
    id: 'bodoni-moda',
    familyName: 'Bodoni Moda',
    category: 'serif',
    originalCssFamily: '"Bodoni Moda", Georgia, serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext', 'math', 'symbols'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  'libre-baskerville': {
    id: 'libre-baskerville',
    familyName: 'Libre Baskerville',
    category: 'serif',
    originalCssFamily: '"Libre Baskerville", Georgia, serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  'great-vibes': {
    id: 'great-vibes',
    familyName: 'Great Vibes',
    category: 'script',
    originalCssFamily: '"Great Vibes", "Cormorant Garamond", cursive',
    googleFontsDeclaredSubsets: ['cyrillic', 'cyrillic-ext', 'greek-ext', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  'alex-brush': {
    id: 'alex-brush',
    familyName: 'Alex Brush',
    category: 'script',
    originalCssFamily: '"Alex Brush", "Cormorant Garamond", cursive',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  parisienne: {
    id: 'parisienne',
    familyName: 'Parisienne',
    category: 'script',
    originalCssFamily: '"Parisienne", "Cormorant Garamond", cursive',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  allura: {
    id: 'allura',
    familyName: 'Allura',
    category: 'script',
    originalCssFamily: '"Allura", "Cormorant Garamond", cursive',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  sacramento: {
    id: 'sacramento',
    familyName: 'Sacramento',
    category: 'script',
    originalCssFamily: '"Sacramento", "Cormorant Garamond", cursive',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  jakarta: {
    id: 'jakarta',
    familyName: 'Plus Jakarta Sans',
    category: 'sans',
    originalCssFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    googleFontsDeclaredSubsets: ['cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  'dm-sans': {
    id: 'dm-sans',
    familyName: 'DM Sans',
    category: 'sans',
    originalCssFamily: '"DM Sans", system-ui, sans-serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  montserrat: {
    id: 'montserrat',
    familyName: 'Montserrat',
    category: 'sans',
    originalCssFamily: '"Montserrat", system-ui, sans-serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
  outfit: {
    id: 'outfit',
    familyName: 'Outfit',
    category: 'sans',
    originalCssFamily: '"Outfit", system-ui, sans-serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  cinzel: {
    id: 'cinzel',
    familyName: 'Cinzel',
    category: 'display',
    originalCssFamily: '"Cinzel", Georgia, serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  marcellus: {
    id: 'marcellus',
    familyName: 'Marcellus',
    category: 'display',
    originalCssFamily: '"Marcellus", Georgia, serif',
    googleFontsDeclaredSubsets: ['latin', 'latin-ext'],
    hasDeclaredCyrillicCore: false,
    hasDeclaredArabic: false,
  },
  'poiret-one': {
    id: 'poiret-one',
    familyName: 'Poiret One',
    category: 'display',
    originalCssFamily: '"Poiret One", Georgia, serif',
    googleFontsDeclaredSubsets: ['cyrillic', 'latin', 'latin-ext'],
    hasDeclaredCyrillicCore: true,
    hasDeclaredArabic: false,
  },
};

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const CYRILLIC_CHAR_RE = /[\u0400-\u052F\u2DE0-\u2DFF\uA640-\uA69F]/;
const LATIN_CHAR_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;

const GENERIC_OR_SYSTEM_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'cursive',
  'monospace',
  'system-ui',
  '-apple-system',
  'georgia',
  '"times new roman"',
  'times new roman',
]);

export function hasArabicCharacters(text?: string | null): boolean {
  return typeof text === 'string' && ARABIC_CHAR_RE.test(text);
}

export function hasCyrillicCharacters(text?: string | null): boolean {
  return typeof text === 'string' && CYRILLIC_CHAR_RE.test(text);
}

export function hasLatinCharacters(text?: string | null): boolean {
  return typeof text === 'string' && LATIN_CHAR_RE.test(text);
}

export function detectTextScripts(text?: string | null): DetectedTextScripts {
  const hasArabic = hasArabicCharacters(text);
  const hasCyrillic = hasCyrillicCharacters(text);
  const hasLatin = hasLatinCharacters(text);
  const scriptCount = Number(hasArabic) + Number(hasCyrillic) + Number(hasLatin);
  return {
    hasArabic,
    hasCyrillic,
    hasLatin,
    isMixed: scriptCount > 1,
  };
}

/**
 * Resolves any untrusted font id to a valid InvitationFontId without mutating caller data.
 */
export function resolveInvitationFontOption(fontId?: unknown): FontOption {
  if (typeof fontId === 'string') {
    const found = FONT_OPTIONS.find((f) => f.id === fontId);
    if (found) return found;
  }
  return FONT_OPTIONS[0];
}

export function getInvitationFontCapability(fontId?: unknown): InvitationFontCapability {
  const option = resolveInvitationFontOption(fontId);
  return INVITATION_FONT_CAPABILITIES[option.id];
}

function splitCssFontStack(cssFamily: string): { head: string[]; tail: string[] } {
  const tokens = cssFamily
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  const splitIdx = tokens.findIndex((token) =>
    GENERIC_OR_SYSTEM_FAMILIES.has(token.toLowerCase())
  );

  if (splitIdx === -1) {
    return { head: tokens, tail: [] };
  }
  return {
    head: tokens.slice(0, splitIdx),
    tail: tokens.slice(splitIdx),
  };
}

function appendUnique(list: string[], token: string): void {
  const target = token.trim().toLowerCase();
  if (!list.some((existing) => existing.trim().toLowerCase() === target)) {
    list.push(token);
  }
}

/**
 * Pure display-layer CSS font-family resolver for invitation surfaces.
 *
 * Rules:
 * - Always keeps the user's chosen original invitation font FIRST.
 * - Never mutates `InvitationData.fontFamily`.
 * - For Arabic locale or text containing Arabic characters, appends
 *   `"IBM Plex Sans Arabic"` (whose local WOFF2 unicode-range is strictly Arabic,
 *   so Latin and Cyrillic glyphs are never hijacked).
 * - For Russian locale or text containing Cyrillic characters, preserves serif/sans
 *   character by inserting `"Cormorant Garamond"` for serif/display fonts lacking core
 *   Cyrillic, and `"Manrope"` (locally self-hosted verified Cyrillic WOFF2) for sans
 *   and offline resilience.
 * - Returns the exact original `cssFamily` untouched for pure Latin invitations.
 */
export function resolveInvitationFontFamily(
  fontId?: InvitationFontId | string,
  options: ResolveInvitationFontOptions = {}
): string {
  const option = resolveInvitationFontOption(fontId);
  const capability = INVITATION_FONT_CAPABILITIES[option.id];
  const locale = resolveInvitationLocale(options.locale);
  const scripts = detectTextScripts(options.text);

  const needsArabic =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ar' || scripts.hasArabic;
  const needsCyrillic =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ru' || scripts.hasCyrillic;

  if (!needsArabic && !needsCyrillic) {
    return option.cssFamily;
  }

  const { head, tail } = splitCssFontStack(option.cssFamily);
  const stack = [...head];

  if (needsCyrillic) {
    if (capability.category === 'serif' || capability.category === 'display') {
      if (!capability.hasDeclaredCyrillicCore) {
        appendUnique(stack, INVITATION_CYRILLIC_SERIF_FALLBACK_FONT);
      }
      appendUnique(stack, INVITATION_CYRILLIC_SANS_FALLBACK_FONT);
    } else if (capability.category === 'script') {
      // Script fonts already include "Cormorant Garamond" in head; ensure local offline Cyrillic fallback after it.
      appendUnique(stack, INVITATION_CYRILLIC_SERIF_FALLBACK_FONT);
      appendUnique(stack, INVITATION_CYRILLIC_SANS_FALLBACK_FONT);
    } else {
      // Sans fonts: keep primary sans first so Latin/Turkish stay in primary font, fallback Cyrillic to Manrope.
      appendUnique(stack, INVITATION_CYRILLIC_SANS_FALLBACK_FONT);
    }
  }

  if (needsArabic) {
    appendUnique(stack, INVITATION_ARABIC_FALLBACK_FONT);
  }

  for (const genericToken of tail) {
    appendUnique(stack, genericToken);
  }

  return stack.join(', ');
}

/**
 * Resolves container-level invitation sans and serif CSS font stacks
 * independent of global UI `html[lang]` rules.
 */
export function resolveInvitationBaseFonts(
  options: ResolveInvitationFontOptions = {}
): { sans: string; serif: string } {
  const locale = resolveInvitationLocale(options.locale);
  const scripts = detectTextScripts(options.text);
  const needsArabic =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ar' || scripts.hasArabic;
  const needsCyrillic =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ru' || scripts.hasCyrillic;

  if (!needsArabic && !needsCyrillic) {
    return {
      sans: DEFAULT_INVITATION_SANS_BASE,
      serif: DEFAULT_INVITATION_SERIF_BASE,
    };
  }

  const sansParts = splitCssFontStack(DEFAULT_INVITATION_SANS_BASE);
  const sansStack = [...sansParts.head];
  if (needsCyrillic) appendUnique(sansStack, INVITATION_CYRILLIC_SANS_FALLBACK_FONT);
  if (needsArabic) appendUnique(sansStack, INVITATION_ARABIC_FALLBACK_FONT);
  for (const t of sansParts.tail) appendUnique(sansStack, t);

  const serifParts = splitCssFontStack(DEFAULT_INVITATION_SERIF_BASE);
  const serifStack = [...serifParts.head];
  if (needsCyrillic) appendUnique(serifStack, INVITATION_CYRILLIC_SANS_FALLBACK_FONT);
  if (needsArabic) appendUnique(serifStack, INVITATION_ARABIC_FALLBACK_FONT);
  for (const t of serifParts.tail) appendUnique(serifStack, t);

  return {
    sans: sansStack.join(', '),
    serif: serifStack.join(', '),
  };
}

/**
 * Returns full display-layer font and text-direction metadata for an invitation surface.
 */
export function resolveInvitationFontContext(
  fontId?: InvitationFontId | string,
  options: ResolveInvitationFontOptions = {}
): ResolvedInvitationFontContext {
  const option = resolveInvitationFontOption(fontId);
  const locale = resolveInvitationLocale(options.locale);
  const textDir = getInvitationDir(locale);
  const scripts = detectTextScripts(options.text);
  const appliedArabicFallback =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ar' || scripts.hasArabic;
  const appliedCyrillicFallback =
    Boolean(options.includeAllScriptFallbacks) || locale === 'ru' || scripts.hasCyrillic;

  const resolvedCssFamily = resolveInvitationFontFamily(option.id, options);
  const baseFonts = resolveInvitationBaseFonts(options);

  return {
    fontId: option.id,
    category: option.category,
    locale,
    textDir,
    isRtl: textDir === 'rtl',
    originalCssFamily: option.cssFamily,
    resolvedCssFamily,
    sansCssFamily: baseFonts.sans,
    serifCssFamily: baseFonts.serif,
    appliedArabicFallback,
    appliedCyrillicFallback,
  };
}

/**
 * Returns true when Arabic typography protection (zero letter-spacing, no uppercase)
 * should be applied to preserve Arabic cursive letter joining.
 * Never disables Latin typography when pure Latin text is provided.
 */
export function shouldApplyArabicTypographyProtection(options: {
  locale?: unknown;
  text?: string | null;
}): boolean {
  if (typeof options.text === 'string' && options.text.trim().length > 0) {
    return hasArabicCharacters(options.text);
  }
  return resolveInvitationLocale(options.locale) === 'ar';
}

/**
 * Determines safe HTML `dir` attribute for user-entered invitation text.
 * Uses `'auto'` when mixed scripts exist or for free-form user names/venues so
 * BiDi ordering respects the string's first strong character without injecting
 * Unicode control characters into real user data.
 */
export function resolveInvitationTextElementDir(
  text: string | undefined | null,
  invitationLocale?: unknown
): 'rtl' | 'ltr' | 'auto' {
  const scripts = detectTextScripts(text);
  if (scripts.isMixed) {
    return 'auto';
  }
  if (scripts.hasArabic) {
    return 'rtl';
  }
  if (scripts.hasLatin || scripts.hasCyrillic) {
    return 'ltr';
  }
  return getInvitationDir(invitationLocale);
}
