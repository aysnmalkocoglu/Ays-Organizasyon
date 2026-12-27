import { resolveInvitationLocale } from './index';
import type { InvitationLocale } from './types';

export interface CalendarDate {
  year: number;
  month: number; // 1 - 12
  day: number; // 1 - 31
}

export interface ClockTime {
  hour: number; // 0 - 23
  minute: number; // 0 - 59
}

export type NumericDateOrder = 'auto' | 'dmy' | 'mdy';

export interface ParseDateOptions {
  /**
   * Explicit order for slash/dash numeric dates like `05/06/2027`.
   * Default `'auto'` rejects ambiguous numeric dates instead of guessing.
   */
  numericOrder?: NumericDateOrder;
  /**
   * Separate explicit compatibility policy for legacy Turkish invitations
   * where `DD/MM/YYYY` and `DD-MM-YYYY` were historically parsed as DMY.
   */
  legacyTurkishCompat?: boolean;
}

export type ParsedDateFormat =
  | 'iso-ymd'
  | 'numeric-dmy'
  | 'numeric-mdy'
  | 'textual-dmy'
  | 'textual-mdy';

export type DateParseResult =
  | {
      status: 'valid';
      date: CalendarDate;
      iso: string;
      format: ParsedDateFormat;
      raw: string;
    }
  | {
      status: 'missing';
      raw: string;
    }
  | {
      status: 'ambiguous';
      reason: 'ambiguous-numeric-date';
      candidates: [CalendarDate, CalendarDate];
      raw: string;
    }
  | {
      status: 'invalid';
      reason:
        | 'invalid-calendar-date'
        | 'invalid-iso-format'
        | 'unrecognized-date';
      raw: string;
    };

export type TimeParseResult =
  | {
      status: 'valid';
      time: ClockTime;
      iso24: string;
      format: '24h' | '12h';
      description: string | null;
      raw: string;
    }
  | {
      status: 'missing';
      description: string | null;
      raw: string;
    }
  | {
      status: 'ambiguous';
      reason: 'multiple-times';
      candidates: ClockTime[];
      raw: string;
    }
  | {
      status: 'invalid';
      reason: 'invalid-time-range' | 'invalid-iso-time-format';
      raw: string;
    };

export interface ScheduleInput {
  date?: string;
  time?: string;
  eventDateIso?: string;
  eventTime24?: string;
  eventTimeZone?: string;
  invitationLocale?: InvitationLocale;
}

export interface ResolvedSchedule {
  locale: InvitationLocale;
  dateSource: 'exact-iso' | 'free-text' | 'none';
  timeSource: 'exact-24h' | 'free-text' | 'none';
  dateResult: DateParseResult;
  timeResult: TimeParseResult;
  /**
   * True when both a valid `eventDateIso` and a parseable free-text `date`
   * exist and refer to different calendar days.
   */
  hasDateMismatch: boolean;
  /**
   * True when both a valid `eventTime24` and a parseable free-text `time`
   * exist and refer to different clock times.
   */
  hasTimeMismatch: boolean;
  freeTextDateResult: DateParseResult;
  freeTextTimeResult: TimeParseResult;
}

export interface ScheduleFieldPatch {
  date?: string;
  time?: string;
  eventDateIso?: string;
  eventTime24?: string;
  eventTimeZone?: string;
}

const ARABIC_INDIC_ZERO = 0x0660;
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0;

/**
 * Normalizes Eastern Arabic (٠-٩) and Persian (۰-۹) digits into ASCII 0-9
 * for parsing without ever mutating the caller's original string.
 */
export function normalizeNumerals(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) {
      out += String(code - ARABIC_INDIC_ZERO);
    } else if (
      code >= EXTENDED_ARABIC_INDIC_ZERO &&
      code <= EXTENDED_ARABIC_INDIC_ZERO + 9
    ) {
      out += String(code - EXTENDED_ARABIC_INDIC_ZERO);
    } else {
      out += input[i];
    }
  }
  return out;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return 0;
  }
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1000 || year > 9999) return false;
  if (month < 1 || month > 12) return false;
  const maxDay = daysInMonth(year, month);
  return day >= 1 && day <= maxDay;
}

export function formatCalendarDateIso(date: CalendarDate): string {
  const y = String(date.year).padStart(4, '0');
  const m = String(date.month).padStart(2, '0');
  const d = String(date.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatClockTime24(time: ClockTime): string {
  const h = String(time.hour).padStart(2, '0');
  const m = String(time.minute).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Strips Arabic diacritics/tatweel, normalizes alef variants, and lowercases
 * for month dictionary lookup only.
 */
function normalizeMonthLookupToken(token: string): string {
  return token
    .normalize('NFC')
    .replace(/[\u0640\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\.+$/g, '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .trim();
}

const RAW_SINGLE_WORD_MONTHS: Record<string, number> = {
  // Turkish (tr)
  ocak: 1, oca: 1,
  şubat: 2, subat: 2, şub: 2, sub: 2,
  mart: 3, mar: 3,
  nisan: 4, nis: 4,
  mayıs: 5, mayis: 5, may: 5,
  haziran: 6, haz: 6,
  temmuz: 7, tem: 7,
  ağustos: 8, agustos: 8, ağu: 8, agu: 8,
  eylül: 9, eylul: 9, eyl: 9,
  ekim: 10, eki: 10,
  kasım: 11, kasim: 11, kas: 11,
  aralık: 12, aralik: 12, ara: 12,

  // English (en)
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3,
  april: 4, apr: 4,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,

  // German (de)
  januar: 1, jänner: 1, jaenner: 1, jän: 1,
  februar: 2,
  märz: 3, maerz: 3, mrz: 3, mär: 3,
  mai: 5,
  juni: 6,
  juli: 7,
  oktober: 10, okt: 10,
  dezember: 12, dez: 12,

  // Spanish (es)
  enero: 1, ene: 1,
  febrero: 2,
  marzo: 3,
  abril: 4, abr: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8, ago: 8,
  septiembre: 9, setiembre: 9, set: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12, dic: 12,

  // Italian (it)
  gennaio: 1, gen: 1,
  febbraio: 2,
  aprile: 4,
  maggio: 5, mag: 5,
  giugno: 6, giu: 6,
  luglio: 7, lug: 7,
  settembre: 9, sett: 9,
  ottobre: 10, ott: 10,
  novembre: 11,
  dicembre: 12,

  // Russian (ru) — nominative, genitive, and standard abbreviations
  январь: 1, января: 1, янв: 1,
  февраль: 2, февраля: 2, фев: 2, февр: 2,
  март: 3, марта: 3, мар: 3,
  апрель: 4, апреля: 4, апр: 4,
  май: 5, мая: 5,
  июнь: 6, июня: 6, июн: 6,
  июль: 7, июля: 7, июл: 7,
  август: 8, августа: 8, авг: 8,
  сентябрь: 9, сентября: 9, сен: 9, сент: 9,
  октябрь: 10, октября: 10, окт: 10,
  ноябрь: 11, ноября: 11, ноя: 11, нояб: 11,
  декабрь: 12, декабря: 12, дек: 12,

  // Arabic (ar) — Egyptian/Gulf, Levant, and Maghreb Gregorian variants
  يناير: 1, جانفي: 1,
  فبراير: 2, شباط: 2, فيفري: 2,
  مارس: 3, آذار: 3, اذار: 3,
  أبريل: 4, ابريل: 4, إبريل: 4, نيسان: 4, أفريل: 4, افريل: 4,
  مايو: 5, أيار: 5, ايار: 5, ماي: 5,
  يونيو: 6, يونية: 6, حزيران: 6, جوان: 6,
  يوليو: 7, يولية: 7, تموز: 7, جويلية: 7,
  أغسطس: 8, اغسطس: 8, آب: 8, أوت: 8, اوت: 8,
  سبتمبر: 9, أيلول: 9, ايلول: 9, شتنبر: 9,
  أكتوبر: 10, اكتوبر: 10,
  نوفمبر: 11, نونبر: 11,
  ديسمبر: 12, دجنبر: 12,
};

const RAW_TWO_WORD_MONTHS: Record<string, number> = {
  'كانون الثاني': 1,
  'كانون ثاني': 1,
  'تشرين الأول': 10,
  'تشرين اول': 10,
  'تشرين الثاني': 11,
  'تشرين ثاني': 11,
  'كانون الأول': 12,
  'كانون اول': 12,
};

const SINGLE_WORD_MONTH_LOOKUP = new Map<string, number>();
for (const [key, month] of Object.entries(RAW_SINGLE_WORD_MONTHS)) {
  SINGLE_WORD_MONTH_LOOKUP.set(normalizeMonthLookupToken(key), month);
}

const TWO_WORD_MONTH_LOOKUP = new Map<string, number>();
for (const [key, month] of Object.entries(RAW_TWO_WORD_MONTHS)) {
  const normalized = key
    .split(/\s+/)
    .map(normalizeMonthLookupToken)
    .join(' ');
  TWO_WORD_MONTH_LOOKUP.set(normalized, month);
}

/**
 * Resolves a localized month name (1-12) across all 7 supported languages,
 * including Russian genitive forms and regional Arabic Gregorian month names.
 */
export function lookupMonthNumber(phrase: string): number | null {
  const parts = phrase.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.length === 2) {
    const twoKey = parts.map(normalizeMonthLookupToken).join(' ');
    return TWO_WORD_MONTH_LOOKUP.get(twoKey) ?? null;
  }
  if (parts.length === 1) {
    return SINGLE_WORD_MONTH_LOOKUP.get(normalizeMonthLookupToken(parts[0])) ?? null;
  }
  return null;
}

/**
 * Strictly validates an ISO-8601 calendar date string (`YYYY-MM-DD`).
 */
export function parseIsoDate(isoInput: string | undefined | null): DateParseResult {
  const raw = typeof isoInput === 'string' ? isoInput : '';
  const trimmed = normalizeNumerals(raw).trim();
  if (!trimmed) {
    return { status: 'missing', raw };
  }
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { status: 'invalid', reason: 'invalid-iso-format', raw };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    return { status: 'invalid', reason: 'invalid-calendar-date', raw };
  }
  const date: CalendarDate = { year, month, day };
  return {
    status: 'valid',
    date,
    iso: formatCalendarDateIso(date),
    format: 'iso-ymd',
    raw,
  };
}

/**
 * Strictly validates an exact 24-hour clock string (`HH:mm`).
 */
export function parseIsoTime24(timeInput: string | undefined | null): TimeParseResult {
  const raw = typeof timeInput === 'string' ? timeInput : '';
  const trimmed = normalizeNumerals(raw).trim();
  if (!trimmed) {
    return { status: 'missing', description: null, raw };
  }
  const match = trimmed.match(/^(\d{2}):(\d{2})$/);
  if (!match) {
    return { status: 'invalid', reason: 'invalid-iso-time-format', raw };
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { status: 'invalid', reason: 'invalid-time-range', raw };
  }
  const time: ClockTime = { hour, minute };
  return {
    status: 'valid',
    time,
    iso24: formatClockTime24(time),
    format: '24h',
    description: null,
    raw,
  };
}

function buildValidatedDateResult(
  year: number,
  month: number,
  day: number,
  format: ParsedDateFormat,
  raw: string
): DateParseResult {
  if (!isValidCalendarDate(year, month, day)) {
    return { status: 'invalid', reason: 'invalid-calendar-date', raw };
  }
  const date: CalendarDate = { year, month, day };
  return {
    status: 'valid',
    date,
    iso: formatCalendarDateIso(date),
    format,
    raw,
  };
}

/**
 * Parses a date string across all 7 languages and numeric formats without
 * mutating the input or guessing ambiguous dates.
 */
export function parseDateString(
  input: string | undefined | null,
  options: ParseDateOptions = {}
): DateParseResult {
  const raw = typeof input === 'string' ? input : '';
  const trimmed = normalizeNumerals(raw).trim();
  if (!trimmed) {
    return { status: 'missing', raw };
  }

  // 1. ISO YYYY-MM-DD (always unambiguous)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return buildValidatedDateResult(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
      'iso-ymd',
      raw
    );
  }

  // 2. Numeric DD.MM.YYYY / DD/MM/YYYY / DD-MM-YYYY / MM/DD/YYYY
  const numericMatch = trimmed.match(/^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/);
  if (numericMatch) {
    const first = Number(numericMatch[1]);
    const sep = numericMatch[2];
    const second = Number(numericMatch[3]);
    const year = Number(numericMatch[4]);
    const order: NumericDateOrder =
      options.numericOrder ?? (options.legacyTurkishCompat ? 'dmy' : 'auto');

    // Explicit DMY or MDY policy
    if (order === 'dmy') {
      return buildValidatedDateResult(year, second, first, 'numeric-dmy', raw);
    }
    if (order === 'mdy') {
      return buildValidatedDateResult(year, first, second, 'numeric-mdy', raw);
    }

    // Dot-separated numeric format (DD.MM.YYYY) is unambiguous DMY standard
    if (sep === '.') {
      return buildValidatedDateResult(year, second, first, 'numeric-dmy', raw);
    }

    // Slash or dash with auto order: accept only when unambiguously distinguishable
    if (first > 12 && second >= 1 && second <= 12) {
      return buildValidatedDateResult(year, second, first, 'numeric-dmy', raw);
    }
    if (second > 12 && first >= 1 && first <= 12) {
      return buildValidatedDateResult(year, first, second, 'numeric-mdy', raw);
    }
    if (first === second && first >= 1 && first <= 12) {
      return buildValidatedDateResult(year, second, first, 'numeric-dmy', raw);
    }
    if (first >= 1 && first <= 12 && second >= 1 && second <= 12 && first !== second) {
      return {
        status: 'ambiguous',
        reason: 'ambiguous-numeric-date',
        candidates: [
          { year, month: second, day: first },
          { year, month: first, day: second },
        ],
        raw,
      };
    }

    return { status: 'invalid', reason: 'invalid-calendar-date', raw };
  }

  // 3. Textual dates across all 7 languages
  // Clean punctuation separators while keeping letters, digits, spaces
  const cleaned = trimmed
    .replace(/[،,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawTokens = cleaned.split(' ').filter(Boolean);

  // Locate month token (prefer 2-word Arabic Levant month names first)
  let monthIndex = -1;
  let monthSpan = 1;
  let monthNumber: number | null = null;

  for (let i = 0; i < rawTokens.length; i++) {
    if (i + 1 < rawTokens.length) {
      const twoWord = lookupMonthNumber(`${rawTokens[i]} ${rawTokens[i + 1]}`);
      if (twoWord !== null) {
        monthIndex = i;
        monthSpan = 2;
        monthNumber = twoWord;
        break;
      }
    }
    const singleWord = lookupMonthNumber(rawTokens[i]);
    if (singleWord !== null) {
      monthIndex = i;
      monthSpan = 1;
      monthNumber = singleWord;
      break;
    }
  }

  if (monthNumber === null || monthIndex === -1) {
    return { status: 'invalid', reason: 'unrecognized-date', raw };
  }

  // Filter out connector prepositions like Spanish "de" / "del" and trailing year markers ("г.", "م")
  const numericTokens: { index: number; value: number; digits: number }[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    if (i >= monthIndex && i < monthIndex + monthSpan) continue;
    const stripped = rawTokens[i].replace(/\.$/g, '');
    if (/^\d{1,4}$/.test(stripped)) {
      numericTokens.push({
        index: i,
        value: Number(stripped),
        digits: stripped.length,
      });
    }
  }

  const yearToken = numericTokens.find((t) => t.digits === 4);
  const dayTokens = numericTokens.filter((t) => t !== yearToken && t.digits <= 2);

  if (!yearToken || dayTokens.length !== 1) {
    return { status: 'invalid', reason: 'unrecognized-date', raw };
  }

  const dayToken = dayTokens[0];
  const format: ParsedDateFormat =
    dayToken.index < monthIndex ? 'textual-dmy' : 'textual-mdy';

  return buildValidatedDateResult(
    yearToken.value,
    monthNumber,
    dayToken.value,
    format,
    raw
  );
}

/**
 * Separate compatibility helper preserving legacy Turkish DD/MM/YYYY and
 * DD-MM-YYYY behavior for existing Turkish invitations.
 */
export function parseLegacyTurkishDate(
  input: string | undefined | null
): DateParseResult {
  return parseDateString(input, { legacyTurkishCompat: true });
}

interface TimeMatchCandidate {
  time: ClockTime;
  format: '24h' | '12h';
  start: number;
  end: number;
}

function classifyArabicMeridiem(token: string): 'am' | 'pm' | null {
  const clean = token
    .normalize('NFC')
    .replace(/[\u0640\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\.+$/g, '')
    .trim();
  if (clean === 'صباحا' || clean === 'صباح' || clean === 'ص') return 'am';
  if (clean === 'مساء' || clean === 'مساءا' || clean === 'م') return 'pm';
  return null;
}

function resolve12Hour(hour: number, minute: number, meridiem: 'am' | 'pm'): ClockTime | null {
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
    return null;
  }
  let h24 = hour % 12;
  if (meridiem === 'pm') h24 += 12;
  return { hour: h24, minute };
}

function extractDescriptionFromTime(raw: string, matchStart: number, matchEnd: number): string | null {
  const before = raw.slice(0, matchStart);
  const after = raw.slice(matchEnd);
  const combined = `${before} ${after}`
    .replace(/^[\s·•|,\-–—/]+/, '')
    .replace(/[\s·•|,\-–—/]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return combined.length > 0 ? combined : null;
}

/**
 * Parses 24h (`19:00`, `19.00`) and 12h (`7:00 PM`, `٧:٠٠ مساءً`) times
 * while preserving surrounding event descriptions (`19:00 · Kokteyl`),
 * rejecting invalid or ambiguous multi-time strings, and never inventing
 * a default time when none is present.
 */
export function parseTimeString(input: string | undefined | null): TimeParseResult {
  const raw = typeof input === 'string' ? input : '';
  const normalized = normalizeNumerals(raw);
  const trimmed = normalized.trim();
  if (!trimmed) {
    return { status: 'missing', description: null, raw };
  }

  // Mask out full numeric dates (DD.MM.YYYY or YYYY-MM-DD) so they are never misread as HH.MM
  const masked = normalized
    .replace(/\b\d{4}[./-]\d{1,2}[./-]\d{1,2}\b/g, (m) => ' '.repeat(m.length))
    .replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/g, (m) => ' '.repeat(m.length));

  // Match HH:MM or HH.MM with optional Latin AM/PM or Arabic صباحاً/مساءً
  const timeTokenRe =
    /(?<![\d:.])(\d{1,2})([:.])(\d{2})(?!\d)(?:\s*(a\.?m\.?|p\.?m\.?|صباح[\u064B-\u065F\u0670ا]*|مساء[\u064B-\u065F\u0670ا]*|[صم](?=\s|$|[.,·•\-–—])))?/giu;

  const validMatches: TimeMatchCandidate[] = [];
  let hasInvalidRange = false;

  for (const match of masked.matchAll(timeTokenRe)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const rawHour = Number(match[1]);
    const rawMinute = Number(match[3]);
    const meridiemRaw = match[4]?.trim();

    if (meridiemRaw) {
      const lower = meridiemRaw.toLowerCase().replace(/\./g, '');
      const meridiem: 'am' | 'pm' | null =
        lower === 'am'
          ? 'am'
          : lower === 'pm'
            ? 'pm'
            : classifyArabicMeridiem(meridiemRaw);

      if (meridiem) {
        const resolved = resolve12Hour(rawHour, rawMinute, meridiem);
        if (!resolved) {
          hasInvalidRange = true;
          continue;
        }
        validMatches.push({ time: resolved, format: '12h', start, end });
        continue;
      }
    }

    if (rawHour < 0 || rawHour > 23 || rawMinute < 0 || rawMinute > 59) {
      hasInvalidRange = true;
      continue;
    }

    validMatches.push({
      time: { hour: rawHour, minute: rawMinute },
      format: '24h',
      start,
      end,
    });
  }

  if (hasInvalidRange) {
    return { status: 'invalid', reason: 'invalid-time-range', raw };
  }

  if (validMatches.length === 0) {
    return {
      status: 'missing',
      description: raw.trim() || null,
      raw,
    };
  }

  // Deduplicate identical times; reject multiple distinct times as ambiguous
  const uniqueByIso = new Map<string, TimeMatchCandidate>();
  for (const cand of validMatches) {
    const key = formatClockTime24(cand.time);
    if (!uniqueByIso.has(key)) {
      uniqueByIso.set(key, cand);
    }
  }

  if (uniqueByIso.size > 1) {
    return {
      status: 'ambiguous',
      reason: 'multiple-times',
      candidates: [...uniqueByIso.values()].map((c) => c.time),
      raw,
    };
  }

  const chosen = validMatches[0];
  return {
    status: 'valid',
    time: chosen.time,
    iso24: formatClockTime24(chosen.time),
    format: chosen.format,
    description: extractDescriptionFromTime(raw, chosen.start, chosen.end),
    raw,
  };
}

/**
 * Resolves an invitation's date and time prioritizing exact fields
 * (`eventDateIso`, `eventTime24`) over free-text (`date`, `time`), while
 * flagging invalid exact fields and detecting mismatches against free text.
 */
export function resolveInvitationSchedule(
  data: ScheduleInput,
  options: ParseDateOptions = {}
): ResolvedSchedule {
  const locale = resolveInvitationLocale(data.invitationLocale);
  const freeTextDateResult = parseDateString(data.date, options);
  const freeTextTimeResult = parseTimeString(data.time);

  const hasExactDate =
    typeof data.eventDateIso === 'string' && data.eventDateIso.trim().length > 0;
  const hasExactTime =
    typeof data.eventTime24 === 'string' && data.eventTime24.trim().length > 0;

  const dateResult = hasExactDate
    ? parseIsoDate(data.eventDateIso)
    : freeTextDateResult;
  const timeResult = hasExactTime
    ? parseIsoTime24(data.eventTime24)
    : freeTextTimeResult;

  const dateSource: ResolvedSchedule['dateSource'] = hasExactDate
    ? 'exact-iso'
    : freeTextDateResult.status === 'missing'
      ? 'none'
      : 'free-text';

  const timeSource: ResolvedSchedule['timeSource'] = hasExactTime
    ? 'exact-24h'
    : freeTextTimeResult.status === 'missing'
      ? 'none'
      : 'free-text';

  const hasDateMismatch =
    hasExactDate &&
    dateResult.status === 'valid' &&
    freeTextDateResult.status === 'valid' &&
    dateResult.iso !== freeTextDateResult.iso;

  const hasTimeMismatch =
    hasExactTime &&
    timeResult.status === 'valid' &&
    freeTextTimeResult.status === 'valid' &&
    timeResult.iso24 !== freeTextTimeResult.iso24;

  return {
    locale,
    dateSource,
    timeSource,
    dateResult,
    timeResult,
    hasDateMismatch,
    hasTimeMismatch,
    freeTextDateResult,
    freeTextTimeResult,
  };
}

/**
 * Update contract for future form components: when free-text `date` or `time`
 * is edited directly without passing a synchronized exact field, stale
 * `eventDateIso` / `eventTime24` values are explicitly cleared so old exact
 * values can never silently override user edits.
 */
export function buildScheduleFieldUpdate(
  patch: ScheduleFieldPatch
): ScheduleFieldPatch {
  const next: ScheduleFieldPatch = { ...patch };

  if (
    Object.prototype.hasOwnProperty.call(patch, 'date') &&
    !Object.prototype.hasOwnProperty.call(patch, 'eventDateIso')
  ) {
    next.eventDateIso = undefined;
  }

  if (
    Object.prototype.hasOwnProperty.call(patch, 'time') &&
    !Object.prototype.hasOwnProperty.call(patch, 'eventTime24')
  ) {
    next.eventTime24 = undefined;
  }

  return next;
}
