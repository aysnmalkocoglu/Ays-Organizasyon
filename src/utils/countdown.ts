export interface CountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  status: 'upcoming' | 'today' | 'past';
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

function parseTimeParts(timeStr: string): { hours: number; minutes: number } {
  const match = (timeStr || '').match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
  if (!match) return { hours: 19, minutes: 0 };
  const hours = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const minutes = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  return { hours, minutes };
}

/**
 * Parses Turkish invitation date & time strings into a local Date object.
 * Supports formats like "19 Haziran 2027", "12.06.2027", "12/06/2027",
 * paired with times like "Cumartesi 19.30" or "20:00".
 */
export function parseInvitationDateTime(dateStr: string, timeStr = ''): Date | null {
  const cleanDate = (dateStr || '').trim();
  if (!cleanDate) return null;

  const { hours, minutes } = parseTimeParts(timeStr);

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

export function computeCountdown(target: Date, nowMs: number = Date.now()): CountdownSnapshot {
  const diff = target.getTime() - nowMs;

  if (diff <= 0) {
    const nowDate = new Date(nowMs);
    const isSameDay =
      nowDate.getFullYear() === target.getFullYear() &&
      nowDate.getMonth() === target.getMonth() &&
      nowDate.getDate() === target.getDate();
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      status: isSameDay ? 'today' : 'past',
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, status: 'upcoming' };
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
