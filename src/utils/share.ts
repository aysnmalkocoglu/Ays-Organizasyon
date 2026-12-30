import {
  ADDON_OPTIONS,
  FONT_OPTIONS,
  MUSIC_TRACKS,
  TEMPLATES,
  TRANSITION_OPTIONS,
  type AnimationAddonId,
  type InvitationData,
  type InvitationFontId,
  type InvitationLocale,
  type MusicTrackId,
  type SplitSideChoice,
  type TemplateDefinition,
  type TemplateId,
  type TransitionDirection,
  type TransitionEffectId,
} from '../types/invitation';
import {
  formatInvitationMessage,
  getInvitationCopy,
  getLocalizedInvitationEventType,
  resolveDisplayDate,
  resolveDisplayTime,
  resolveInvitationLocale,
  type CalendarDate,
  type ClockTime,
  type InvitationEventTypeKey,
} from '../i18n/invitation';
import {
  resolveCountdownTarget,
  type CountdownTargetFailureReason,
} from './countdown';
import {
  HEX_COLOR_RE,
  isSafePublicHttpsUrl,
  MAX_PHOTO_DATA_URL_LENGTH,
  parseDraftSchemaVersion,
  parseStrictIsoDate,
  parseStrictIsoTime24,
  parseWhitelistedInvitationLocale,
  PHOTO_DATA_URL_RE,
  validateIanaTimeZoneStrict,
} from './sharePayload';
import { resolveShareOrigin, type ShareOriginResolution } from './shareOrigin';

const SHARE_PARAM = 'davet';
const SHORT_PATH_RE = /^\/d\/([a-z0-9]{6,10})\/?$/i;
const SHORT_CODE_ONLY_RE = /^[a-z0-9]{6,10}$/i;
const AUTH_PROXY_SIGNAL_RE =
  /__cookie_check|applet-auth-bridge|accounts\.google\.com|aistudio_auth_flow|servicelogin/i;

export type SharedLinkLoadErrorCode =
  | 'not-found'
  | 'auth-required'
  | 'html-response'
  | 'server-error'
  | 'network-error'
  | 'invalid-data'
  | 'timeout';

export type SharedLinkFetchResult =
  | { ok: true; invitation: DecodedSharedInvitation }
  | { ok: false; error: SharedLinkLoadErrorCode; status?: number };

function isJsonContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const mime = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  return mime === 'application/json' || mime.endsWith('+json');
}

async function safeReadTextSnippet(res: Response, maxChars = 1024): Promise<string> {
  try {
    const text = await res.text();
    return text.slice(0, maxChars);
  } catch {
    return '';
  }
}

function safeHttpsAudioUrl(val: unknown): string | undefined {
  return isSafePublicHttpsUrl(val) ? String(val).trim() : undefined;
}

const VALID_TEMPLATE_IDS = new Set<string>(TEMPLATES.map((t) => t.id));
const VALID_FONT_IDS = new Set<string>(FONT_OPTIONS.map((f) => f.id));
const VALID_ADDON_IDS = new Set<string>(ADDON_OPTIONS.map((a) => a.id));
const VALID_MUSIC_IDS = new Set<string>(MUSIC_TRACKS.map((m) => m.id));
const VALID_TRANSITION_IDS = new Set<string>(TRANSITION_OPTIONS.map((t) => t.id));

export interface SharedPayloadV1 {
  v: 1;
  t: TemplateId;
  et: string;
  n: string;
  s: string;
  d: string;
  tm: string;
  vn: string;
  tc: string;
  bg: string;
  f: InvitationFontId;
  a: AnimationAddonId;
  m?: MusicTrackId;
  sc?: SplitSideChoice;
  p?: string;
  te?: TransitionEffectId;
  td?: TransitionDirection;
  ti?: number;
  ts?: number;
  tr?: boolean;
  cd?: boolean;
  mu?: string;
  mn?: string;
  /** Independent invitation language (`tr | en | de | es | it | ar | ru`). */
  il?: InvitationLocale;
  /** Exact Gregorian ISO event date (`YYYY-MM-DD`). */
  ed?: string;
  /** Exact 24-hour event time (`HH:MM`). */
  etm?: string;
  /** Validated IANA event time zone identifier. */
  tz?: string;
  /** Schema version (>= 2) distinguishing new timezone-aware records from legacy payloads. */
  sv?: number;
}

export interface DecodedSharedInvitation {
  template: TemplateDefinition;
  data: InvitationData;
  sideChoice: SplitSideChoice;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function clampString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen) || fallback;
}

export function buildSharedPayload(
  templateId: TemplateId,
  data: InvitationData,
  sideChoice: SplitSideChoice,
  includePhoto = true
): SharedPayloadV1 {
  const safePhoto =
    includePhoto &&
    typeof data.customPhoto === 'string' &&
    data.customPhoto.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    PHOTO_DATA_URL_RE.test(data.customPhoto)
      ? data.customPhoto
      : undefined;

  const safeSchemaVersion = parseDraftSchemaVersion(data.draftSchemaVersion);
  const safeLocale = parseWhitelistedInvitationLocale(data.invitationLocale);
  // Keep legacy Turkish payloads bit-for-bit identical (no unnecessary `il` key)
  // while preserving explicit `il` for non-Turkish invitations and v2+ records.
  const includeLocale =
    safeLocale !== undefined &&
    (safeLocale !== 'tr' || safeSchemaVersion !== undefined);
  const safeEventDateIso = parseStrictIsoDate(data.eventDateIso);
  const safeEventTime24 = parseStrictIsoTime24(data.eventTime24);
  const safeEventTimeZone = validateIanaTimeZoneStrict(data.eventTimeZone);

  return {
    v: 1,
    t: templateId,
    et: data.eventType.slice(0, 40),
    n: data.names.slice(0, 80),
    s: data.subtitle.slice(0, 260),
    d: data.date.slice(0, 50),
    tm: data.time.slice(0, 40),
    vn: data.venue.slice(0, 140),
    tc: HEX_COLOR_RE.test(data.themeColor) ? data.themeColor : '#A5875A',
    bg: HEX_COLOR_RE.test(data.backgroundColor) ? data.backgroundColor : '#FAF6EE',
    f: data.fontFamily,
    a: data.animationAddon,
    m: data.musicTrack,
    sc: sideChoice ?? undefined,
    ...(safePhoto ? { p: safePhoto } : {}),
    ...(data.transitionEffect ? { te: data.transitionEffect } : {}),
    ...(data.transitionDirection ? { td: data.transitionDirection } : {}),
    ...(typeof data.transitionIntensity === 'number' ? { ti: data.transitionIntensity } : {}),
    ...(typeof data.transitionSpeedScale === 'number' ? { ts: data.transitionSpeedScale } : {}),
    ...(typeof data.transitionReverse === 'boolean' ? { tr: data.transitionReverse } : {}),
    ...(typeof data.showCountdown === 'boolean' ? { cd: data.showCountdown } : {}),
    ...(data.useCustomMusic !== false && safeHttpsAudioUrl(data.customMusicUrl)
      ? {
          mu: safeHttpsAudioUrl(data.customMusicUrl),
          ...(data.customMusicName ? { mn: data.customMusicName.trim().slice(0, 60) } : {}),
        }
      : {}),
    ...(includeLocale ? { il: safeLocale } : {}),
    ...(safeEventDateIso ? { ed: safeEventDateIso } : {}),
    ...(safeEventTime24 ? { etm: safeEventTime24 } : {}),
    ...(safeEventTimeZone ? { tz: safeEventTimeZone } : {}),
    ...(safeSchemaVersion !== undefined ? { sv: safeSchemaVersion } : {}),
  };
}

export function parseValidatedPayload(raw: unknown): DecodedSharedInvitation | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const parsed = raw as Partial<SharedPayloadV1>;
  if (typeof parsed.t !== 'string' || !VALID_TEMPLATE_IDS.has(parsed.t)) {
    return null;
  }

  const template = TEMPLATES.find((t) => t.id === parsed.t);
  if (!template) return null;

  const safeColor = (val: unknown, fallback: string) =>
    typeof val === 'string' && HEX_COLOR_RE.test(val) ? val : fallback;

  const safeFont =
    typeof parsed.f === 'string' && VALID_FONT_IDS.has(parsed.f)
      ? (parsed.f as InvitationFontId)
      : template.defaults.fontFamily;

  const safeAddon =
    typeof parsed.a === 'string' && VALID_ADDON_IDS.has(parsed.a)
      ? (parsed.a as AnimationAddonId)
      : template.defaults.animationAddon;

  const safeMusic =
    typeof parsed.m === 'string' && VALID_MUSIC_IDS.has(parsed.m)
      ? (parsed.m as MusicTrackId)
      : template.defaults.musicTrack;

  const safeSide: SplitSideChoice =
    parsed.sc === 'left' || parsed.sc === 'right' ? parsed.sc : null;

  const safePhoto =
    typeof parsed.p === 'string' &&
    parsed.p.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    PHOTO_DATA_URL_RE.test(parsed.p)
      ? parsed.p
      : undefined;

  const safeTransitionEffect =
    typeof parsed.te === 'string' && VALID_TRANSITION_IDS.has(parsed.te)
      ? (parsed.te as TransitionEffectId)
      : undefined;
  const safeTransitionDirection: TransitionDirection | undefined =
    parsed.td === 'left' ||
    parsed.td === 'right' ||
    parsed.td === 'up' ||
    parsed.td === 'down'
      ? parsed.td
      : undefined;
  const safeTransitionIntensity =
    typeof parsed.ti === 'number' && Number.isFinite(parsed.ti)
      ? Math.round(Math.max(20, Math.min(100, parsed.ti)))
      : undefined;
  const safeTransitionSpeedScale =
    typeof parsed.ts === 'number' && Number.isFinite(parsed.ts)
      ? Number(Math.max(0.9, Math.min(4.2, parsed.ts)).toFixed(2))
      : undefined;
  const safeTransitionReverse =
    typeof parsed.tr === 'boolean' ? parsed.tr : undefined;

  // Decode optional multilingual and schedule/timezone fields strictly.
  // Legacy payloads without `il` keep `invitationLocale` undefined (resolved to 'tr')
  // and never receive an automatic `eventTimeZone` or `draftSchemaVersion`.
  const safeLocale = parseWhitelistedInvitationLocale(parsed.il);
  const safeEventDateIso = parseStrictIsoDate(parsed.ed);
  const safeEventTime24 = parseStrictIsoTime24(parsed.etm);
  const safeEventTimeZone = validateIanaTimeZoneStrict(parsed.tz);
  const safeSchemaVersion = parseDraftSchemaVersion(parsed.sv);

  return {
    template,
    data: {
      eventType: clampString(parsed.et, template.defaults.eventType, 40),
      names: clampString(parsed.n, template.defaults.names, 80),
      subtitle: clampString(parsed.s, template.defaults.subtitle, 260),
      date: clampString(parsed.d, template.defaults.date, 50),
      time: clampString(parsed.tm, template.defaults.time, 40),
      venue: clampString(parsed.vn, template.defaults.venue, 140),
      themeColor: safeColor(parsed.tc, template.defaults.themeColor),
      backgroundColor: safeColor(parsed.bg, template.defaults.backgroundColor),
      fontFamily: safeFont,
      animationAddon: safeAddon,
      musicTrack: safeMusic,
      showSideChoiceIntro: false,
      ...(safePhoto ? { customPhoto: safePhoto } : {}),
      ...(safeTransitionEffect ? { transitionEffect: safeTransitionEffect } : {}),
      ...(safeTransitionDirection ? { transitionDirection: safeTransitionDirection } : {}),
      ...(safeTransitionIntensity !== undefined ? { transitionIntensity: safeTransitionIntensity } : {}),
      ...(safeTransitionSpeedScale !== undefined ? { transitionSpeedScale: safeTransitionSpeedScale } : {}),
      ...(safeTransitionReverse !== undefined ? { transitionReverse: safeTransitionReverse } : {}),
      ...(typeof parsed.cd === 'boolean' ? { showCountdown: parsed.cd } : {}),
      ...(safeHttpsAudioUrl(parsed.mu)
        ? {
            customMusicUrl: safeHttpsAudioUrl(parsed.mu),
            customMusicName: clampString(parsed.mn, 'Özel Müzik', 60),
            useCustomMusic: true,
          }
        : {}),
      ...(safeLocale ? { invitationLocale: safeLocale } : {}),
      ...(safeEventDateIso ? { eventDateIso: safeEventDateIso } : {}),
      ...(safeEventTime24 ? { eventTime24: safeEventTime24 } : {}),
      ...(safeEventTimeZone ? { eventTimeZone: safeEventTimeZone } : {}),
      ...(safeSchemaVersion !== undefined ? { draftSchemaVersion: safeSchemaVersion } : {}),
    },
    sideChoice: safeSide,
  };
}

export function parseShortCodeFromUrl(
  locationHref: string = window.location.href
): string | null {
  try {
    const url = new URL(locationHref);
    const match = url.pathname.match(SHORT_PATH_RE);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

export function hasInlineSharePayloadInUrl(
  locationHref: string = typeof window !== 'undefined' ? window.location.href : ''
): boolean {
  if (!locationHref) return false;
  try {
    const url = new URL(locationHref);
    if (url.searchParams.has(SHARE_PARAM)) return true;
    return url.hash.startsWith(`#${SHARE_PARAM}=`);
  } catch {
    return false;
  }
}

export function encodeInvitationUrl(
  templateId: TemplateId,
  data: InvitationData,
  sideChoice: SplitSideChoice,
  origin?: string
): string {
  const resolvedOrigin =
    origin && origin.trim()
      ? origin.trim()
      : resolveShareOrigin().origin || 'http://localhost:3000';
  const payload = buildSharedPayload(templateId, data, sideChoice, false);
  const json = JSON.stringify(payload);
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  const url = new URL('/', resolvedOrigin);
  url.searchParams.set(SHARE_PARAM, encoded);
  return url.toString();
}

export async function createShortShareUrl(
  templateId: TemplateId,
  data: InvitationData,
  sideChoice: SplitSideChoice,
  options?: {
    originResolution?: ShareOriginResolution;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }
): Promise<string> {
  const originResolution = options?.originResolution ?? resolveShareOrigin();
  const targetOrigin = originResolution.origin || undefined;

  // Never attach a locally-generated /d/:code short code to a different origin
  // where that short-code record does not exist; use a self-contained link instead.
  if (!originResolution.canUseServerShortLinkOnTargetOrigin) {
    return encodeInvitationUrl(templateId, data, sideChoice, targetOrigin);
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 10000;
  const payload = buildSharedPayload(templateId, data, sideChoice);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const res = await fetchFn('/api/links', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (res.ok && isJsonContentType(res.headers.get('content-type'))) {
      const json = (await res.json()) as { code?: string; path?: string };
      if (typeof json.path === 'string' && SHORT_PATH_RE.test(json.path) && targetOrigin) {
        return `${targetOrigin}${json.path}`;
      }
    }
  } catch {
    // Graceful offline / HTML-proxy / timeout fallback below
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
  return encodeInvitationUrl(templateId, data, sideChoice, targetOrigin);
}

export async function fetchSharedInvitationByCodeDetailed(
  code: string,
  options?: {
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }
): Promise<SharedLinkFetchResult> {
  const normalizedCode = code.trim().toLowerCase();
  if (!SHORT_CODE_ONLY_RE.test(normalizedCode)) {
    return { ok: false, error: 'not-found' };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 12000;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const res = await fetchFn(`/api/links/${encodeURIComponent(normalizedCode)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    });

    const contentType = res.headers.get('content-type');
    const responseUrl = typeof res.url === 'string' ? res.url : '';

    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: 'auth-required', status: res.status };
    }

    if (AUTH_PROXY_SIGNAL_RE.test(responseUrl)) {
      return { ok: false, error: 'auth-required', status: res.status };
    }

    if (res.status === 404) {
      if (!isJsonContentType(contentType)) {
        const snippet = await safeReadTextSnippet(res);
        if (AUTH_PROXY_SIGNAL_RE.test(snippet)) {
          return { ok: false, error: 'auth-required', status: res.status };
        }
      }
      return { ok: false, error: 'not-found', status: 404 };
    }

    if (res.status >= 500) {
      return { ok: false, error: 'server-error', status: res.status };
    }

    if (!isJsonContentType(contentType)) {
      const snippet = await safeReadTextSnippet(res);
      if (AUTH_PROXY_SIGNAL_RE.test(snippet)) {
        return { ok: false, error: 'auth-required', status: res.status };
      }
      return { ok: false, error: 'html-response', status: res.status };
    }

    if (!res.ok) {
      return {
        ok: false,
        error: res.status === 400 ? 'invalid-data' : 'server-error',
        status: res.status,
      };
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      return { ok: false, error: 'invalid-data', status: res.status };
    }

    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      return { ok: false, error: 'invalid-data', status: res.status };
    }

    const decoded = parseValidatedPayload((json as { payload?: unknown }).payload);
    if (!decoded) {
      return { ok: false, error: 'invalid-data', status: res.status };
    }

    return { ok: true, invitation: decoded };
  } catch (err) {
    if (
      (err instanceof DOMException && err.name === 'AbortError') ||
      (typeof err === 'object' &&
        err !== null &&
        'name' in err &&
        (err as { name?: string }).name === 'AbortError')
    ) {
      return { ok: false, error: 'timeout' };
    }
    return { ok: false, error: 'network-error' };
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

export async function fetchSharedInvitationByCode(
  code: string
): Promise<DecodedSharedInvitation | null> {
  const result = await fetchSharedInvitationByCodeDetailed(code);
  return result.ok ? result.invitation : null;
}

export function decodeInvitationFromUrl(
  locationHref: string = typeof window !== 'undefined' ? window.location.href : ''
): DecodedSharedInvitation | null {
  if (!locationHref) return null;
  try {
    const url = new URL(locationHref);
    let raw = url.searchParams.get(SHARE_PARAM);
    if (!raw && url.hash.startsWith(`#${SHARE_PARAM}=`)) {
      raw = url.hash.slice(SHARE_PARAM.length + 2);
    }
    if (!raw || raw.length > 6000) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(raw));
    return parseValidatedPayload(JSON.parse(json));
  } catch {
    return null;
  }
}

export function buildShareTextWithUrl(
  template: TemplateDefinition,
  data: InvitationData,
  sideChoice: SplitSideChoice,
  shareUrl: string
): string {
  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const heading = Object.prototype.hasOwnProperty.call(copy.headings, data.eventType)
    ? copy.headings[data.eventType as InvitationEventTypeKey]
    : copy.headings.default;

  const resolvedDate = resolveDisplayDate({
    date: data.date,
    eventDateIso: data.eventDateIso,
    invitationLocale: locale,
  });
  const resolvedTime = resolveDisplayTime({
    time: data.time,
    eventTime24: data.eventTime24,
    invitationLocale: locale,
  });

  const displayDate = resolvedDate.text || data.date.trim() || '-';
  const displayTime = resolvedTime.text || data.time.trim() || '-';

  const lines = [
    `*${data.names.trim() || copy.common.invitationTitleFallback}*`,
    heading,
    '',
    data.subtitle.trim(),
    '',
    formatInvitationMessage(copy.share.dateLine, { date: displayDate }),
    formatInvitationMessage(copy.share.timeLine, { time: displayTime }),
    formatInvitationMessage(copy.share.venueLine, { venue: data.venue.trim() || '-' }),
  ];

  if (sideChoice) {
    if (template.splitVariant === 'baby-shower') {
      const value =
        sideChoice === 'left'
          ? copy.sideChoice.babyShower.leftShareValue
          : copy.sideChoice.babyShower.rightShareValue;
      lines.push(
        formatInvitationMessage(copy.share.sideLine, {
          label: copy.sideChoice.babyShower.sharePrefix,
          value,
        })
      );
    } else if (template.splitVariant === 'wedding-sides') {
      const value =
        sideChoice === 'left'
          ? copy.sideChoice.wedding.leftLabel
          : copy.sideChoice.wedding.rightLabel;
      lines.push(
        formatInvitationMessage(copy.share.sideLine, {
          label: copy.sideChoice.wedding.sharePrefix,
          value,
        })
      );
    }
  }

  lines.push('', copy.share.openAnimatedPrompt, shareUrl);
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function slugifyFilename(names: string, eventType: string): string {
  const trMap: Record<string, string> = {
    ç: 'c', Ç: 'c',
    ğ: 'g', Ğ: 'g',
    ı: 'i', İ: 'i',
    ö: 'o', Ö: 'o',
    ş: 's', Ş: 's',
    ü: 'u', Ü: 'u',
  };
  const base = `${names || 'davetiye'}-${eventType || 'ozel'}`
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'davetname-davetiye';
}

const ICS_DURATION_MS = 3 * 60 * 60 * 1000;
const ICS_MAX_LINE_OCTETS = 75;
const utf8Encoder = new TextEncoder();

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsFloatingLocalParts(date: CalendarDate, time: ClockTime): string {
  return `${String(date.year).padStart(4, '0')}${pad2(date.month)}${pad2(date.day)}T${pad2(time.hour)}${pad2(time.minute)}00`;
}

function addDurationToFloatingLocal(
  date: CalendarDate,
  time: ClockTime,
  durationMs: number
): { date: CalendarDate; time: ClockTime } {
  const shifted = new Date(
    Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute, 0) + durationMs
  );
  return {
    date: {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
    },
    time: {
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
    },
  };
}

function formatIcsUtc(dt: Date): string {
  return `${String(dt.getUTCFullYear()).padStart(4, '0')}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}${pad2(dt.getUTCSeconds())}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * RFC 5545 Section 3.1 UTF-8 octet-safe line folding (max 75 octets per line,
 * CRLF + single space continuation), never splitting inside multi-byte UTF-8
 * code points (Turkish, Arabic, Cyrillic, emojis).
 */
export function foldIcsLine(line: string): string {
  if (utf8Encoder.encode(line).length <= ICS_MAX_LINE_OCTETS) {
    return line;
  }

  const segments: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = utf8Encoder.encode(ch).length;
    const limit = segments.length === 0 ? ICS_MAX_LINE_OCTETS : ICS_MAX_LINE_OCTETS - 1;
    if (currentBytes + chBytes > limit && current.length > 0) {
      segments.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }

  if (current.length > 0) {
    segments.push(current);
  }

  return segments.join('\r\n ');
}

export type CalendarIcsResult =
  | {
      status: 'ready';
      ics: string;
      mode: 'zoned-utc' | 'legacy-floating-local';
      timeZone?: string;
    }
  | {
      status: 'unavailable';
      reason: CountdownTargetFailureReason;
    };

export function getCalendarWarningMessage(
  reason: CountdownTargetFailureReason,
  invitationLocale?: InvitationLocale
): string {
  const copy = getInvitationCopy(resolveInvitationLocale(invitationLocale));
  if (reason === 'missing-timezone' || reason === 'invalid-timezone') {
    return copy.calendar.missingTimezoneWarning;
  }
  if (reason === 'dst-non-existent' || reason === 'dst-ambiguous') {
    return copy.calendar.dstWarning;
  }
  if (
    reason === 'missing-date' ||
    reason === 'invalid-date' ||
    reason === 'ambiguous-date' ||
    reason === 'missing-time' ||
    reason === 'invalid-time' ||
    reason === 'ambiguous-time'
  ) {
    return copy.calendar.invalidDateTimeWarning;
  }
  return copy.calendar.failedWarning;
}

export function buildCalendarIcsResult(
  template: TemplateDefinition,
  data: InvitationData,
  shareUrl: string
): CalendarIcsResult {
  const resolved = resolveCountdownTarget({
    date: data.date,
    time: data.time,
    eventDateIso: data.eventDateIso,
    eventTime24: data.eventTime24,
    eventTimeZone: data.eventTimeZone,
    invitationLocale: data.invitationLocale,
    draftSchemaVersion: data.draftSchemaVersion,
  });

  if (resolved.status !== 'ready') {
    return {
      status: 'unavailable',
      reason: resolved.reason,
    };
  }

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const localizedEventType = getLocalizedInvitationEventType(data.eventType, locale);

  const dtStartLine =
    resolved.mode === 'zoned-utc'
      ? `DTSTART:${formatIcsUtc(resolved.targetDate)}`
      : `DTSTART:${formatIcsFloatingLocalParts(resolved.calendarDate, resolved.clockTime)}`;

  const dtEndLine =
    resolved.mode === 'zoned-utc'
      ? `DTEND:${formatIcsUtc(new Date(resolved.targetMs + ICS_DURATION_MS))}`
      : (() => {
          const endParts = addDurationToFloatingLocal(
            resolved.calendarDate,
            resolved.clockTime,
            ICS_DURATION_MS
          );
          return `DTEND:${formatIcsFloatingLocalParts(endParts.date, endParts.time)}`;
        })();

  const stamp = formatIcsUtc(new Date());
  const title = formatInvitationMessage(copy.calendar.summary, {
    names: data.names.trim() || template.name,
    eventType: localizedEventType,
  });
  const description = [
    data.subtitle.trim(),
    shareUrl ? formatInvitationMessage(copy.calendar.invitationLinkLine, { url: shareUrl }) : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const rawLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Davetname//Digital Invitation//${locale.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@davetname`,
    `DTSTAMP:${stamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(title)}`,
    `LOCATION:${escapeIcsText(data.venue.trim())}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const ics = `${rawLines.map(foldIcsLine).join('\r\n')}\r\n`;

  return {
    status: 'ready',
    ics,
    mode: resolved.mode,
    ...(resolved.mode === 'zoned-utc' ? { timeZone: resolved.timeZone } : {}),
  };
}

export function buildCalendarIcs(
  template: TemplateDefinition,
  data: InvitationData,
  shareUrl: string
): string | null {
  const result = buildCalendarIcsResult(template, data, shareUrl);
  return result.status === 'ready' ? result.ics : null;
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
