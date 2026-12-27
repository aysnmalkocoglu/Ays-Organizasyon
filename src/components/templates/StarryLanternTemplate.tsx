import { useEffect, useRef, useState } from 'react';
import {
  getInvitationCopy,
  resolveDisplayDate,
  resolveDisplayTime,
  resolveInvitationFontFamily,
  resolveInvitationLocale,
  type InvitationEventTypeKey,
} from '../../i18n/invitation';
import {
  ASSETS,
  getContrastText,
  getReadableAccent,
  isDarkColor,
  type DeviceMode,
  type InvitationData,
} from '../../types/invitation';
import { InvitationLtrToken, InvitationText } from '../InvitationCanvasBoundary';
import { TemplateOverlayEffects } from './TemplateOverlayEffects';
import { TemplateTopBar } from './TemplateTopBar';

interface TemplateProps {
  data: InvitationData;
  deviceMode: DeviceMode;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

type Stage = 'dusk' | 'rising' | 'card';

export function StarryLanternTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('dusk');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('rising');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1250 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('dusk');
      timersRef.current.push(
        window.setTimeout(() => setStage('rising'), Math.round(280 * speedScale)),
        window.setTimeout(() => setStage('card'), Math.round(1530 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('dusk');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.starryLantern;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#1F252C';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#A5875A';
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const displayDate = resolveDisplayDate({
    date: data.date,
    eventDateIso: data.eventDateIso,
    invitationLocale: locale,
  });
  const displayTime = resolveDisplayTime({
    time: data.time,
    eventTime24: data.eventTime24,
    invitationLocale: locale,
  });
  const dateDirMode = displayDate.source === 'system-formatted' ? 'locale' : 'auto';
  const timeDirMode = displayTime.source === 'system-formatted' ? 'locale' : 'auto';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F7F3E9' : '#1E242B',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'dusk'
            ? tplCopy.stageClosed
            : stage === 'rising'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'dusk'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Background lantern artwork */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-all"
        style={{
          backgroundImage: `url(${ASSETS.starryLanterns})`,
          opacity: stage === 'dusk' ? 0.42 : stage === 'rising' ? 0.78 : dark ? 0.52 : 0.25,
          transitionDuration: `${Math.round(900 * speedScale)}ms`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: dark
            ? 'linear-gradient(180deg, rgba(20,26,36,0.52) 0%, rgba(20,26,36,0.28) 45%, rgba(20,26,36,0.82) 100%)'
            : 'linear-gradient(180deg, rgba(250,248,244,0.82) 0%, rgba(250,248,244,0.72) 50%, rgba(250,248,244,0.92) 100%)',
        }}
      />

      {/* Stage 1 & 2: Glowing Sky Lantern Trigger */}
      {stage !== 'card' && (
        <div
          className={`relative z-20 flex flex-1 flex-col items-center justify-center px-6 text-center ${
            isCompact ? 'pt-16' : 'pt-10'
          }`}
        >
          <button
            type="button"
            onClick={handleOpen}
            className={`group relative flex flex-col items-center focus:outline-none ${
              stage === 'rising' ? 'animate-lantern-float pointer-events-none' : ''
            }`}
            aria-label={tplCopy.openAria}
          >
            <div className="relative flex h-28 w-24 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full blur-2xl transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: 'rgba(235, 192, 112, 0.5)', opacity: 0.78 }}
              />
              <svg viewBox="0 0 80 100" className="relative h-28 w-24 drop-shadow-lg">
                <path
                  d="M22 14 Q40 4 58 14 L64 72 Q40 82 16 72 Z"
                  fill="url(#lanternGlow)"
                  stroke="#E8C785"
                  strokeWidth="1.5"
                />
                <ellipse cx="40" cy="72" rx="22" ry="6" fill="#C28D42" opacity="0.65" />
                <circle cx="40" cy="64" r="7" fill="#FFF7D6" opacity="0.95" />
                <defs>
                  <linearGradient id="lanternGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E6B971" />
                    <stop offset="55%" stopColor="#F4D392" />
                    <stop offset="100%" stopColor="#FFF0C4" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </button>

          {stage === 'dusk' && (
            <div className={`mt-6 max-w-xs ${dark ? 'text-white' : 'text-[#1E242B]'}`}>
              <p
                className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: dark ? '#F1D8A8' : readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>
              <h2 className="mt-2 text-4xl font-normal drop-shadow-sm" style={{ fontFamily: fontCss }}>
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
              <button
                type="button"
                onClick={handleOpen}
                className="mt-6 rounded-full px-7 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-lg transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: accent, color: buttonText }}
              >
                <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stage 3: Revealed Night Invitation Card */}
      {stage === 'card' && (
        <div className="preview-scroll relative z-20 flex-1 overflow-y-auto">
          <div
            className={`animate-card-reveal mx-auto flex min-h-full max-w-[360px] flex-col items-center justify-center text-center sm:max-w-[400px] ${
              isCompact ? 'px-8 pt-20 pb-10' : 'px-10 pt-16 pb-10'
            }`}
          >
            <div
              className="w-full max-w-[310px] rounded-xl border px-6 py-8 backdrop-blur-md sm:max-w-sm sm:px-7"
              style={{
                backgroundColor: dark ? 'rgba(20, 26, 36, 0.72)' : 'rgba(255, 253, 249, 0.86)',
                borderColor: dark ? 'rgba(232, 199, 133, 0.35)' : 'rgba(29, 28, 26, 0.14)',
              }}
            >
              <p
                className="text-[11px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: dark ? '#F0D39A' : readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <div
                className="mx-auto my-4 h-px w-12 opacity-60"
                style={{ backgroundColor: dark ? '#F0D39A' : readableAccent }}
              />

              <h2
                className={`font-normal leading-tight ${
                  data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
                }`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              <p className="mx-auto mt-3 max-w-[260px] text-sm leading-relaxed opacity-85">
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              <div
                className="mx-auto mt-6 grid max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums"
                style={{ borderColor: dark ? 'rgba(255,255,255,0.18)' : 'rgba(29,28,26,0.12)' }}
              >
                <span className="text-left text-[11px] font-medium uppercase opacity-80">
                  <InvitationText
                    text={displayDate.monthYear || displayDate.text}
                    invitationLocale={locale}
                    dirMode={dateDirMode}
                    isolateLtrTokens
                  />
                </span>
                <span
                  className="text-3xl leading-none font-medium"
                  style={{ fontFamily: fontCss, color: dark ? '#F0D39A' : readableAccent }}
                >
                  <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
                </span>
                <span className="text-right font-semibold">
                  <InvitationText
                    text={displayTime.text}
                    invitationLocale={locale}
                    dirMode={timeDirMode}
                    isolateLtrTokens
                  />
                </span>
              </div>

              <p className="mt-4 text-xs font-medium tracking-wide opacity-90">
                <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
