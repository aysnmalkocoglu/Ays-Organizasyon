import {
  ADDON_OPTIONS,
  FONT_OPTIONS,
  getInvitationHeading,
  MUSIC_TRACKS,
  TEMPLATES,
  TRANSITION_OPTIONS,
  type AnimationAddonId,
  type InvitationData,
  type InvitationFontId,
  type MusicTrackId,
  type SplitSideChoice,
  type TemplateDefinition,
  type TemplateId,
  type TransitionDirection,
  type TransitionEffectId,
} from '../types/invitation';

const SHARE_PARAM = 'davet';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SHORT_PATH_RE = /^\/d\/([a-z0-9]{6,10})\/?$/i;
const PHOTO_DATA_URL_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_DATA_URL_LENGTH = 360_000;

function safeHttpsAudioUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 320) return undefined;
  try {
    return new URL(trimmed).protocol === 'https:' ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

const VALID_TEMPLATE_IDS = new Set<string>(TEMPLATES.map((t) => t.id));
const VALID_FONT_IDS = new Set<string>(FONT_OPTIONS.map((f) => f.id));
const VALID_ADDON_IDS = new Set<string>(ADDON_OPTIONS.map((a) => a.id));
const VALID_MUSIC_IDS = new Set<string>(MUSIC_TRACKS.map((m) => m.id));
const VALID_TRANSITION_IDS = new Set<string>(TRANSITION_OPTIONS.map((t) => t.id));

interface SharedPayloadV1 {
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

function buildPayload(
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
  };
}

function parseValidatedPayload(raw: unknown): DecodedSharedInvitation | null {
  if (!raw || typeof raw !== 'object') return null;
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

export function encodeInvitationUrl(
  templateId: TemplateId,
  data: InvitationData,
  sideChoice: SplitSideChoice
): string {
  const payload = buildPayload(templateId, data, sideChoice, false);
  const json = JSON.stringify(payload);
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  const url = new URL('/', window.location.origin);
  url.searchParams.set(SHARE_PARAM, encoded);
  return url.toString();
}

export async function createShortShareUrl(
  templateId: TemplateId,
  data: InvitationData,
  sideChoice: SplitSideChoice
): Promise<string> {
  const payload = buildPayload(templateId, data, sideChoice);
  try {
    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const json = (await res.json()) as { code?: string; path?: string };
      if (typeof json.path === 'string' && SHORT_PATH_RE.test(json.path)) {
        return `${window.location.origin}${json.path}`;
      }
    }
  } catch {
    // Graceful offline fallback below
  }
  return encodeInvitationUrl(templateId, data, sideChoice);
}

export async function fetchSharedInvitationByCode(
  code: string
): Promise<DecodedSharedInvitation | null> {
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(code.toLowerCase())}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { payload?: unknown };
    return parseValidatedPayload(json?.payload);
  } catch {
    return null;
  }
}

export function decodeInvitationFromUrl(
  locationHref: string = window.location.href
): DecodedSharedInvitation | null {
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
  const heading = getInvitationHeading(data.eventType);
  const lines = [
    `*${data.names.trim() || 'Davetiye'}*`,
    heading,
    '',
    data.subtitle.trim(),
    '',
    `Tarih: ${data.date.trim() || '-'}`,
    `Saat: ${data.time.trim() || '-'}`,
    `Mekân: ${data.venue.trim() || '-'}`,
  ];

  if (sideChoice) {
    if (template.splitVariant === 'baby-shower') {
      lines.push(`Seçim: ${sideChoice === 'left' ? 'Erkek (Mavi Takım)' : 'Kız (Pembe Takım)'}`);
    } else if (template.splitVariant === 'wedding-sides') {
      lines.push(`Taraf: ${sideChoice === 'left' ? 'Erkek Tarafı' : 'Kız Tarafı'}`);
    }
  }

  lines.push('', 'Animasyonlu davetiyeyi açmak için:', shareUrl);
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

const TURKISH_MONTHS: Record<string, number> = {
  ocak: 0,
  subat: 1,
  şubat: 1,
  mart: 2,
  nisan: 3,
  mayis: 4,
  mayıs: 4,
  haziran: 5,
  temmuz: 6,
  agustos: 7,
  ağustos: 7,
  eylul: 8,
  eylül: 8,
  ekim: 9,
  kasim: 10,
  kasım: 10,
  aralik: 11,
  aralık: 11,
};

function parseEventDateTime(dateStr: string, timeStr: string): Date | null {
  let day = 0;
  let month = -1;
  let year = 0;

  const trimmed = dateStr.trim();
  const numeric = trimmed.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (numeric) {
    day = parseInt(numeric[1], 10);
    month = parseInt(numeric[2], 10) - 1;
    year = parseInt(numeric[3], 10);
    if (year < 100) year += 2000;
  } else {
    const lower = trimmed.toLocaleLowerCase('tr-TR');
    const yearMatch = lower.match(/\b(20\d{2})\b/);
    const dayMatch = lower.match(/\b([0-3]?\d)\b/);
    for (const [mName, idx] of Object.entries(TURKISH_MONTHS)) {
      if (lower.includes(mName)) {
        month = idx;
        break;
      }
    }
    if (yearMatch) year = parseInt(yearMatch[1], 10);
    if (dayMatch) day = parseInt(dayMatch[1], 10);
  }

  if (!year || month < 0 || month > 11 || !day || day > 31) return null;

  let hour = 19;
  let minute = 0;
  const timeMatch = timeStr.match(/([01]?\d|2[0-3])[:.]([0-5]\d)/);
  if (timeMatch) {
    hour = parseInt(timeMatch[1], 10);
    minute = parseInt(timeMatch[2], 10);
  }

  return new Date(year, month, day, hour, minute, 0);
}

function formatIcsLocal(dt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildCalendarIcs(
  template: TemplateDefinition,
  data: InvitationData,
  shareUrl: string
): string | null {
  const start = parseEventDateTime(data.date, data.time);
  if (!start) return null;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const title = `${data.names.trim() || template.name} — ${data.eventType}`;
  const description = [data.subtitle.trim(), shareUrl ? `Davetiye: ${shareUrl}` : '']
    .filter(Boolean)
    .join('\n\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Davetname//Digital Invitation//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@davetname`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsLocal(start)}`,
    `DTEND:${formatIcsLocal(end)}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `LOCATION:${escapeIcsText(data.venue.trim())}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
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
