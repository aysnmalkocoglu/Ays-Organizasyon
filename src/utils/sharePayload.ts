/**
 * Zero-dependency shared validation and deterministic short-code utilities
 * consumed by both client (`src/utils/share.ts`) and Express server (`server.ts`).
 *
 * Kept free of extensionless imports so it works natively under Vite, tsx,
 * and Node 22+ TypeScript execution (`node server.ts`).
 */

export const SHARED_INVITATION_LOCALES = [
  'tr',
  'en',
  'de',
  'es',
  'it',
  'ar',
  'ru',
] as const;

export type SharedInvitationLocale = (typeof SHARED_INVITATION_LOCALES)[number];

const SHARED_LOCALE_SET = new Set<string>(SHARED_INVITATION_LOCALES);

export const SHORT_LINK_CODE_RE = /^[a-z0-9]{6,10}$/;
export const SHORT_ID_RE = /^[a-z0-9-]{2,48}$/;
export const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
export const PHOTO_DATA_URL_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_PHOTO_DATA_URL_LENGTH = 360_000;
export const MAX_TIMEZONE_LENGTH = 64;
export const MIN_VERSIONED_SCHEMA = 2;
export const MAX_VERSIONED_SCHEMA = 99;

const STRICT_ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const STRICT_ISO_TIME_24_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const IANA_ZONE_NAME_RE = /^(?:UTC|Etc\/UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/;

const PRIVATE_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?|\[?fc|\[?fd|\[?fe80)/i;

const SHORT_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/**
 * Backward-compatible v1 wire format for shared invitations.
 *
 * Existing keys (`v` through `mn`) preserve exact legacy order and semantics
 * (notably `tr` remains `transitionReverse`). Optional multilingual/schedule
 * keys are appended only when applicable:
 * - `il`: invitationLocale (`tr | en | de | es | it | ar | ru`)
 * - `ed`: eventDateIso (`YYYY-MM-DD`)
 * - `etm`: eventTime24 (`HH:MM`)
 * - `tz`: eventTimeZone (valid IANA identifier)
 * - `sv`: draftSchemaVersion (integer >= 2 for new timezone-aware policy)
 *
 * `contentOrigin` and private draft/account metadata are intentionally excluded.
 */
export interface StoredShortInvitation {
  v: 1;
  t: string;
  et: string;
  n: string;
  s: string;
  d: string;
  tm: string;
  vn: string;
  tc: string;
  bg: string;
  f: string;
  a: string;
  m?: string;
  sc?: 'left' | 'right';
  p?: string;
  te?: string;
  td?: 'left' | 'right' | 'up' | 'down';
  ti?: number;
  ts?: number;
  tr?: boolean;
  cd?: boolean;
  mu?: string;
  mn?: string;
  il?: SharedInvitationLocale;
  ed?: string;
  etm?: string;
  tz?: string;
  sv?: number;
}

export function isWhitelistedInvitationLocale(
  value: unknown
): value is SharedInvitationLocale {
  return typeof value === 'string' && SHARED_LOCALE_SET.has(value);
}

export function parseWhitelistedInvitationLocale(
  value: unknown
): SharedInvitationLocale | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toLowerCase();
  return SHARED_LOCALE_SET.has(trimmed)
    ? (trimmed as SharedInvitationLocale)
    : undefined;
}

export function parseStrictIsoDate(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  const match = trimmed.match(STRICT_ISO_DATE_RE);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return undefined;
  }
  return trimmed;
}

export function parseStrictIsoTime24(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!STRICT_ISO_TIME_24_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function validateIanaTimeZoneStrict(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.length > MAX_TIMEZONE_LENGTH ||
    !IANA_ZONE_NAME_RE.test(trimmed)
  ) {
    return undefined;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed });
    return trimmed;
  } catch {
    return undefined;
  }
}

export function parseDraftSchemaVersion(value: unknown): number | undefined {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < MIN_VERSIONED_SCHEMA ||
    value > MAX_VERSIONED_SCHEMA
  ) {
    return undefined;
  }
  return value;
}

export function isSafePublicHttpsUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 320) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (PRIVATE_HOST_RE.test(parsed.hostname)) return false;
    if (!parsed.hostname.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates and sanitizes an untrusted short-link POST body on the server.
 *
 * - Preserves exact legacy key order and omits new fields when absent so legacy
 *   Turkish payloads serialize identically and keep deterministic short codes.
 * - Rejects malformed `il`, `ed`, `etm`, `tz`, or `sv` values with `null` (HTTP 400).
 * - Drops unknown keys (including `contentOrigin` or account metadata).
 */
export function sanitizeShortPayloadForStorage(
  raw: unknown,
  validTemplateIds?: ReadonlySet<string>
): StoredShortInvitation | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const safeStr = (val: unknown, maxLen: number): string =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : '';

  const t = safeStr(input.t, 48);
  const f = safeStr(input.f, 24);
  const a = safeStr(input.a, 24);
  if (!SHORT_ID_RE.test(t) || !SHORT_ID_RE.test(f) || !SHORT_ID_RE.test(a)) {
    return null;
  }
  if (validTemplateIds && validTemplateIds.size > 0 && !validTemplateIds.has(t)) {
    return null;
  }

  // Strict server-side validation for newly introduced multilingual & schedule fields.
  // When absent (`undefined`), legacy payloads pass untouched without adding new keys.
  let il: SharedInvitationLocale | undefined;
  if (input.il !== undefined) {
    if (typeof input.il !== 'string' || !isWhitelistedInvitationLocale(input.il.trim())) {
      return null;
    }
    il = input.il.trim() as SharedInvitationLocale;
  }

  let ed: string | undefined;
  if (input.ed !== undefined) {
    ed = parseStrictIsoDate(input.ed);
    if (!ed) return null;
  }

  let etm: string | undefined;
  if (input.etm !== undefined) {
    etm = parseStrictIsoTime24(input.etm);
    if (!etm) return null;
  }

  let tz: string | undefined;
  if (input.tz !== undefined) {
    tz = validateIanaTimeZoneStrict(input.tz);
    if (!tz) return null;
  }

  let sv: number | undefined;
  if (input.sv !== undefined) {
    sv = parseDraftSchemaVersion(input.sv);
    if (sv === undefined) return null;
  }

  const tc = typeof input.tc === 'string' && HEX_COLOR_RE.test(input.tc) ? input.tc : '#A5875A';
  const bg = typeof input.bg === 'string' && HEX_COLOR_RE.test(input.bg) ? input.bg : '#FAF6EE';
  const mRaw = safeStr(input.m, 32);
  const m = mRaw && SHORT_ID_RE.test(mRaw) ? mRaw : undefined;
  const sc = input.sc === 'left' || input.sc === 'right' ? input.sc : undefined;
  const p =
    typeof input.p === 'string' &&
    input.p.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    PHOTO_DATA_URL_RE.test(input.p)
      ? input.p
      : undefined;

  const teRaw = safeStr(input.te, 32);
  const te = teRaw && SHORT_ID_RE.test(teRaw) ? teRaw : undefined;
  const td =
    input.td === 'left' || input.td === 'right' || input.td === 'up' || input.td === 'down'
      ? input.td
      : undefined;
  const ti =
    typeof input.ti === 'number' && Number.isFinite(input.ti)
      ? Math.round(Math.max(20, Math.min(100, input.ti)))
      : undefined;
  const ts =
    typeof input.ts === 'number' && Number.isFinite(input.ts)
      ? Number(Math.max(0.9, Math.min(4.2, input.ts)).toFixed(2))
      : undefined;
  const tr = typeof input.tr === 'boolean' ? input.tr : undefined;
  const cd = typeof input.cd === 'boolean' ? input.cd : undefined;
  const mu = isSafePublicHttpsUrl(input.mu) ? String(input.mu).trim() : undefined;
  const mn = mu ? safeStr(input.mn, 60) || undefined : undefined;

  return {
    v: 1,
    t,
    et: safeStr(input.et, 40) || 'Düğün',
    n: safeStr(input.n, 80) || 'Davetiye',
    s: safeStr(input.s, 260),
    d: safeStr(input.d, 50),
    tm: safeStr(input.tm, 40),
    vn: safeStr(input.vn, 140),
    tc,
    bg,
    f,
    a,
    ...(m ? { m } : {}),
    ...(sc ? { sc } : {}),
    ...(p ? { p } : {}),
    ...(te ? { te } : {}),
    ...(td ? { td } : {}),
    ...(ti !== undefined ? { ti } : {}),
    ...(ts !== undefined ? { ts } : {}),
    ...(tr !== undefined ? { tr } : {}),
    ...(cd !== undefined ? { cd } : {}),
    ...(mu ? { mu } : {}),
    ...(mn ? { mn } : {}),
    ...(il ? { il } : {}),
    ...(ed ? { ed } : {}),
    ...(etm ? { etm } : {}),
    ...(tz ? { tz } : {}),
    ...(sv !== undefined ? { sv } : {}),
  };
}

export function encodeHashBytesToShortCode(hashBytes: Uint8Array, length = 7): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += SHORT_CODE_ALPHABET[hashBytes[i] % SHORT_CODE_ALPHABET.length];
  }
  return code;
}

export interface ShortCodeResolution {
  code: string;
  isNew: boolean;
  collided: boolean;
}

/**
 * Resolves a deterministic short code for `payload` without ever overwriting an
 * existing different invitation on hash collision.
 *
 * - Normal case: exact legacy 7-char code derived from `sha256(JSON.stringify(payload))`.
 * - Idempotent duplicate: returns the same existing code without mutating the store.
 * - Hash collision with a different invitation: preserves the existing entry untouched
 *   and derives a deterministic salted 8-char (or random 10-char) code.
 */
export function resolveShortCodeForStore(
  store: Map<string, StoredShortInvitation>,
  payload: StoredShortInvitation,
  sha256: (input: string) => Uint8Array,
  randomHex?: () => string
): ShortCodeResolution {
  const serialized = JSON.stringify(payload);
  const baseCode = encodeHashBytesToShortCode(sha256(serialized), 7);
  const existingBase = store.get(baseCode);

  if (!existingBase) {
    return { code: baseCode, isNew: true, collided: false };
  }
  if (JSON.stringify(existingBase) === serialized) {
    return { code: baseCode, isNew: false, collided: false };
  }

  // Deterministic salted probe on hash collision — existing entry is never overwritten
  for (let attempt = 1; attempt <= 64; attempt += 1) {
    const candidate = encodeHashBytesToShortCode(sha256(`${serialized}#c${attempt}`), 8);
    const existing = store.get(candidate);
    if (!existing) {
      return { code: candidate, isNew: true, collided: true };
    }
    if (JSON.stringify(existing) === serialized) {
      return { code: candidate, isNew: false, collided: true };
    }
  }

  if (randomHex) {
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const candidate = encodeHashBytesToShortCode(
        sha256(`${serialized}#r${randomHex()}`),
        10
      );
      if (!store.has(candidate)) {
        return { code: candidate, isNew: true, collided: true };
      }
    }
  }

  throw new Error('Unable to allocate unique short code.');
}
