import {
  isValidCalendarDate,
  parseDateString,
  parseIsoDate,
  parseIsoTime24,
  parseTimeString,
  type CalendarDate,
  type ClockTime,
  type ParseDateOptions,
} from './dateParser';
import { resolveInvitationLocale } from './index';
import type { InvitationLocale } from './types';

export interface FormatTimeOptions {
  /**
   * Optional explicit hour cycle override. Defaults to 24-hour (`h23`)
   * for consistent invitation display unless a 12-hour format is requested.
   */
  hour12?: boolean;
  /**
   * Numbering system override. Defaults to `'latn'` for crisp typography
   * across invitation display fonts unless caller explicitly opts out.
   */
  numberingSystem?: 'latn' | 'arab';
}

export interface FormatDateDisplayOptions {
  numberingSystem?: 'latn' | 'arab';
}

export type FormattedDateResolution =
  | {
      source: 'system-formatted';
      text: string;
      day: string;
      monthYear: string;
      iso: string;
    }
  | {
      source: 'user-custom-text';
      text: string;
      day: string;
      monthYear: string;
    };

export type FormattedTimeResolution =
  | {
      source: 'system-formatted';
      text: string;
      iso24: string;
    }
  | {
      source: 'user-custom-text';
      text: string;
    };

/**
 * Builds a BCP-47 locale tag explicitly anchored to the Gregorian calendar
 * (`-u-ca-gregory`) so Arabic locales never inadvertently format Hijri dates.
 */
export function buildGregorianLocaleTag(
  locale: unknown,
  numberingSystem: 'latn' | 'arab' = 'latn'
): string {
  const resolved = resolveInvitationLocale(locale);
  if (resolved === 'ar') {
    return `ar-EG-u-ca-gregory-nu-${numberingSystem}`;
  }
  return `${resolved}-u-ca-gregory-nu-${numberingSystem}`;
}

function calendarDateToUtcNoon(date: CalendarDate): Date | null {
  if (!isValidCalendarDate(date.year, date.month, date.day)) {
    return null;
  }
  // Anchor at 12:00 UTC so formatting with timeZone: 'UTC' is immune to DST/offset shifts
  return new Date(Date.UTC(date.year, date.month - 1, date.day, 12, 0, 0));
}

function clockTimeToUtcDate(time: ClockTime): Date | null {
  if (
    !Number.isInteger(time.hour) ||
    !Number.isInteger(time.minute) ||
    time.hour < 0 ||
    time.hour > 23 ||
    time.minute < 0 ||
    time.minute > 59
  ) {
    return null;
  }
  return new Date(Date.UTC(2027, 0, 1, time.hour, time.minute, 0));
}

function createFormatter(
  locale: unknown,
  options: Intl.DateTimeFormatOptions,
  numberingSystem: 'latn' | 'arab' = 'latn'
): Intl.DateTimeFormat {
  const tag = buildGregorianLocaleTag(locale, numberingSystem);
  return new Intl.DateTimeFormat(tag, {
    calendar: 'gregory',
    timeZone: 'UTC',
    ...options,
  });
}

/**
 * Formats a full localized Gregorian date (e.g. "12 Haziran 2027", "12 июня 2027 г.",
 * "12 يونيو 2027"). Uses Intl's contextual formatting so Russian full dates
 * automatically use the grammatical genitive month form ("июня").
 */
export function formatFullDate(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { day: 'numeric', month: 'long', year: 'numeric' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats a compact/short localized Gregorian date (e.g. "12 Haz 2027", "Jun 12, 2027").
 */
export function formatShortDate(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { day: 'numeric', month: 'short', year: 'numeric' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats the localized weekday name for a Gregorian calendar date.
 */
export function formatWeekday(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { weekday: 'long' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats the standalone month name (nominative in Russian: "июнь",
 * Gregorian in Arabic: "يونيو").
 */
export function formatMonthName(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { month: 'long' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats the day-of-month number.
 */
export function formatDayNumber(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { day: 'numeric' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats month and year together (e.g. "Haziran 2027", "июнь 2027 г.", "يونيو 2027").
 */
export function formatMonthYear(
  date: CalendarDate,
  locale?: unknown,
  options?: FormatDateDisplayOptions
): string {
  const utc = calendarDateToUtcNoon(date);
  if (!utc) return '';
  return createFormatter(
    locale,
    { month: 'long', year: 'numeric' },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats hours and minutes in the requested invitation locale.
 */
export function formatClockTime(
  time: ClockTime,
  locale?: unknown,
  options?: FormatTimeOptions
): string {
  const utc = clockTimeToUtcDate(time);
  if (!utc) return '';
  const hour12 = options?.hour12 ?? false;
  return createFormatter(
    locale,
    {
      hour: '2-digit',
      minute: '2-digit',
      hour12,
      ...(hour12 ? {} : { hourCycle: 'h23' }),
    },
    options?.numberingSystem
  ).format(utc);
}

/**
 * Formats a UTC instant as local hours and minutes in a specific IANA time zone.
 */
export function formatUtcInstantClockTime(
  utcDate: Date | number,
  timeZone: string,
  locale?: unknown,
  options?: FormatTimeOptions
): string {
  const ms = typeof utcDate === 'number' ? utcDate : utcDate.getTime();
  if (!Number.isFinite(ms)) return '';
  const hour12 = options?.hour12 ?? false;
  const tag = buildGregorianLocaleTag(locale, options?.numberingSystem);
  return new Intl.DateTimeFormat(tag, {
    calendar: 'gregory',
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12,
    ...(hour12 ? {} : { hourCycle: 'h23' }),
  }).format(new Date(ms));
}

function splitFreeTextDateForCard(raw: string): { day: string; monthYear: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { day: '', monthYear: '' };
  const tokens = trimmed.split(/\s+/);
  const dayIdx = tokens.findIndex((t) => /^\d{1,2}\.?$/.test(t));
  if (dayIdx === -1) {
    return { day: '', monthYear: trimmed };
  }
  return {
    day: tokens[dayIdx].replace(/\.$/, ''),
    monthYear: tokens.filter((_, i) => i !== dayIdx).join(' '),
  };
}

/**
 * Produces displayable date text while strictly separating system-formatted
 * dates (originating from exact `eventDateIso` or unambiguous numeric input)
 * from user-entered free-text dates (which are NEVER automatically rewritten).
 */
export function resolveDisplayDate(
  input: {
    date?: string;
    eventDateIso?: string;
    invitationLocale?: InvitationLocale;
  },
  options?: ParseDateOptions & FormatDateDisplayOptions
): FormattedDateResolution {
  const locale = resolveInvitationLocale(input.invitationLocale);

  // 1. Exact ISO field produces system-formatted localized output
  if (typeof input.eventDateIso === 'string' && input.eventDateIso.trim().length > 0) {
    const parsedExact = parseIsoDate(input.eventDateIso);
    if (parsedExact.status === 'valid') {
      return {
        source: 'system-formatted',
        text: formatFullDate(parsedExact.date, locale, options),
        day: formatDayNumber(parsedExact.date, locale, options),
        monthYear: formatMonthYear(parsedExact.date, locale, options),
        iso: parsedExact.iso,
      };
    }
  }

  const rawDate = typeof input.date === 'string' ? input.date.trim() : '';
  if (!rawDate) {
    return { source: 'user-custom-text', text: '', day: '', monthYear: '' };
  }

  // 2. Unambiguous pure numeric dates (ISO or DD.MM.YYYY / etc.) can be formatted
  const parsedFree = parseDateString(rawDate, options);
  if (
    parsedFree.status === 'valid' &&
    (parsedFree.format === 'iso-ymd' ||
      parsedFree.format === 'numeric-dmy' ||
      parsedFree.format === 'numeric-mdy')
  ) {
    return {
      source: 'system-formatted',
      text: formatFullDate(parsedFree.date, locale, options),
      day: formatDayNumber(parsedFree.date, locale, options),
      monthYear: formatMonthYear(parsedFree.date, locale, options),
      iso: parsedFree.iso,
    };
  }

  // 3. User-entered textual date is preserved verbatim without rewriting
  const split = splitFreeTextDateForCard(rawDate);
  return {
    source: 'user-custom-text',
    text: rawDate,
    day: split.day,
    monthYear: split.monthYear,
  };
}

/**
 * Produces displayable time text while strictly separating system-formatted
 * exact `eventTime24` from user-entered free-text `time` (such as
 * "19:00 · Kokteyl"), which is preserved verbatim without rewriting.
 */
export function resolveDisplayTime(
  input: {
    time?: string;
    eventTime24?: string;
    invitationLocale?: InvitationLocale;
  },
  options?: FormatTimeOptions
): FormattedTimeResolution {
  const locale = resolveInvitationLocale(input.invitationLocale);

  if (typeof input.eventTime24 === 'string' && input.eventTime24.trim().length > 0) {
    const parsedExact = parseIsoTime24(input.eventTime24);
    if (parsedExact.status === 'valid') {
      return {
        source: 'system-formatted',
        text: formatClockTime(parsedExact.time, locale, options),
        iso24: parsedExact.iso24,
      };
    }
  }

  const rawTime = typeof input.time === 'string' ? input.time.trim() : '';
  if (!rawTime) {
    return { source: 'user-custom-text', text: '' };
  }

  // If user entered a bare numeric time without description, still keep exact text
  // unless caller explicitly formats from parsed ClockTime; check purely for validity
  const parsed = parseTimeString(rawTime);
  if (parsed.status === 'valid' && parsed.description === null) {
    return {
      source: 'user-custom-text',
      text: rawTime,
    };
  }

  return {
    source: 'user-custom-text',
    text: rawTime,
  };
}
