import {
  detectTextScripts,
  getInvitationCopy,
  getInvitationDir,
  getLocalizedInvitationEventType,
  hasArabicCharacters,
  INVITATION_ARABIC_FALLBACK_FONT,
  INVITATION_CYRILLIC_SANS_FALLBACK_FONT,
  INVITATION_CYRILLIC_SERIF_FALLBACK_FONT,
  resolveDisplayDate,
  resolveDisplayTime,
  resolveInvitationBaseFonts,
  resolveInvitationFontFamily,
  resolveInvitationFontOption,
  resolveInvitationLocale,
  shouldApplyArabicTypographyProtection,
  type InvitationDirection,
  type InvitationEventTypeKey,
  type InvitationLocale,
} from '../i18n/invitation';
import {
  extractMonogram,
  getReadableAccent,
  isDarkColor,
  isScriptFont,
  type InvitationData,
  type TemplateDefinition,
} from '../types/invitation';

const CANVAS_W = 1080;
const CANVAS_H = 1920;
const FONT_LOAD_TIMEOUT_MS = 2500;

export type ExportImageErrorCode = 'canvasUnsupported' | 'pngEncodeFailed';

const EXPORT_IMAGE_ERROR_MESSAGES: Record<ExportImageErrorCode, string> = {
  canvasUnsupported: 'Görsel oluşturulamadı.',
  pngEncodeFailed: 'PNG dosyası oluşturulamadı.',
};

export class ExportImageError extends Error {
  readonly code: ExportImageErrorCode;

  constructor(code: ExportImageErrorCode, message?: string) {
    super(message ?? EXPORT_IMAGE_ERROR_MESSAGES[code]);
    this.name = 'ExportImageError';
    this.code = code;
  }
}

const CINEMA_TEMPLATE_IDS = new Set([
  'bosphorus-cinema-wedding',
  'villa-candlelight-wedding',
  'starry-lantern-wedding',
  'cinema-gala-birthday',
  'custom-cinema-shimmer',
]);

const UPPERCASE_LOCALE_TAG: Record<InvitationLocale, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  ar: 'ar',
  ru: 'ru-RU',
};

const LRI = '\u2066';
const RLI = '\u2067';
const PDI = '\u2069';

const STRONG_ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const STRONG_LTR_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u0400-\u052F]/;
const LTR_EMBEDDED_RUN_RE =
  /(?:\+?\d[\d\s().:/-]{2,}\d|[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u0400-\u052F]+(?:[\s'’&-]+[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u0400-\u052F0-9]+)*)/g;
const ARABIC_EMBEDDED_RUN_RE =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;

export interface CanvasFontLoadDescriptor {
  font: string;
  sample: string;
}

export interface PreparedCanvasTextBlock {
  text: string;
  canvasText: string;
  direction: InvitationDirection;
  fontFamily: string;
  protectArabic: boolean;
}

export interface PreparedInvitationPngContent {
  locale: InvitationLocale;
  baseDirection: InvitationDirection;
  isRtl: boolean;
  eventTypeLabel: string;
  heading: PreparedCanvasTextBlock & {
    useTrackedDrawing: boolean;
    trackingPx: number;
  };
  monogram: PreparedCanvasTextBlock;
  names: PreparedCanvasTextBlock & {
    cinemaFontSize: number;
    paperFontSize: number;
  };
  subtitle: PreparedCanvasTextBlock;
  monthYear: PreparedCanvasTextBlock;
  day: PreparedCanvasTextBlock;
  time: PreparedCanvasTextBlock;
  venue: PreparedCanvasTextBlock;
  fontLoadDescriptors: CanvasFontLoadDescriptor[];
}

/**
 * Resolves the Canvas `ctx.direction` for an individual text block without
 * ever mirroring the physical PNG layout or mutating caller data.
 */
export function resolveCanvasTextDirection(
  text: string,
  invitationLocale?: unknown
): InvitationDirection {
  const baseDir = getInvitationDir(invitationLocale);
  const scripts = detectTextScripts(text);

  if (scripts.hasArabic && !scripts.hasLatin && !scripts.hasCyrillic) {
    return 'rtl';
  }
  if ((scripts.hasLatin || scripts.hasCyrillic) && !scripts.hasArabic) {
    return 'ltr';
  }
  if (scripts.isMixed) {
    for (const ch of text) {
      if (STRONG_ARABIC_RE.test(ch)) return 'rtl';
      if (STRONG_LTR_RE.test(ch)) return 'ltr';
    }
  }
  return baseDir;
}

/**
 * Applies display-only Unicode Bidirectional Isolate characters (LRI/RLI/PDI)
 * strictly for Canvas rendering of mixed-script strings or RTL strings with
 * phone numbers / times / ISO dates, leaving pure LTR text untouched and NEVER
 * mutating `InvitationData`.
 */
export function formatTextForCanvasBidi(
  text: string,
  direction: InvitationDirection
): string {
  if (!text) return '';
  const scripts = detectTextScripts(text);

  if (direction === 'rtl') {
    if (!scripts.hasLatin && !scripts.hasCyrillic && !/\d/.test(text)) {
      return text;
    }
    return text.replace(LTR_EMBEDDED_RUN_RE, (segment) => `${LRI}${segment}${PDI}`);
  }

  if (scripts.hasArabic) {
    return text.replace(ARABIC_EMBEDDED_RUN_RE, (segment) => `${RLI}${segment}${PDI}`);
  }

  return text;
}

function resolveLocalizedHeading(
  eventType: string,
  locale: InvitationLocale
): string {
  const copy = getInvitationCopy(locale);
  if (Object.prototype.hasOwnProperty.call(copy.headings, eventType)) {
    return copy.headings[eventType as InvitationEventTypeKey];
  }
  return copy.headings.default;
}

function buildFontLoadDescriptors(
  fontId: InvitationData['fontFamily'],
  locale: InvitationLocale,
  combinedText: string
): CanvasFontLoadDescriptor[] {
  const option = resolveInvitationFontOption(fontId);
  const primaryQuoted = `"${option.familyName}"`;
  const scripts = detectTextScripts(combinedText);
  const needsArabic = locale === 'ar' || scripts.hasArabic;
  const needsCyrillic = locale === 'ru' || scripts.hasCyrillic;

  const descriptors: CanvasFontLoadDescriptor[] = [
    { font: `400 72px ${primaryQuoted}`, sample: 'Abc 123' },
    { font: `500 40px ${primaryQuoted}`, sample: 'Abc' },
    { font: '400 34px "Plus Jakarta Sans"', sample: 'Abc 123' },
    { font: '500 30px "Plus Jakarta Sans"', sample: 'Abc 123' },
    { font: '600 26px "Plus Jakarta Sans"', sample: 'Abc 123' },
  ];

  if (needsArabic) {
    descriptors.push(
      { font: `400 84px ${INVITATION_ARABIC_FALLBACK_FONT}`, sample: 'ليلى وكريم' },
      { font: `400 36px ${INVITATION_ARABIC_FALLBACK_FONT}`, sample: 'يسرنا دعوتكم' },
      { font: `500 30px ${INVITATION_ARABIC_FALLBACK_FONT}`, sample: 'يونيو 2027' },
      { font: `600 26px ${INVITATION_ARABIC_FALLBACK_FONT}`, sample: 'السبت 19:30' }
    );
  }

  if (needsCyrillic) {
    descriptors.push(
      { font: `400 72px ${INVITATION_CYRILLIC_SERIF_FALLBACK_FONT}`, sample: 'Анна и Дмитрий' },
      { font: `400 36px ${INVITATION_CYRILLIC_SANS_FALLBACK_FONT}`, sample: 'Приглашаем вас' },
      { font: `500 30px ${INVITATION_CYRILLIC_SANS_FALLBACK_FONT}`, sample: 'июня 2027' },
      { font: `600 26px ${INVITATION_CYRILLIC_SANS_FALLBACK_FONT}`, sample: 'Суббота 19:30' }
    );
  }

  return descriptors;
}

/**
 * Pure, UI-locale-independent preparation layer for PNG export.
 * Uses strictly `data.invitationLocale`, independent invitation dictionaries,
 * localized date/time resolvers, and script-aware font fallback stacks without
 * mutating any user field.
 */
export function prepareInvitationPngContent(
  _template: TemplateDefinition,
  data: InvitationData
): PreparedInvitationPngContent {
  const locale = resolveInvitationLocale(data.invitationLocale);
  const baseDirection = getInvitationDir(locale);
  const copy = getInvitationCopy(locale);
  const upperTag = UPPERCASE_LOCALE_TAG[locale];

  const eventTypeLabel = getLocalizedInvitationEventType(data.eventType, locale);
  const rawHeading = resolveLocalizedHeading(data.eventType, locale);
  const headingProtectArabic = shouldApplyArabicTypographyProtection({
    locale,
    text: rawHeading,
  });
  const headingText = headingProtectArabic
    ? rawHeading
    : rawHeading.toLocaleUpperCase(upperTag);

  const namesText = data.names.trim() || copy.common.invitationTitleFallback;
  const monogramText = extractMonogram(data.names, {
    locale,
    fallback: copy.common.monogramFallback,
  });
  const subtitleText = data.subtitle.trim();
  const venueText = data.venue.trim();

  const resolvedDate = resolveDisplayDate({
    date: data.date,
    eventDateIso: data.eventDateIso,
    invitationLocale: locale,
  });
  const dayText = resolvedDate.day || '•';
  const rawMonthYear = resolvedDate.monthYear || resolvedDate.text || data.date.trim();
  const monthYearProtectArabic = shouldApplyArabicTypographyProtection({
    locale,
    text: rawMonthYear,
  });
  const monthYearText = monthYearProtectArabic
    ? rawMonthYear
    : rawMonthYear.toLocaleUpperCase(upperTag);

  const resolvedTime = resolveDisplayTime({
    time: data.time,
    eventTime24: data.eventTime24,
    invitationLocale: locale,
  });
  const timeText = resolvedTime.text || data.time.trim();

  const makeBlock = (
    text: string,
    role: 'display' | 'sans',
    forcedDir?: InvitationDirection
  ): PreparedCanvasTextBlock => {
    const direction = forcedDir ?? resolveCanvasTextDirection(text, locale);
    const protectArabic = shouldApplyArabicTypographyProtection({ locale, text });
    const fontFamily =
      role === 'display'
        ? resolveInvitationFontFamily(data.fontFamily, { locale, text })
        : resolveInvitationBaseFonts({ locale, text }).sans;
    return {
      text,
      canvasText: formatTextForCanvasBidi(text, direction),
      direction,
      fontFamily,
      protectArabic,
    };
  };

  const headingBlock = makeBlock(headingText, 'sans', baseDirection);
  const monogramBlock = makeBlock(monogramText, 'display');
  const namesBlock = makeBlock(namesText, 'display');
  const subtitleBlock = makeBlock(subtitleText, 'sans');
  const monthYearBlock = makeBlock(monthYearText, 'sans');
  const dayBlock = makeBlock(dayText, 'display', 'ltr');
  const timeBlock = makeBlock(timeText, 'sans');
  const venueBlock = makeBlock(venueText, 'sans');

  const namesHasArabic = hasArabicCharacters(namesText);
  const scriptSelected = isScriptFont(data.fontFamily);
  const cinemaFontSize = namesHasArabic ? 92 : scriptSelected ? 128 : 108;
  const paperFontSize = namesHasArabic ? 86 : scriptSelected ? 122 : 98;

  const combinedText = [
    headingText,
    namesText,
    subtitleText,
    monthYearText,
    dayText,
    timeText,
    venueText,
  ].join(' ');

  return {
    locale,
    baseDirection,
    isRtl: baseDirection === 'rtl',
    eventTypeLabel,
    heading: {
      ...headingBlock,
      useTrackedDrawing: !headingProtectArabic && !hasArabicCharacters(headingText),
      trackingPx: headingProtectArabic ? 0 : 6,
    },
    monogram: monogramBlock,
    names: {
      ...namesBlock,
      cinemaFontSize,
      paperFontSize,
    },
    subtitle: subtitleBlock,
    monthYear: monthYearBlock,
    day: dayBlock,
    time: timeBlock,
    venue: venueBlock,
    fontLoadDescriptors: buildFontLoadDescriptors(data.fontFamily, locale, combinedText),
  };
}

async function ensureCanvasFontsLoaded(
  descriptors: readonly CanvasFontLoadDescriptor[]
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const fontSet = document.fonts;

  const timeoutPromise = new Promise<void>((resolve) => {
    window.setTimeout(resolve, FONT_LOAD_TIMEOUT_MS);
  });

  const loadPromise = (async () => {
    try {
      await Promise.allSettled(
        descriptors.map(({ font, sample }) => fontSet.load(font, sample))
      );
      await fontSet.ready;
    } catch {
      // Controlled fallback: continue rendering with available/local fonts
    }
  })();

  await Promise.race([loadPromise, timeoutPromise]);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusY = 0.5
): void {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) * focusY;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function wrapCanvasText(
  measureWidth: (candidate: string) => number,
  text: string,
  maxWidth: number,
  maxLines?: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);

  if (typeof maxLines === 'number' && maxLines > 0 && lines.length > maxLines) {
    const clamped = lines.slice(0, maxLines);
    const lastIdx = maxLines - 1;
    let last = clamped[lastIdx];
    while (last.length > 1 && measureWidth(`${last}…`) > maxWidth) {
      const parts = last.split(/\s+/);
      if (parts.length > 1) {
        parts.pop();
        last = parts.join(' ');
      } else {
        break;
      }
    }
    clamped[lastIdx] = `${last}…`;
    return clamped;
  }

  return lines;
}

/**
 * Draws a centered heading line.
 * - For Arabic text (or Arabic locale headings), NEVER splits characters and NEVER
 *   applies artificial letter-spacing — draws the complete shaped string in one
 *   `ctx.fillText` call with `ctx.direction = 'rtl'` to preserve Arabic letter joining.
 * - For Latin/Cyrillic headings, applies subtle tracked spacing while scaling spacing
 *   down smoothly if the string approaches `maxWidth`.
 */
export function drawCanvasHeadingText(
  ctx: CanvasRenderingContext2D,
  block: PreparedInvitationPngContent['heading'],
  x: number,
  y: number,
  maxWidth: number,
  weight = 600,
  baseFontSize = 24
): void {
  if (!block.text) return;

  ctx.save();
  ctx.direction = block.direction;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = baseFontSize;
  ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;

  // Whole-string drawing path for Arabic (preserves cursive shaping & ligatures)
  if (!block.useTrackedDrawing || block.protectArabic || hasArabicCharacters(block.text)) {
    while (fontSize > 18 && ctx.measureText(block.canvasText).width > maxWidth) {
      fontSize -= 2;
      ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;
    }
    ctx.fillText(block.canvasText, x, y, maxWidth);
    ctx.restore();
    return;
  }

  // Tracked drawing path for pure Latin / Cyrillic headings
  const chars = Array.from(block.text);
  const rawCharsWidth = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0);
  const gaps = Math.max(0, chars.length - 1);
  let spacing = block.trackingPx;

  if (gaps > 0 && rawCharsWidth + gaps * spacing > maxWidth) {
    spacing = Math.max(0, Math.floor((maxWidth - rawCharsWidth) / gaps));
  }

  if (spacing <= 0 || rawCharsWidth > maxWidth) {
    while (fontSize > 16 && ctx.measureText(block.canvasText).width > maxWidth) {
      fontSize -= 2;
      ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;
    }
    ctx.fillText(block.canvasText, x, y, maxWidth);
    ctx.restore();
    return;
  }

  const totalWidth = rawCharsWidth + gaps * spacing;
  let cursor = x - totalWidth / 2;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.restore();
}

function drawFittedSingleLineBlock(
  ctx: CanvasRenderingContext2D,
  block: PreparedCanvasTextBlock,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign,
  weight: number,
  baseFontSize: number,
  minFontSize = 18
): void {
  if (!block.text) return;
  ctx.save();
  ctx.direction = block.direction;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  let fontSize = baseFontSize;
  ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;
  while (fontSize > minFontSize && ctx.measureText(block.canvasText).width > maxWidth) {
    fontSize -= 2;
    ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;
  }
  ctx.fillText(block.canvasText, x, y, maxWidth);
  ctx.restore();
}

function drawWrappedTextBlock(
  ctx: CanvasRenderingContext2D,
  block: PreparedCanvasTextBlock,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
  weight: number,
  baseFontSize: number,
  minFontSize = baseFontSize
): { lineCount: number; usedFontSize: number } {
  if (!block.text) return { lineCount: 0, usedFontSize: baseFontSize };

  ctx.save();
  ctx.direction = block.direction;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = baseFontSize;
  ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;

  let lines = wrapCanvasText((s) => ctx.measureText(s).width, block.text, maxWidth);
  while (
    fontSize > minFontSize &&
    (lines.length > maxLines ||
      lines.some((line) => ctx.measureText(line).width > maxWidth))
  ) {
    fontSize -= 4;
    ctx.font = `${weight} ${fontSize}px ${block.fontFamily}`;
    lines = wrapCanvasText((s) => ctx.measureText(s).width, block.text, maxWidth);
  }

  const finalLines = wrapCanvasText(
    (s) => ctx.measureText(s).width,
    block.text,
    maxWidth,
    maxLines
  );

  const effectiveLineHeight =
    fontSize < baseFontSize
      ? Math.round(lineHeight * (fontSize / baseFontSize))
      : lineHeight;

  finalLines.forEach((rawLine, idx) => {
    const lineDir = resolveCanvasTextDirection(rawLine, block.direction === 'rtl' ? 'ar' : 'en');
    ctx.direction = hasArabicCharacters(block.text) ? block.direction : lineDir;
    const bidiLine = formatTextForCanvasBidi(rawLine, ctx.direction);
    ctx.fillText(bidiLine, x, startY + idx * effectiveLineHeight, maxWidth);
  });

  ctx.restore();
  return { lineCount: finalLines.length, usedFontSize: fontSize };
}

export async function renderInvitationPngBlob(
  template: TemplateDefinition,
  data: InvitationData
): Promise<Blob> {
  const prepared = prepareInvitationPngContent(template, data);

  await ensureCanvasFontsLoaded(prepared.fontLoadDescriptors);

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ExportImageError('canvasUnsupported');

  // Lock root canvas direction to LTR so physical coordinates never mirror unexpectedly;
  // per-text `ctx.direction` is managed cleanly inside each text draw call.
  ctx.direction = 'ltr';

  const isCinema = CINEMA_TEMPLATE_IDS.has(template.id);
  const bg = data.backgroundColor || template.defaults.backgroundColor || '#FAF6EE';
  const darkBg = isCinema || isDarkColor(bg);
  const accent = data.themeColor || template.defaults.themeColor || '#A5875A';
  const img = await loadImage(data.customPhoto || template.thumbnail);

  if (isCinema) {
    // Full-bleed editorial 9:16 cinema poster
    ctx.fillStyle = template.id === 'bosphorus-cinema-wedding' ? '#1C1814' : '#0E0D10';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (img) {
      drawImageCover(
        ctx,
        img,
        0,
        0,
        CANVAS_W,
        CANVAS_H,
        template.id === 'bosphorus-cinema-wedding' ? 0.42 : 0.48
      );
    }

    const isBosphorus = template.id === 'bosphorus-cinema-wedding';
    const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    if (isBosphorus) {
      scrim.addColorStop(0, 'rgba(250, 244, 232, 0.56)');
      scrim.addColorStop(0.36, 'rgba(250, 244, 232, 0.08)');
      scrim.addColorStop(0.62, 'rgba(22, 18, 14, 0.48)');
      scrim.addColorStop(1, 'rgba(18, 14, 11, 0.90)');
    } else {
      scrim.addColorStop(0, 'rgba(10, 12, 18, 0.72)');
      scrim.addColorStop(0.4, 'rgba(10, 12, 18, 0.25)');
      scrim.addColorStop(0.68, 'rgba(14, 11, 10, 0.76)');
      scrim.addColorStop(1, 'rgba(10, 8, 8, 0.94)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle hairline gold cinema border
    ctx.strokeStyle = isBosphorus ? 'rgba(255, 244, 222, 0.42)' : 'rgba(238, 212, 155, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, CANVAS_W - 116, CANVAS_H - 116);

    // Top title nestled in open sky / upper arch
    ctx.fillStyle = isBosphorus ? '#5C462C' : '#F2D8A0';
    drawCanvasHeadingText(ctx, prepared.heading, CANVAS_W / 2, 230, CANVAS_W - 180, 600, 24);

    // Names
    ctx.fillStyle = isBosphorus ? '#261F17' : '#FFF9EE';
    if (!isBosphorus) {
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 24;
    }
    const { lineCount: nameLineCount, usedFontSize: usedNameSize } = drawWrappedTextBlock(
      ctx,
      prepared.names,
      CANVAS_W / 2,
      345,
      CANVAS_W - 180,
      Math.round(prepared.names.cinemaFontSize * 1.08),
      2,
      400,
      prepared.names.cinemaFontSize,
      64
    );
    ctx.shadowBlur = 0;

    // Divider below title
    const divY = 345 + Math.min(Math.max(nameLineCount, 1), 2) * (usedNameSize * 0.72) + 28;
    ctx.fillStyle = isBosphorus ? 'rgba(92,70,44,0.55)' : 'rgba(242,216,160,0.65)';
    ctx.fillRect(CANVAS_W / 2 - 70, divY, 140, 2);

    // Bottom credits area (subtitle)
    ctx.fillStyle = 'rgba(255, 249, 238, 0.94)';
    ctx.save();
    ctx.font = `400 36px ${prepared.subtitle.fontFamily}`;
    const previewSubCount = wrapCanvasText(
      (s) => ctx.measureText(s).width,
      prepared.subtitle.text,
      CANVAS_W - 220,
      3
    ).length;
    ctx.restore();
    const subStartY = 1410 - Math.max(0, previewSubCount - 1) * 24;
    drawWrappedTextBlock(
      ctx,
      prepared.subtitle,
      CANVAS_W / 2,
      subStartY,
      CANVAS_W - 220,
      54,
      3,
      400,
      36,
      28
    );

    // Hairline date strip
    const stripTop = 1560;
    const stripBottom = 1690;
    const stripMidY = (stripTop + stripBottom) / 2;
    const stripSideMaxW = CANVAS_W / 2 - 170 - 95;
    ctx.strokeStyle = 'rgba(241, 218, 168, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, stripTop);
    ctx.lineTo(CANVAS_W - 150, stripTop);
    ctx.moveTo(150, stripBottom);
    ctx.lineTo(CANVAS_W - 150, stripBottom);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 246, 229, 0.88)';
    drawFittedSingleLineBlock(
      ctx,
      prepared.monthYear,
      170,
      stripMidY,
      stripSideMaxW,
      'left',
      500,
      26,
      18
    );

    ctx.fillStyle = '#F3DA9E';
    drawFittedSingleLineBlock(
      ctx,
      prepared.day,
      CANVAS_W / 2,
      stripMidY + 4,
      150,
      'center',
      400,
      84,
      56
    );

    ctx.fillStyle = '#FFF9EE';
    drawFittedSingleLineBlock(
      ctx,
      prepared.time,
      CANVAS_W - 170,
      stripMidY,
      stripSideMaxW,
      'right',
      600,
      26,
      18
    );

    // Venue
    ctx.fillStyle = 'rgba(255, 249, 238, 0.92)';
    drawWrappedTextBlock(
      ctx,
      prepared.venue,
      CANVAS_W / 2,
      1756,
      CANVAS_W - 220,
      42,
      2,
      500,
      30,
      24
    );
  } else {
    // Refined cotton-paper / editorial poster layout for illustrated templates
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle paper grain dots
    ctx.fillStyle = darkBg ? 'rgba(255,255,255,0.03)' : 'rgba(110,95,75,0.045)';
    for (let y = 24; y < CANVAS_H; y += 36) {
      for (let x = 24; x < CANVAS_W; x += 36) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const readableAccent = getReadableAccent(accent, bg);
    const ink = darkBg ? '#FAF5EB' : '#2A231C';

    // Double fine stationery frame
    ctx.strokeStyle = darkBg ? 'rgba(240,218,170,0.32)' : 'rgba(42,35,28,0.16)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 56, CANVAS_W - 112, CANVAS_H - 112);
    ctx.strokeStyle = readableAccent;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, CANVAS_W - 144, CANVAS_H - 144);
    ctx.globalAlpha = 1;

    // Top monogram crest for Monogramlı Zarf exports
    const isMonogram = template.id === 'custom-monogram-envelope';
    if (isMonogram) {
      ctx.save();
      ctx.strokeStyle = readableAccent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, 148, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = readableAccent;
      drawFittedSingleLineBlock(
        ctx,
        prepared.monogram,
        CANVAS_W / 2,
        150,
        76,
        'center',
        500,
        prepared.monogram.text.length >= 3 ? 34 : 40,
        24
      );
      ctx.restore();
    }

    // Top heading
    ctx.fillStyle = readableAccent;
    drawCanvasHeadingText(
      ctx,
      prepared.heading,
      CANVAS_W / 2,
      isMonogram ? 236 : 185,
      CANVAS_W - 180,
      600,
      24
    );

    // Names
    ctx.fillStyle = ink;
    const { lineCount: nameLineCount } = drawWrappedTextBlock(
      ctx,
      prepared.names,
      CANVAS_W / 2,
      300,
      CANVAS_W - 200,
      Math.round(prepared.names.paperFontSize * 1.06),
      2,
      400,
      prepared.names.paperFontSize,
      60
    );

    const artTop = nameLineCount > 1 ? 500 : 420;
    const artW = 760;
    const artH = 760;
    const artX = (CANVAS_W - artW) / 2;

    // Ivory mat card for illustration
    ctx.save();
    ctx.shadowColor = 'rgba(29, 28, 26, 0.14)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, artX - 20, artTop - 20, artW + 40, artH + 40, 28);
    ctx.fillStyle = darkBg ? '#FAF8F4' : '#FFFFFF';
    ctx.fill();
    ctx.restore();

    if (img) {
      ctx.save();
      drawRoundedRect(ctx, artX, artTop, artW, artH, 18);
      ctx.clip();
      const focusY = template.id === 'puppy-chick-birthday' ? 0.72 : 0.45;
      drawImageCover(ctx, img, artX, artTop, artW, artH, focusY);
      ctx.restore();
    }

    // Subtitle
    const subY = artTop + artH + 108;
    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.86)' : 'rgba(42,35,28,0.82)';
    drawWrappedTextBlock(
      ctx,
      prepared.subtitle,
      CANVAS_W / 2,
      subY,
      CANVAS_W - 240,
      50,
      3,
      400,
      34,
      26
    );

    // Date / Day / Time band
    const stripTop = 1520;
    const stripBottom = 1656;
    const stripMidY = (stripTop + stripBottom) / 2;
    const stripSideMaxW = CANVAS_W / 2 - 166 - 95;
    ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.22)' : 'rgba(42,35,28,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, stripTop);
    ctx.lineTo(CANVAS_W - 150, stripTop);
    ctx.moveTo(150, stripBottom);
    ctx.lineTo(CANVAS_W - 150, stripBottom);
    ctx.stroke();

    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.82)' : 'rgba(42,35,28,0.75)';
    drawFittedSingleLineBlock(
      ctx,
      prepared.monthYear,
      166,
      stripMidY,
      stripSideMaxW,
      'left',
      500,
      26,
      18
    );

    ctx.fillStyle = readableAccent;
    drawFittedSingleLineBlock(
      ctx,
      prepared.day,
      CANVAS_W / 2,
      stripMidY + 4,
      150,
      'center',
      400,
      84,
      56
    );

    ctx.fillStyle = ink;
    drawFittedSingleLineBlock(
      ctx,
      prepared.time,
      CANVAS_W - 166,
      stripMidY,
      stripSideMaxW,
      'right',
      600,
      26,
      18
    );

    // Venue
    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.9)' : 'rgba(42,35,28,0.88)';
    drawWrappedTextBlock(
      ctx,
      prepared.venue,
      CANVAS_W / 2,
      1730,
      CANVAS_W - 220,
      42,
      2,
      500,
      30,
      24
    );
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new ExportImageError('pngEncodeFailed'));
      },
      'image/png',
      1
    );
  });
}
