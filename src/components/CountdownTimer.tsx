import { useEffect, useMemo, useState } from 'react';
import { computeCountdown, parseInvitationDateTime } from '../utils/countdown';

interface CountdownTimerProps {
  date: string;
  time?: string;
  accentColor?: string;
  isDark?: boolean;
  className?: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownTimer({
  date,
  time = '',
  accentColor = '#C5A56A',
  isDark = true,
  className = '',
}: CountdownTimerProps) {
  const target = useMemo(() => parseInvitationDateTime(date, time), [date, time]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (!target) return null;

  const snap = computeCountdown(target, nowMs);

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
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 backdrop-blur-md ${surfaceClass} ${className}`}
      >
        <span
          className="h-1.5 w-1.5 rounded-full animate-pulse"
          style={{ backgroundColor: accentColor }}
        />
        <span className="text-[11px] font-medium tracking-[0.14em] uppercase">
          Bugün Büyük Gün
        </span>
      </div>
    );
  }

  if (snap.status === 'past') {
    return (
      <div
        role="timer"
        aria-live="off"
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 backdrop-blur-md ${surfaceClass} ${className}`}
      >
        <span className={`text-[11px] font-medium tracking-[0.1em] ${labelClass}`}>
          Bu özel gün gerçekleşti
        </span>
      </div>
    );
  }

  const units = [
    { value: String(snap.days), label: 'Gün' },
    { value: pad(snap.hours), label: 'Saat' },
    { value: pad(snap.minutes), label: 'Dk' },
    { value: pad(snap.seconds), label: 'Sn' },
  ];

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`Etkinliğe ${snap.days} gün ${snap.hours} saat ${snap.minutes} dakika ${snap.seconds} saniye kaldı`}
      className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 backdrop-blur-md sm:gap-3 sm:px-4 ${surfaceClass} ${className}`}
    >
      {units.map((u, idx) => (
        <div key={u.label} className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex items-baseline gap-1">
            <span className="min-w-[2ch] text-right text-[13px] font-semibold leading-none tabular-nums sm:text-[14px]">
              {u.value}
            </span>
            <span className={`text-[9.5px] font-medium uppercase tracking-[0.08em] ${labelClass}`}>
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
