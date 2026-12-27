import {
  formatInvitationMessage,
  formatInvitationPlural,
  getInvitationCopy,
  getTimeZoneWallParts,
  isValidCalendarDate,
  parseDateString,
  parseTimeString,
  resolveEventInstantWithLegacyPolicy,
  resolveInvitationLocale,
  resolveInvitationSchedule,
  type CalendarDate,
  type ClockTime,
  type InvitationLocale,
} from '../i18n/invitation';

export interface CountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  status: 'upcoming' | 'today' | 'past';
}

export interface CountdownTargetInput {
  date?: string;
  time?: string;
  eventDateIso?: string;
  eventTime24?: string;
  eventTimeZone?: string;
  invitationLocale?: InvitationLocale;
  draftSchemaVersion?: number;
}

export type CountdownTargetFailureReason =
  | 'missing-date'
  | 'invalid-date'
  | 'ambiguous-date'
  | 'missing-time'
  | 'invalid-time'
  | 'ambiguous-time'
  | 'missing-timezone'
  | 'invalid-timezone'
  | 'dst-non-existent'
  | 'dst-ambiguous';

export type CountdownTargetResolution =
  | {
      status: 'ready';
      mode: 'zoned-utc';
      targetMs: number;
      targetDate: Date;
      timeZone: string;
      calendarDate: CalendarDate;
      clockTime: ClockTime;
    }
  | {
      status: 'ready';
      mode: 'legacy-floating-local';
      targetMs: number;
      targetDate: Date;
      calendarDate: CalendarDate;
      clockTime: ClockTime;
    }
  | {
      status: 'unavailable';
      reason: CountdownTargetFailureReason;
    };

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

function hasNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseLegacyTimeParts(timeStr: string): { hours: number; minutes: number } {
  const match = (timeStr || '').match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
  if (!match) return { hours: 19, minutes: 0 };
  const hours = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const minutes = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  return { hours, minutes };
}

/**
 * Legacy Turkish invitation date & time parser preserved verbatim for backward
 * compatibility with existing Turkish records without exact ISO/IANA fields.
 * Supports formats like "19 Haziran 2027", "12.06.2027", "05/06/2027",
 * paired with times like "Cumartesi 19.30", "20:00", or empty time (default 19:00).
 */
export function parseLegacyInvitationDateTime(dateStr: string, timeStr = ''): Date | null {
  const cleanDate = (dateStr || '').trim();
  if (!cleanDate) return null;

  const { hours, minutes } = parseLegacyTimeParts(timeStr);

  // Numeric formats: DD.MM.YYYY, DD/MM/YYYY, DD-MM-YYYY
  const numericMatch = cleanDate.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (numericMatch) {
    const day = parseInt(numericMatch[1], 10);
    const month = parseInt(numericMatch[2], 10) - 1;
    let year = parseInt(numericMatch[3], 10);
    if (year < 100) year += 2000;
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const d = new Date(year, month, day, hours, minutes, 0, 0);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Textual Turkish formats: "19 Haziran 2027", "4 Eylül 2027"
  const normalized = cleanDate.toLocaleLowerCase('tr-TR');
  const yearMatch = normalized.match(/\b(20\d{2})\b/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1], 10);

  let monthIdx = -1;
  for (const [key, idx] of Object.entries(TURKISH_MONTHS)) {
    if (normalized.includes(key)) {
      monthIdx = idx;
      break;
    }
  }
  if (monthIdx === -1) return null;

  const withoutYear = normalized.replace(yearMatch[1], ' ');
  const dayMatch = withoutYear.match(/\b(\d{1,2})\b/);
  if (!dayMatch) return null;
  const day = parseInt(dayMatch[1], 10);
  if (day < 1 || day > 31) return null;

  const d = new Date(year, monthIdx, day, hours, minutes, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Backward-compatible alias for legacy callers passing raw `(dateStr, timeStr)`.
 */
export function parseInvitationDateTime(dateStr: string, timeStr = ''): Date | null {
  return parseLegacyInvitationDateTime(dateStr, timeStr);
}

function makeFloatingLocalReady(
  calendarDate: CalendarDate,
  clockTime: ClockTime
): CountdownTargetResolution {
  if (!isValidCalendarDate(calendarDate.year, calendarDate.month, calendarDate.day)) {
    return { status: 'unavailable', reason: 'invalid-date' };
  }
  const targetDate = new Date(
    calendarDate.year,
    calendarDate.month - 1,
    calendarDate.day,
    clockTime.hour,
    clockTime.minute,
    0,
    0
  );
  const targetMs = targetDate.getTime();
  if (!Number.isFinite(targetMs)) {
    return { status: 'unavailable', reason: 'invalid-date' };
  }
  return {
    status: 'ready',
    mode: 'legacy-floating-local',
    targetMs,
    targetDate,
    calendarDate,
    clockTime,
  };
}

/**
 * Unified, timezone-aware and multilingual countdown target resolver.
 *
 * Policy:
 * 1. If any exact/zoned field (`eventDateIso`, `eventTime24`, or `eventTimeZone`)
 *    is present, uses the strict independent schedule & IANA timezone engine.
 *    Never falls back to device timezone when `eventTimeZone` is invalid or DST-ambiguous/non-existent.
 * 2. Legacy records without exact/zoned fields and with default/Turkish locale
 *    preserve existing Turkish parsing behavior (floating local time, `DD/MM/YYYY` DMY,
 *    and 19:00 fallback when time is omitted), while also supporting multilingual dates
 *    if the legacy Turkish parser does not match.
 * 3. Non-Turkish invitations without exact/zoned fields use strict multilingual
 *    `parseDateString` + `parseTimeString` in `legacy-floating-local` mode without
 *    guessing ambiguous numeric dates or fabricating a timezone.
 */
export function resolveCountdownTarget(
  input: CountdownTargetInput
): CountdownTargetResolution {
  const hasExactDate = hasNonEmptyText(input.eventDateIso);
  const hasExactTime = hasNonEmptyText(input.eventTime24);
  const hasTimeZone = hasNonEmptyText(input.eventTimeZone);
  const isVersionedRecord =
    typeof input.draftSchemaVersion === 'number' && input.draftSchemaVersion >= 2;
  const hasNewScheduleField = hasExactDate || hasExactTime || hasTimeZone;

  if (hasNewScheduleField || isVersionedRecord) {
    const schedule = resolveInvitationSchedule(input, { numericOrder: 'auto' });

    if (schedule.dateResult.status === 'missing') {
      return { status: 'unavailable', reason: 'missing-date' };
    }
    if (schedule.dateResult.status === 'ambiguous') {
      return { status: 'unavailable', reason: 'ambiguous-date' };
    }
    if (schedule.dateResult.status === 'invalid') {
      return { status: 'unavailable', reason: 'invalid-date' };
    }

    if (schedule.timeResult.status === 'missing') {
      return { status: 'unavailable', reason: 'missing-time' };
    }
    if (schedule.timeResult.status === 'ambiguous') {
      return { status: 'unavailable', reason: 'ambiguous-time' };
    }
    if (schedule.timeResult.status === 'invalid') {
      return { status: 'unavailable', reason: 'invalid-time' };
    }

    // Versioned (v2+) records must never fall back silently to legacy device-local time
    // when no explicit IANA eventTimeZone is set — even for Turkish invitations.
    if (isVersionedRecord && !hasTimeZone) {
      return { status: 'unavailable', reason: 'missing-timezone' };
    }

    const instant = resolveEventInstantWithLegacyPolicy(
      schedule.dateResult.date,
      schedule.timeResult.time,
      input.eventTimeZone
    );

    if (instant.mode === 'legacy-floating-local') {
      return makeFloatingLocalReady(instant.localDate, instant.localTime);
    }

    const zoned = instant.result;
    if (zoned.status === 'valid') {
      return {
        status: 'ready',
        mode: 'zoned-utc',
        targetMs: zoned.utcMillis,
        targetDate: zoned.utcDate,
        timeZone: zoned.timeZone,
        calendarDate: zoned.localDate,
        clockTime: zoned.localTime,
      };
    }

    if (zoned.status === 'missing') {
      return { status: 'unavailable', reason: 'missing-timezone' };
    }
    if (zoned.status === 'non-existent') {
      return { status: 'unavailable', reason: 'dst-non-existent' };
    }
    if (zoned.status === 'ambiguous') {
      return { status: 'unavailable', reason: 'dst-ambiguous' };
    }
    if (zoned.reason === 'invalid-date') {
      return { status: 'unavailable', reason: 'invalid-date' };
    }
    if (zoned.reason === 'invalid-time') {
      return { status: 'unavailable', reason: 'invalid-time' };
    }
    return { status: 'unavailable', reason: 'invalid-timezone' };
  }

  // No exact/zoned fields present
  const rawDate = typeof input.date === 'string' ? input.date.trim() : '';
  if (!rawDate) {
    return { status: 'unavailable', reason: 'missing-date' };
  }

  const rawTime = typeof input.time === 'string' ? input.time : '';
  const isLegacyTurkishCandidate =
    input.invitationLocale === undefined || input.invitationLocale === 'tr';

  if (isLegacyTurkishCandidate) {
    // Check explicit invalid or ambiguous times first so corrupted times never clamp silently
    const parsedTime = parseTimeString(rawTime);
    if (parsedTime.status === 'invalid') {
      return { status: 'unavailable', reason: 'invalid-time' };
    }
    if (parsedTime.status === 'ambiguous') {
      return { status: 'unavailable', reason: 'ambiguous-time' };
    }

    const parsedDateLegacyCompat = parseDateString(rawDate, {
      legacyTurkishCompat: true,
    });
    if (parsedDateLegacyCompat.status === 'valid') {
      const clockTime: ClockTime =
        parsedTime.status === 'valid' ? parsedTime.time : { hour: 19, minute: 0 };
      return makeFloatingLocalReady(parsedDateLegacyCompat.date, clockTime);
    }

    if (parsedDateLegacyCompat.status === 'ambiguous') {
      return { status: 'unavailable', reason: 'ambiguous-date' };
    }
    if (
      parsedDateLegacyCompat.status === 'invalid' &&
      parsedDateLegacyCompat.reason === 'invalid-calendar-date'
    ) {
      return { status: 'unavailable', reason: 'invalid-date' };
    }

    // Fallback to verbatim legacy Turkish parser only if a legacy format was not matched above
    const legacyDate = parseLegacyInvitationDateTime(rawDate, rawTime);
    if (legacyDate && Number.isFinite(legacyDate.getTime())) {
      return {
        status: 'ready',
        mode: 'legacy-floating-local',
        targetMs: legacyDate.getTime(),
        targetDate: legacyDate,
        calendarDate: {
          year: legacyDate.getFullYear(),
          month: legacyDate.getMonth() + 1,
          day: legacyDate.getDate(),
        },
        clockTime: {
          hour: legacyDate.getHours(),
          minute: legacyDate.getMinutes(),
        },
      };
    }

    return { status: 'unavailable', reason: 'invalid-date' };
  }

  // Non-Turkish invitation without exact/zoned fields: strict multilingual parsing, no 19:00 guessing
  const parsedDate = parseDateString(rawDate, { numericOrder: 'auto' });
  if (parsedDate.status === 'missing') {
    return { status: 'unavailable', reason: 'missing-date' };
  }
  if (parsedDate.status === 'ambiguous') {
    return { status: 'unavailable', reason: 'ambiguous-date' };
  }
  if (parsedDate.status === 'invalid') {
    return { status: 'unavailable', reason: 'invalid-date' };
  }

  const parsedTime = parseTimeString(rawTime);
  if (parsedTime.status === 'missing') {
    return { status: 'unavailable', reason: 'missing-time' };
  }
  if (parsedTime.status === 'ambiguous') {
    return { status: 'unavailable', reason: 'ambiguous-time' };
  }
  if (parsedTime.status === 'invalid') {
    return { status: 'unavailable', reason: 'invalid-time' };
  }

  return makeFloatingLocalReady(parsedDate.date, parsedTime.time);
}

function buildCountdownFromDiff(
  diffMs: number,
  isSameDay: boolean
): CountdownSnapshot {
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: isSameDay ? 'today' : 'past',
    };
  }

  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.max(0, Math.floor(totalSeconds / 86400));
  const hours = Math.max(0, Math.floor((totalSeconds % 86400) / 3600));
  const minutes = Math.max(0, Math.floor((totalSeconds % 3600) / 60));
  const seconds = Math.max(0, totalSeconds % 60);

  return { days, hours, minutes, seconds, status: 'upcoming' };
}

/**
 * Computes a countdown snapshot for a resolved target (either exact UTC instant
 * with IANA event timezone, or legacy floating local Date).
 * Never produces negative values, NaN, or Infinity.
 */
export function computeCountdownForTarget(
  target: CountdownTargetResolution,
  nowMs: number = Date.now()
): CountdownSnapshot | null {
  if (target.status !== 'ready') return null;
  if (!Number.isFinite(target.targetMs) || !Number.isFinite(nowMs)) return null;

  const diff = target.targetMs - nowMs;
  if (diff <= 0) {
    let isSameDay = false;
    if (target.mode === 'zoned-utc') {
      const nowWall = getTimeZoneWallParts(nowMs, target.timeZone);
      isSameDay =
        nowWall.year === target.calendarDate.year &&
        nowWall.month === target.calendarDate.month &&
        nowWall.day === target.calendarDate.day;
    } else {
      const nowDate = new Date(nowMs);
      isSameDay =
        nowDate.getFullYear() === target.calendarDate.year &&
        nowDate.getMonth() + 1 === target.calendarDate.month &&
        nowDate.getDate() === target.calendarDate.day;
    }
    return buildCountdownFromDiff(diff, isSameDay);
  }

  return buildCountdownFromDiff(diff, false);
}

/**
 * Backward-compatible countdown calculation from a local `Date`.
 */
export function computeCountdown(target: Date, nowMs: number = Date.now()): CountdownSnapshot {
  const targetMs = target.getTime();
  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: 'past',
    };
  }

  const diff = targetMs - nowMs;
  if (diff <= 0) {
    const nowDate = new Date(nowMs);
    const isSameDay =
      nowDate.getFullYear() === target.getFullYear() &&
      nowDate.getMonth() === target.getMonth() &&
      nowDate.getDate() === target.getDate();
    return buildCountdownFromDiff(diff, isSameDay);
  }

  return buildCountdownFromDiff(diff, false);
}

/**
 * Formats an accessible, grammatically pluralized countdown announcement in
 * the requested independent invitation locale (never reading global i18next).
 */
export function formatCountdownAriaLabel(
  snap: CountdownSnapshot,
  locale?: unknown
): string {
  const resolvedLocale = resolveInvitationLocale(locale);
  const copy = getInvitationCopy(resolvedLocale);

  if (snap.status === 'today') {
    return copy.countdown.statusToday;
  }
  if (snap.status === 'past') {
    return copy.countdown.statusPast;
  }

  return formatInvitationMessage(copy.countdown.ariaRemaining, {
    days: formatInvitationPlural(copy.countdown.unitsPlural.days, snap.days, resolvedLocale),
    hours: formatInvitationPlural(copy.countdown.unitsPlural.hours, snap.hours, resolvedLocale),
    minutes: formatInvitationPlural(copy.countdown.unitsPlural.minutes, snap.minutes, resolvedLocale),
    seconds: formatInvitationPlural(copy.countdown.unitsPlural.seconds, snap.seconds, resolvedLocale),
  });
}

export function formatCountdownSummary(dateStr: string, timeStr = ''): string | null {
  const target = parseInvitationDateTime(dateStr, timeStr);
  if (!target) return null;
  const snap = computeCountdown(target);
  if (snap.status === 'today') return 'Etkinlik bugün!';
  if (snap.status === 'past') return 'Bu tarih geçti';
  if (snap.days === 0) return `Etkinliğe ${snap.hours} saat ${snap.minutes} dk kaldı`;
  return `Etkinliğe ${snap.days} gün ${snap.hours} saat kaldı`;
}
