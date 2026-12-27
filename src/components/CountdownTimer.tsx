import { useEffect, useMemo, useState } from 'react';
import {
  getInvitationCopy,
  isInvitationRtl,
  resolveInvitationLocale,
  type InvitationLocale,
} from '../i18n/invitation';
import {
  computeCountdownForTarget,
  formatCountdownAriaLabel,
  resolveCountdownTarget,
} from '../utils/countdown';

export interface CountdownTimerProps {
  date: string;
  time?: string;
  invitationLocale?: InvitationLocale;
  eventDateIso?: string;
  eventTime24?: string;
  eventTimeZone?: string;
  draftSchemaVersion?: number;
  accentColor?: string;
  isDark?: boolean;
  className?: string;
  /** Optional fixed timestamp (ms) for deterministic rendering/testing. */
  nowMs?: number;
}

function pad(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function CountdownTimer({
  date,
  time = '',
  invitationLocale,
  eventDateIso,
  eventTime24,
  eventTimeZone,
  draftSchemaVersion,
  accentColor = '#C5A56A',
  isDark = true,
  className = '',
  nowMs: controlledNowMs,
}: CountdownTimerProps) {
  const locale = resolveInvitationLocale(invitationLocale);
  const copy = getInvitationCopy(locale);
  const isRtl = isInvitationRtl(locale);

  const target = useMemo(
    () =>
      resolveCountdownTarget({
        date,
        time,
        eventDateIso,
        eventTime24,
        eventTimeZone,
        invitationLocale,
        draftSchemaVersion,
      }),
    [date, time, eventDateIso, eventTime24, eventTimeZone, invitationLocale, draftSchemaVersion]
  );

  const [liveNowMs, setLiveNowMs] = useState(() => controlledNowMs ?? Date.now());
  const effectiveNowMs = controlledNowMs ?? liveNowMs;

  useEffect(() => {
    if (target.status !== 'ready' || controlledNowMs !== undefined) return;

    const syncNow = () => {
      setLiveNowMs(Date.now());
    };

    syncNow();
    const intervalId = window.setInterval(syncNow, 1000);

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncNow();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      window.clearInterval(intervalId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [target, controlledNowMs]);

  if (target.status !== 'ready') return null;

  const snap = computeCountdownForTarget(target, effectiveNowMs);
  if (!snap) return null;

  const surfaceClass = isDark
    ? 'border-white/18 bg-[#120F0C]/68 text-[#FAF5EB] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.7)]'
    : 'border-[#1E1A16]/12 bg-[#FFFDF9]/84 text-[#1C1814] shadow-[0_10px_26px_-14px_rgba(23,21,19,0.28)]';

  const labelClass = isDark ? 'text-[#E8D5AB]/85' : 'text-[#6E6354]';
  const dividerClass = isDark ? 'bg-white/20' : 'bg-[#1E1A16]/14';

  if (snap.status === 'today') {
    return (
      <div
        role="timer"
        aria-live="off"
        lang={locale}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 backdrop-blur-md ${surfaceClass} ${className}`}
      >
        <span
          className="h-1.5 w-1.5 rounded-full animate-pulse"
          style={{ backgroundColor: accentColor }}
        />
        <span
          lang={locale}
          dir={isRtl ? 'rtl' : 'ltr'}
          className={
            isRtl
              ? 'text-[11.5px] font-medium'
              : 'text-[11px] font-medium tracking-[0.14em] uppercase'
          }
        >
          {copy.countdown.statusToday}
        </span>
      </div>
    );
  }

  if (snap.status === 'past') {
    return (
      <div
        role="timer"
        aria-live="off"
        lang={locale}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 backdrop-blur-md ${surfaceClass} ${className}`}
      >
        <span
          lang={locale}
          dir={isRtl ? 'rtl' : 'ltr'}
          className={
            isRtl
              ? `text-[11.5px] font-medium ${labelClass}`
              : `text-[11px] font-medium tracking-[0.1em] ${labelClass}`
          }
        >
          {copy.countdown.statusPast}
        </span>
      </div>
    );
  }

  const units = [
    { key: 'days', value: String(snap.days), label: copy.countdown.unitShort.days },
    { key: 'hours', value: pad(snap.hours), label: copy.countdown.unitShort.hours },
    { key: 'minutes', value: pad(snap.minutes), label: copy.countdown.unitShort.minutes },
    { key: 'seconds', value: pad(snap.seconds), label: copy.countdown.unitShort.seconds },
  ];

  return (
    <div
      role="timer"
      aria-live="off"
      lang={locale}
      aria-label={formatCountdownAriaLabel(snap, locale)}
      className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 backdrop-blur-md sm:gap-3 sm:px-4 ${surfaceClass} ${className}`}
    >
      {units.map((u, idx) => (
        <div key={u.key} className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex items-baseline gap-1">
            <span
              dir="ltr"
              className="min-w-[2ch] text-right text-[13px] font-semibold leading-none tabular-nums sm:text-[14px]"
            >
              {u.value}
            </span>
            <span
              lang={locale}
              dir={isRtl ? 'rtl' : 'ltr'}
              className={
                isRtl
                  ? `text-[10.5px] font-medium ${labelClass}`
                  : `text-[9.5px] font-medium uppercase tracking-[0.08em] ${labelClass}`
              }
            >
              {u.label}
            </span>
          </div>
          {idx < units.length - 1 && (
            <span aria-hidden="true" className={`h-3 w-px ${dividerClass}`} />
          )}
        </div>
      ))}
    </div>
  );
}
