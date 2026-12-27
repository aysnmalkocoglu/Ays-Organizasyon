import React, { createContext, useContext, useMemo } from 'react';
import {
  getInvitationDir,
  resolveInvitationFontContext,
  resolveInvitationLocale,
  resolveInvitationTextElementDir,
  shouldApplyArabicTypographyProtection,
  type InvitationDirection,
  type InvitationLocale,
  type ResolvedInvitationFontContext,
} from '../i18n/invitation';
import type { TextDirection } from '../routing/locales';
import type { InvitationFontId } from '../types/invitation';
import { renderBidiText } from '../utils/bidi';

export interface InvitationCanvasBoundaryProps {
  children: React.ReactNode;
  className?: string;
  /**
   * Physical container direction. Defaults to `'ltr'` so envelopes, folds,
   * curtains, transitions, coordinates, and top-right controls are never mirrored.
   * Text direction for Arabic invitations is carried independently via
   * `invitationLocale`, `data-invitation-text-dir`, `InvitationCanvasContext`,
   * and local text-layer components (`InvitationText`).
   */
  dir?: TextDirection;
  invitationLocale?: InvitationLocale;
  fontFamily?: InvitationFontId;
  textSample?: string;
  as?: 'div' | 'span';
  asContents?: boolean;
  style?: React.CSSProperties;
}

const DEFAULT_CANVAS_CONTEXT: ResolvedInvitationFontContext = resolveInvitationFontContext(
  undefined,
  { locale: 'tr', includeAllScriptFallbacks: true }
);

const InvitationCanvasContext =
  createContext<ResolvedInvitationFontContext>(DEFAULT_CANVAS_CONTEXT);

export function useInvitationCanvasContext(): ResolvedInvitationFontContext {
  return useContext(InvitationCanvasContext);
}

/**
 * Font and direction isolation boundary for invitation preview and canvas surfaces.
 *
 * Architectural separation:
 * - Physical canvas geometry stays LTR (`dir="ltr"` by default) so animations,
 *   transforms, envelopes, and coordinates remain identical across all 7 languages.
 * - Independent invitation language (`lang`, `data-invitation-locale`) and text
 *   direction (`data-invitation-text-dir="rtl" | "ltr"`) are decoupled from global
 *   `<html>` UI `lang`/`dir`.
 * - Display-layer CSS font variables include script-aware fallbacks without mutating
 *   `InvitationData.fontFamily` or creating new stacking/overflow contexts.
 */
export const InvitationCanvasBoundary: React.FC<InvitationCanvasBoundaryProps> = ({
  children,
  className = '',
  dir = 'ltr',
  invitationLocale,
  fontFamily,
  textSample,
  as = 'div',
  asContents = false,
  style,
}) => {
  const resolvedLocale = resolveInvitationLocale(invitationLocale);
  const textDir: InvitationDirection = getInvitationDir(resolvedLocale);

  const fontContext = useMemo(
    () =>
      resolveInvitationFontContext(fontFamily, {
        locale: resolvedLocale,
        text: textSample,
        includeAllScriptFallbacks: true,
      }),
    [fontFamily, resolvedLocale, textSample]
  );

  const classes = [
    'invitation-canvas-font-boundary',
    asContents ? 'contents' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const boundaryStyle = useMemo(
    () =>
      ({
        ...style,
        '--invitation-boundary-sans': fontContext.sansCssFamily,
        '--invitation-boundary-serif': fontContext.serifCssFamily,
        '--invitation-resolved-font': fontContext.resolvedCssFamily,
      }) as React.CSSProperties,
    [style, fontContext.sansCssFamily, fontContext.serifCssFamily, fontContext.resolvedCssFamily]
  );

  const Tag = as;

  return (
    <InvitationCanvasContext.Provider value={fontContext}>
      <Tag
        dir={dir}
        lang={resolvedLocale}
        data-invitation-locale={resolvedLocale}
        data-invitation-text-dir={textDir}
        data-invitation-font={fontFamily}
        className={classes}
        style={boundaryStyle}
      >
        {children}
      </Tag>
    </InvitationCanvasContext.Provider>
  );
};

export interface InvitationTextProps {
  text: string;
  invitationLocale?: InvitationLocale;
  /**
   * `'auto'` isolates user-entered names, venues, and mixed-script copy by first
   * strong character; `'locale'` follows the invitation locale direction;
   * `'ltr'` or `'rtl'` forces local text direction.
   */
  dirMode?: 'auto' | 'locale' | 'ltr' | 'rtl';
  /** When true, wraps embedded LTR tokens (URL, phone, time, filename) in <bdi dir="ltr">. */
  isolateLtrTokens?: boolean;
  as?: 'bdi' | 'span';
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Reusable local text-layer component for invitation text inside a physical LTR canvas.
 * - Isolates BiDi direction without injecting hidden Unicode control characters.
 * - Protects Arabic cursive letter joining (removes letter-spacing/uppercase) ONLY
 *   when Arabic characters are present, leaving pure Latin typography untouched.
 */
export const InvitationText: React.FC<InvitationTextProps> = ({
  text,
  invitationLocale,
  dirMode = 'auto',
  isolateLtrTokens = false,
  as = 'bdi',
  className = '',
  style,
}) => {
  const ctx = useInvitationCanvasContext();
  const resolvedLocale =
    invitationLocale !== undefined ? resolveInvitationLocale(invitationLocale) : ctx.locale;

  const computedDir: 'rtl' | 'ltr' | 'auto' =
    dirMode === 'ltr' || dirMode === 'rtl'
      ? dirMode
      : dirMode === 'locale'
        ? getInvitationDir(resolvedLocale)
        : resolveInvitationTextElementDir(text, resolvedLocale);

  const protectArabic = shouldApplyArabicTypographyProtection({
    locale: resolvedLocale,
    text,
  });

  const classes = [
    computedDir === 'rtl' ? 'invitation-rtl-text' : 'invitation-bidi-isolate',
    protectArabic ? 'invitation-arabic-typography' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const Tag = as;

  return (
    <Tag dir={computedDir} lang={resolvedLocale} className={classes} style={style}>
      {isolateLtrTokens ? renderBidiText(text) : text}
    </Tag>
  );
};

export interface InvitationLtrTokenProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Visual LTR isolation for technical invitation tokens (phones, URLs, IDs, dates,
 * times, filenames) without mutating underlying text values.
 */
export const InvitationLtrToken: React.FC<InvitationLtrTokenProps> = ({
  children,
  className,
}) => (
  <bdi dir="ltr" className={className}>
    {children}
  </bdi>
);
