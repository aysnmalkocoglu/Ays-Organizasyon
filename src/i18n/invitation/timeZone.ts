import {
  formatCalendarDateIso,
  formatClockTime24,
  isValidCalendarDate,
  type CalendarDate,
  type ClockTime,
} from './dateParser';

export interface ZonedWallDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface ZonedUtcCandidate {
  utcMillis: number;
  utcIso: string;
  offsetMinutes: number;
}

export type ZonedToUtcResult =
  | {
      status: 'valid';
      utcDate: Date;
      utcMillis: number;
      utcIso: string;
      offsetMinutes: number;
      timeZone: string;
      localDate: CalendarDate;
      localTime: ClockTime;
    }
  | {
      status: 'missing';
      reason: 'missing-timezone';
      localDate: CalendarDate;
      localTime: ClockTime;
    }
  | {
      status: 'invalid';
      reason: 'invalid-timezone' | 'invalid-date' | 'invalid-time';
      timeZone: string;
    }
  | {
      status: 'non-existent';
      reason: 'dst-spring-forward-gap';
      timeZone: string;
      localDate: CalendarDate;
      localTime: ClockTime;
    }
  | {
      status: 'ambiguous';
      reason: 'dst-fall-back-overlap';
      timeZone: string;
      localDate: CalendarDate;
      localTime: ClockTime;
      candidates: ZonedUtcCandidate[];
    };

export type EventInstantResolution =
  | {
      mode: 'zoned-utc';
      result: ZonedToUtcResult;
    }
  | {
      mode: 'legacy-floating-local';
      localDate: CalendarDate;
      localTime: ClockTime;
      localIsoWithoutZone: string;
    };

const IANA_ZONE_NAME_RE = /^(?:UTC|Etc\/UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/;

const wallFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getWallFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = wallFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      calendar: 'gregory',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    wallFormatterCache.set(timeZone, fmt);
  }
  return fmt;
}

/**
 * Validates an IANA time zone identifier via `Intl.DateTimeFormat` while
 * rejecting bare fixed UTC offsets such as `+03:00` or `GMT+2`.
 */
export function isValidIanaTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string') return false;
  const trimmed = timeZone.trim();
  if (!trimmed || !IANA_ZONE_NAME_RE.test(trimmed)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts exact Gregorian wall-clock components for a UTC timestamp in the
 * given IANA time zone, independent of the host process's system TZ.
 */
export function getTimeZoneWallParts(
  utcMillis: number,
  timeZone: string
): ZonedWallDateTime {
  const parts = getWallFormatter(timeZone).formatToParts(new Date(utcMillis));
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const part of parts) {
    switch (part.type) {
      case 'year':
        year = Number(part.value);
        break;
      case 'month':
        month = Number(part.value);
        break;
      case 'day':
        day = Number(part.value);
        break;
      case 'hour':
        hour = Number(part.value);
        break;
      case 'minute':
        minute = Number(part.value);
        break;
      case 'second':
        second = Number(part.value);
        break;
    }
  }

  // Guard against rare ICU implementations emitting 24 for midnight
  if (hour === 24) {
    hour = 0;
  }

  return { year, month, day, hour, minute, second };
}

function wallPartsToPseudoUtcMillis(parts: ZonedWallDateTime): number {
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
}

function getTimeZoneOffsetMillis(utcMillis: number, timeZone: string): number {
  const wall = getTimeZoneWallParts(utcMillis, timeZone);
  return wallPartsToPseudoUtcMillis(wall) - utcMillis;
}

function matchesTargetWall(
  wall: ZonedWallDateTime,
  date: CalendarDate,
  time: ClockTime
): boolean {
  return (
    wall.year === date.year &&
    wall.month === date.month &&
    wall.day === date.day &&
    wall.hour === time.hour &&
    wall.minute === time.minute &&
    wall.second === 0
  );
}

const HOUR_MS = 60 * 60 * 1000;
const PROBE_SHIFTS_HOURS = [-24, -12, -4, -2, -1, 0, 1, 2, 4, 12, 24];

/**
 * Converts a local event calendar date + clock time in an IANA time zone into
 * an exact UTC instant without fixed offsets and without relying on host TZ.
 *
 * Explicitly detects and reports:
 * - missing or invalid time zones / dates / times
 * - non-existent local times during DST spring-forward gaps
 * - ambiguous local times during DST fall-back overlaps (returning all candidates)
 */
export function zonedDateTimeToUtc(
  date: CalendarDate,
  time: ClockTime,
  timeZone: string | undefined | null
): ZonedToUtcResult {
  if (!isValidCalendarDate(date.year, date.month, date.day)) {
    return {
      status: 'invalid',
      reason: 'invalid-date',
      timeZone: typeof timeZone === 'string' ? timeZone : '',
    };
  }
  if (
    !Number.isInteger(time.hour) ||
    !Number.isInteger(time.minute) ||
    time.hour < 0 ||
    time.hour > 23 ||
    time.minute < 0 ||
    time.minute > 59
  ) {
    return {
      status: 'invalid',
      reason: 'invalid-time',
      timeZone: typeof timeZone === 'string' ? timeZone : '',
    };
  }
  if (typeof timeZone !== 'string' || timeZone.trim().length === 0) {
    return {
      status: 'missing',
      reason: 'missing-timezone',
      localDate: date,
      localTime: time,
    };
  }

  const tz = timeZone.trim();
  if (!isValidIanaTimeZone(tz)) {
    return {
      status: 'invalid',
      reason: 'invalid-timezone',
      timeZone: tz,
    };
  }

  const targetWallAsUtc = Date.UTC(
    date.year,
    date.month - 1,
    date.day,
    time.hour,
    time.minute,
    0
  );

  // Probe surrounding instants to discover every offset active near this wall time
  // (covers standard 1h DST, 30m DST like Australia/Lord_Howe, and extreme offsets).
  const candidateMillisSet = new Set<number>();
  for (const shiftHours of PROBE_SHIFTS_HOURS) {
    const probe = targetWallAsUtc + shiftHours * HOUR_MS;
    const offset1 = getTimeZoneOffsetMillis(probe, tz);
    const guess1 = targetWallAsUtc - offset1;
    const offset2 = getTimeZoneOffsetMillis(guess1, tz);
    const guess2 = targetWallAsUtc - offset2;
    candidateMillisSet.add(guess1);
    candidateMillisSet.add(guess2);
  }

  const matchedMillis: number[] = [];
  for (const candidateMs of candidateMillisSet) {
    const wall = getTimeZoneWallParts(candidateMs, tz);
    if (matchesTargetWall(wall, date, time)) {
      matchedMillis.push(candidateMs);
    }
  }

  matchedMillis.sort((a, b) => a - b);

  if (matchedMillis.length === 0) {
    return {
      status: 'non-existent',
      reason: 'dst-spring-forward-gap',
      timeZone: tz,
      localDate: date,
      localTime: time,
    };
  }

  if (matchedMillis.length > 1) {
    return {
      status: 'ambiguous',
      reason: 'dst-fall-back-overlap',
      timeZone: tz,
      localDate: date,
      localTime: time,
      candidates: matchedMillis.map((ms) => ({
        utcMillis: ms,
        utcIso: new Date(ms).toISOString(),
        offsetMinutes: Math.round((targetWallAsUtc - ms) / 60_000),
      })),
    };
  }

  const utcMillis = matchedMillis[0];
  return {
    status: 'valid',
    utcDate: new Date(utcMillis),
    utcMillis,
    utcIso: new Date(utcMillis).toISOString(),
    offsetMinutes: Math.round((targetWallAsUtc - utcMillis) / 60_000),
    timeZone: tz,
    localDate: date,
    localTime: time,
  };
}

/**
 * Projects a UTC instant into local calendar date + clock time for any viewer
 * IANA time zone.
 */
export function projectUtcInstantToTimeZone(
  utcDate: Date | number,
  viewerTimeZone: string
):
  | {
      status: 'valid';
      date: CalendarDate;
      time: ClockTime;
      dateIso: string;
      time24: string;
      timeZone: string;
    }
  | {
      status: 'invalid';
      reason: 'invalid-timezone' | 'invalid-utc-instant';
    } {
  const millis = typeof utcDate === 'number' ? utcDate : utcDate.getTime();
  if (!Number.isFinite(millis)) {
    return { status: 'invalid', reason: 'invalid-utc-instant' };
  }
  const tz = viewerTimeZone.trim();
  if (!isValidIanaTimeZone(tz)) {
    return { status: 'invalid', reason: 'invalid-timezone' };
  }

  const parts = getTimeZoneWallParts(millis, tz);
  const date: CalendarDate = {
    year: parts.year,
    month: parts.month,
    day: parts.day,
  };
  const time: ClockTime = {
    hour: parts.hour,
    minute: parts.minute,
  };
  return {
    status: 'valid',
    date,
    time,
    dateIso: formatCalendarDateIso(date),
    time24: formatClockTime24(time),
    timeZone: tz,
  };
}

/**
 * Compatibility contract for invitations with vs without `eventTimeZone`.
 * Never guesses or auto-assigns a time zone from UI locale, invitation locale,
 * IP address, or market code. Legacy invitations without `eventTimeZone`
 * explicitly stay in `'legacy-floating-local'` mode.
 */
export function resolveEventInstantWithLegacyPolicy(
  date: CalendarDate,
  time: ClockTime,
  eventTimeZone?: string | null
): EventInstantResolution {
  if (typeof eventTimeZone !== 'string' || eventTimeZone.trim().length === 0) {
    return {
      mode: 'legacy-floating-local',
      localDate: date,
      localTime: time,
      localIsoWithoutZone: `${formatCalendarDateIso(date)}T${formatClockTime24(time)}`,
    };
  }
  return {
    mode: 'zoned-utc',
    result: zonedDateTimeToUtc(date, time, eventTimeZone),
  };
}
