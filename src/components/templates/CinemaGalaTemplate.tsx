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

type Stage = 'lobby' | 'countdown' | 'curtain' | 'card';

export function CinemaGalaTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('lobby');
  const [count, setCount] = useState<number>(3);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runSequence = (includeLeadDelay = false) => {
    clearTimers();
    const lead = includeLeadDelay ? Math.round(380 * speedScale) : 0;
    const step = Math.round(820 * speedScale);
    const curtainHold = Math.round(1150 * speedScale);

    if (lead > 0) {
      setStage('lobby');
    }
    timersRef.current.push(
      window.setTimeout(() => {
        setCount(3);
        setStage('countdown');
      }, lead),
      window.setTimeout(() => setCount(2), lead + step),
      window.setTimeout(() => setCount(1), lead + step * 2),
      window.setTimeout(() => setStage('curtain'), lead + step * 3),
      window.setTimeout(() => setStage('card'), lead + step * 3 + curtainHold)
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      runSequence(true);
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setCount(3);
    setStage('lobby');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.cinemaGala;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#1A1719';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#C8A35A';
  const goldAccent = dark ? '#E8C785' : getReadableAccent(accent, bg);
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

  const showLetterbox = stage === 'lobby' || stage === 'countdown';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-700"
      style={{
        backgroundColor: dark ? bg : '#241E1F',
        color: '#F7F1E3',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'lobby'
            ? tplCopy.stageClosed
            : stage === 'countdown'
              ? tplCopy.stageCountdown
              : stage === 'curtain'
                ? tplCopy.stageCurtain
                : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={true}
        showReplay={stage !== 'lobby'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={goldAccent} />

      {/* Painted golden-age cinema stage backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-all"
        style={{
          backgroundImage: `url(${ASSETS.cinemaGala})`,
          opacity: stage === 'lobby' ? 0.52 : stage === 'countdown' ? 0.34 : stage === 'curtain' ? 0.92 : 0.78,
          transform: stage === 'curtain' || stage === 'card' ? 'scale(1)' : 'scale(1.06)',
          transitionDuration: `${Math.round(1450 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Sweeping golden projector beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 animate-spotlight-sweep"
        style={{
          background:
            'radial-gradient(ellipse 46% 62% at 50% 0%, rgba(235, 198, 122, 0.24) 0%, transparent 72%)',
        }}
      />

      {/* Measured contrast scrim inside arch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,13,15,0.42) 0%, rgba(16,13,15,0.52) 48%, rgba(16,13,15,0.82) 100%)',
        }}
      />

      {/* Top & bottom cinema letterbox bars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[13%] bg-[#0D0B0C] transition-transform"
        style={{
          transform: showLetterbox ? 'translateY(0)' : 'translateY(-105%)',
          transitionDuration: `${Math.round(1150 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[13%] bg-[#0D0B0C] transition-transform"
        style={{
          transform: showLetterbox ? 'translateY(0)' : 'translateY(105%)',
          transitionDuration: `${Math.round(1150 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Stage 1: Lobby Trigger */}
      {stage === 'lobby' && (
        <div
          className={`relative z-30 flex flex-1 flex-col items-center justify-center px-6 text-center ${
            isCompact ? 'pt-14' : 'pt-10'
          }`}
        >
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#E8C785] uppercase">
            <InvitationText text={tplCopy.lobbyBadge} invitationLocale={locale} dirMode="locale" />
          </p>
          <h2
            className={`mt-3 font-normal leading-tight text-[#FAF4E8] drop-shadow-sm ${
              data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
            }`}
            style={{ fontFamily: fontCss }}
          >
            <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>
          <div className="mx-auto my-4 h-px w-16 bg-[#E8C785]/60" />
          <p className="max-w-[240px] text-xs leading-relaxed text-[#E7DECC]/85">
            <InvitationText text={tplCopy.lobbyPrologue} invitationLocale={locale} dirMode="locale" />
          </p>

          <button
            type="button"
            onClick={() => runSequence(false)}
            className="mt-7 rounded-full border border-[#E8C785]/50 px-7 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-xl transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: accent, color: buttonText }}
          >
            <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
          </button>
        </div>
      )}

      {/* Stage 2: Classic Vintage Film Leader Countdown */}
      {stage === 'countdown' && (
        <div className="relative z-30 flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-2 border-[#E8C785]/65 bg-black/35 shadow-2xl backdrop-blur-xs">
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-dashed border-[#E8C785]/45"
            />
            <div aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#E8C785]/25" />
            <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#E8C785]/25" />
            <span
              key={count}
              className="animate-countdown-pop font-serif text-6xl font-medium text-[#F5DC9C] tabular-nums"
            >
              <InvitationLtrToken>{count}</InvitationLtrToken>
            </span>
          </div>
          <p className="mt-6 text-[11px] font-medium tracking-[0.24em] text-[#E8C785]/85 uppercase">
            <InvitationText text={tplCopy.curtainRevealText} invitationLocale={locale} dirMode="locale" />
          </p>
        </div>
      )}

      {/* Stage 3 & 4: Cinematic Premiere Invitation Card */}
      {(stage === 'curtain' || stage === 'card') && (
        <div className="preview-scroll relative z-30 flex-1 overflow-y-auto">
          <div
            className={`mx-auto flex min-h-full max-w-[360px] flex-col items-center justify-center text-center transition-all sm:max-w-md ${
              isCompact ? 'px-8 pt-20 pb-20' : 'px-10 pt-16 pb-16'
            }`}
            style={{
              opacity: stage === 'card' ? 1 : 0,
              transform: stage === 'card' ? 'translateY(0) scale(1)' : 'translateY(24px) scale(0.97)',
              transitionDuration: `${Math.round(1250 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div
              className="w-full max-w-[308px] rounded-xl border px-6 py-8 shadow-2xl backdrop-blur-md sm:max-w-sm sm:px-7"
              style={{
                backgroundColor: dark ? 'rgba(20, 16, 18, 0.72)' : 'rgba(255, 252, 245, 0.92)',
                borderColor: dark ? 'rgba(232, 199, 133, 0.42)' : 'rgba(165, 135, 90, 0.35)',
                color: dark ? '#FAF4E8' : '#241E1F',
              }}
            >
              <p
                className="text-[10px] font-semibold tracking-[0.24em] uppercase"
                style={{ color: goldAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <div
                className="mx-auto my-4 h-px w-14 opacity-60"
                style={{ backgroundColor: goldAccent }}
              />

              <h2
                className={`font-normal leading-tight ${
                  data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
                }`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              <p className="mx-auto mt-3.5 max-w-[260px] text-sm leading-relaxed opacity-85">
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              {/* Premiere ticket date strip */}
              <div
                className="mx-auto mt-6 grid max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums"
                style={{
                  borderColor: dark ? 'rgba(232, 199, 133, 0.28)' : 'rgba(36, 30, 31, 0.16)',
                }}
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
                  style={{ fontFamily: fontCss, color: goldAccent }}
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
