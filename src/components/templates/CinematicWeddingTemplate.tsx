import { useEffect, useRef, useState } from 'react';
import {
  getInvitationCopy,
  getLocalizedInvitationEventType,
  resolveDisplayDate,
  resolveDisplayTime,
  resolveInvitationFontFamily,
  resolveInvitationLocale,
  type InvitationEventTypeKey,
} from '../../i18n/invitation';
import {
  ASSETS,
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
  variant?: 'bosphorus' | 'candlelight';
}

type Stage = 'intro' | 'title' | 'feature';

const BOKEH_ORBS = [
  { left: '14%', top: '24%', size: 10, delay: '0s', duration: '9s' },
  { left: '78%', top: '18%', size: 14, delay: '1.8s', duration: '11s' },
  { left: '62%', top: '66%', size: 8, delay: '3.2s', duration: '8.5s' },
  { left: '26%', top: '72%', size: 12, delay: '0.9s', duration: '10.5s' },
  { left: '84%', top: '54%', size: 9, delay: '2.4s', duration: '9.5s' },
];

export function CinematicWeddingTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
  variant = 'bosphorus',
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('intro');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const startCinema = (includeLead = false) => {
    clearTimers();
    const lead = includeLead ? Math.round(320 * speedScale) : 0;
    const titleHold = Math.round(1650 * speedScale);

    if (lead > 0) setStage('intro');
    timersRef.current.push(
      window.setTimeout(() => setStage('title'), lead),
      window.setTimeout(() => setStage('feature'), lead + titleHold)
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      startCinema(true);
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('intro');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.cinematicWedding;
  const isCompact = deviceMode === 'mobile';
  const isBosphorus = variant === 'bosphorus';
  const imageSrc = isBosphorus ? ASSETS.bosphorusCinema : ASSETS.candlelightCinema;
  const prologue = isBosphorus ? tplCopy.bosphorusPrologue : tplCopy.candlelightPrologue;
  const accentGold = isBosphorus ? '#7C6241' : '#EED49B';
  const userAccent = data.themeColor || accentGold;
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const localizedEventType = getLocalizedInvitationEventType(data.eventType, locale);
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
  const showLetterbox = stage === 'intro';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{
        backgroundColor: isBosphorus ? '#1C1814' : '#0E0D10',
        color: '#FAF5EB',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'intro'
            ? isBosphorus
              ? tplCopy.bosphorusStageClosed
              : tplCopy.candlelightStageClosed
            : stage === 'title'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={stage === 'intro' || !isBosphorus}
        showReplay={stage !== 'intro'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects
        addon={data.animationAddon}
        accent={isBosphorus ? '#F2D9AE' : '#F0D59A'}
      />

      {/* Full-bleed 35mm cinema still with ultra-slow Ken Burns push-in */}
      <div
        className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-all ${
          stage !== 'intro' ? 'animate-ken-burns' : ''
        }`}
        style={{
          backgroundImage: `url(${imageSrc})`,
          backgroundPosition: isBosphorus ? 'center 42%' : 'center 48%',
          opacity: stage === 'intro' ? 0.52 : 1,
          filter: stage === 'intro' ? 'blur(3px) brightness(0.76)' : 'blur(0px) brightness(1)',
          transitionDuration: `${Math.round(1450 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Delicate floating warm bokeh orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {BOKEH_ORBS.map((orb, i) => (
          <span
            key={i}
            className="animate-bokeh-drift absolute rounded-full blur-[2px]"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              backgroundColor: isBosphorus
                ? 'rgba(255, 232, 186, 0.58)'
                : 'rgba(255, 212, 138, 0.62)',
              animationDelay: orb.delay,
              animationDuration: orb.duration,
              opacity: stage === 'intro' ? 0.3 : 0.72,
            }}
          />
        ))}
      </div>

      {/* Measured filmic contrast scrim tailored per shot */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity"
        style={{
          transitionDuration: `${Math.round(1150 * speedScale)}ms`,
          background:
            stage === 'intro'
              ? 'linear-gradient(180deg, rgba(14,12,10,0.52) 0%, rgba(14,12,10,0.42) 50%, rgba(14,12,10,0.68) 100%)'
              : isBosphorus
                ? 'linear-gradient(180deg, rgba(250,244,232,0.52) 0%, rgba(250,244,232,0.08) 44%, rgba(22,18,14,0.42) 72%, rgba(20,16,12,0.82) 100%)'
                : 'linear-gradient(180deg, rgba(10,12,18,0.64) 0%, rgba(10,12,18,0.28) 42%, rgba(14,11,10,0.72) 78%, rgba(10,8,8,0.92) 100%)',
        }}
      />

      {/* Subtle anamorphic cinema letterbox bars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[11%] bg-[#0A0908] transition-transform"
        style={{
          transform: showLetterbox ? 'translateY(0)' : 'translateY(-104%)',
          transitionDuration: `${Math.round(1250 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[11%] bg-[#0A0908] transition-transform"
        style={{
          transform: showLetterbox ? 'translateY(0)' : 'translateY(104%)',
          transitionDuration: `${Math.round(1250 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Stage 1: Quiet Film Prologue */}
      {stage === 'intro' && (
        <div
          className={`relative z-30 flex flex-1 flex-col items-center justify-center px-6 text-center ${
            isCompact ? 'pt-12' : 'pt-8'
          }`}
        >
          <p className="animate-cinema-line text-[10px] font-medium tracking-[0.28em] text-[#F1DCAC] uppercase">
            <InvitationText text={prologue} invitationLocale={locale} dirMode="locale" />
          </p>

          <div className="my-5 h-px w-14 bg-[#F1DCAC]/55" />

          <h2
            className={`font-normal leading-tight text-[#FFFBF2] drop-shadow-sm ${
              data.fontFamily === 'great-vibes' ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
            }`}
            style={{ fontFamily: fontCss }}
          >
            <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>

          <p className="mt-3 text-xs tracking-[0.14em] text-[#F5ECDB]/80 uppercase">
            <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
          </p>

          <button
            type="button"
            onClick={() => startCinema(false)}
            className="mt-8 rounded-full border border-[#F2DCAD]/75 bg-black/30 px-8 py-2.5 text-xs font-medium tracking-[0.18em] text-[#FFF9EC] backdrop-blur-sm transition-all hover:bg-[#F2DCAD] hover:text-[#1C1814]"
          >
            <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
          </button>
        </div>
      )}

      {/* Stage 2: Full-Bleed Opening Title Card */}
      {stage === 'title' && (
        <div className="relative z-30 flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div
            className="animate-cinema-line max-w-sm"
            style={{ color: isBosphorus ? '#261F17' : '#FFF9ED' }}
          >
            <p
              className="text-[10px] font-semibold tracking-[0.28em] uppercase"
              style={{ color: isBosphorus ? '#6B5233' : '#F1D79D' }}
            >
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>
            <h2
              className={`mt-3 font-normal leading-tight ${
                data.fontFamily === 'great-vibes'
                  ? 'text-5xl sm:text-6xl'
                  : 'text-4xl sm:text-6xl'
              }`}
              style={{
                fontFamily: fontCss,
                textShadow: isBosphorus
                  ? '0 2px 20px rgba(255,250,240,0.9)'
                  : '0 4px 28px rgba(0,0,0,0.72)',
              }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>
          </div>
        </div>
      )}

      {/* Stage 3: Full-Bleed Editorial Feature Invitation */}
      {stage === 'feature' && (
        <div className="preview-scroll relative z-30 flex-1 overflow-y-auto">
          <div
            className={`mx-auto flex min-h-full max-w-xl flex-col items-center justify-between text-center ${
              isCompact
                ? 'px-9 pt-20 pb-20'
                : 'px-12 pt-[calc(4.5rem+env(safe-area-inset-top))] pb-[calc(4.5rem+env(safe-area-inset-bottom))]'
            }`}
          >
            {/* Top floating title nestled in sky / upper arch */}
            <div
              className="animate-cinema-line mx-auto flex max-w-[290px] flex-col items-center sm:max-w-md"
              style={{ color: isBosphorus ? '#2B2219' : '#FFF9EE' }}
            >
              <p
                className="text-[10px] font-semibold tracking-[0.28em] uppercase"
                style={{ color: isBosphorus ? '#6E5537' : '#F0D59A' }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <h2
                className={`mt-2 font-normal leading-tight ${
                  data.fontFamily === 'great-vibes'
                    ? 'text-5xl sm:text-6xl'
                    : 'text-4xl sm:text-5xl'
                }`}
                style={{
                  fontFamily: fontCss,
                  textShadow: isBosphorus
                    ? '0 2px 18px rgba(255,251,244,0.92)'
                    : '0 4px 24px rgba(0,0,0,0.75)',
                }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              <div
                className="mt-3 h-px w-16 opacity-65"
                style={{ backgroundColor: isBosphorus ? '#6E5537' : '#F0D59A' }}
              />
            </div>

            {/* Bottom floating credits strip (centered inside generous margins) */}
            <div
              className="animate-card-reveal mx-auto mt-auto w-full max-w-[285px] pt-20 text-white sm:max-w-[330px]"
              style={{ animationDelay: '0.18s' }}
            >
              <p
                className="mx-auto max-w-[260px] text-[13.5px] leading-relaxed text-[#FFF9EE]/95 sm:max-w-[300px]"
                style={{ textShadow: '0 2px 16px rgba(0,0,0,0.82)' }}
              >
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              <div
                className="mx-auto mt-5 grid w-full max-w-[270px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums sm:max-w-[310px]"
                style={{ borderColor: 'rgba(241, 218, 168, 0.45)' }}
              >
                <span
                  className="text-left text-[10.5px] font-medium text-[#FFF6E5]/90 uppercase"
                  style={{ textShadow: '0 1px 10px rgba(0,0,0,0.72)' }}
                >
                  <InvitationText
                    text={displayDate.monthYear || displayDate.text}
                    invitationLocale={locale}
                    dirMode={dateDirMode}
                    isolateLtrTokens
                  />
                </span>
                <span
                  className="text-3xl leading-none font-medium"
                  style={{ fontFamily: fontCss, color: '#F3DA9E', textShadow: '0 2px 14px rgba(0,0,0,0.7)' }}
                >
                  <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
                </span>
                <span
                  className="text-right font-semibold text-[#FFF9EE]"
                  style={{ textShadow: '0 1px 10px rgba(0,0,0,0.72)' }}
                >
                  <InvitationText
                    text={displayTime.text}
                    invitationLocale={locale}
                    dirMode={timeDirMode}
                    isolateLtrTokens
                  />
                </span>
              </div>

              <div className="mt-3.5 flex flex-col items-center gap-1">
                <p
                  className="text-xs font-medium tracking-[0.06em] text-[#FFF9EE]"
                  style={{ textShadow: '0 2px 12px rgba(0,0,0,0.78)' }}
                >
                  <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                </p>
                <span
                  aria-hidden="true"
                  className="mt-2 h-1 w-1 rounded-full opacity-75"
                  style={{ backgroundColor: userAccent }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
