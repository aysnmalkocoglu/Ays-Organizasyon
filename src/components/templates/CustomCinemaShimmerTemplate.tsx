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
  isScriptFont,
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

type Stage = 'intro' | 'flare' | 'card';

const STARLIGHT_POINTS = [
  { left: '12%', top: '18%', size: 3, delay: '0s', duration: '2.8s' },
  { left: '82%', top: '16%', size: 4, delay: '0.6s', duration: '3.4s' },
  { left: '24%', top: '42%', size: 2.5, delay: '1.2s', duration: '2.6s' },
  { left: '74%', top: '38%', size: 3.5, delay: '0.3s', duration: '3.2s' },
  { left: '46%', top: '24%', size: 2.5, delay: '1.6s', duration: '3s' },
  { left: '18%', top: '74%', size: 3.5, delay: '0.9s', duration: '3.6s' },
  { left: '86%', top: '70%', size: 3, delay: '1.8s', duration: '2.9s' },
  { left: '60%', top: '82%', size: 2.5, delay: '0.4s', duration: '3.1s' },
  { left: '34%', top: '66%', size: 3, delay: '1.4s', duration: '2.7s' },
  { left: '90%', top: '48%', size: 2.5, delay: '2.1s', duration: '3.5s' },
];

export function CustomCinemaShimmerTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('intro');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = (includeLead = false) => {
    clearTimers();
    const lead = includeLead ? Math.round(280 * speedScale) : 0;
    const flareHold = Math.round(1100 * speedScale);
    if (lead > 0) setStage('intro');
    timersRef.current.push(
      window.setTimeout(() => setStage('flare'), lead),
      window.setTimeout(() => setStage('card'), lead + flareHold)
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      handleOpen(true);
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('intro');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.customCinemaShimmer;
  const isCompact = deviceMode === 'mobile';
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const localizedEventType = data.eventType
    ? getLocalizedInvitationEventType(data.eventType, locale)
    : heading;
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
  const accent = data.themeColor || '#C5A56A';
  const finalPhoto = data.customPhoto || ASSETS.customCinemaShimmer;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{
        backgroundColor: '#0E0C0A',
        color: '#FAF5EB',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'intro'
            ? tplCopy.stageClosed
            : stage === 'flare'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark
        showReplay={stage !== 'intro'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent="#F3D99F" />

      {/* Subtle ambient background shimmer (soft blurred glow of the final image once opened) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center transition-all"
        style={{
          backgroundImage: `url(${finalPhoto})`,
          backgroundPosition: 'center 42%',
          opacity: stage === 'intro' ? 0.18 : stage === 'flare' ? 0.34 : 0.28,
          filter: stage === 'intro' ? 'blur(22px) brightness(0.65)' : 'blur(18px) brightness(0.55)',
          transform: stage === 'card' ? 'scale(1.12)' : 'scale(1.06)',
          transitionDuration: `${Math.round(1350 * speedScale)}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Deep obsidian velvet vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(212,175,105,0.16) 0%, rgba(18,15,12,0.72) 55%, rgba(8,7,6,0.96) 100%)',
        }}
      />

      {/* Delicate golden starlight field */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {STARLIGHT_POINTS.map((p, idx) => (
          <span
            key={idx}
            className="animate-sparkle absolute rounded-full bg-[#F7DFAA]"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              boxShadow: '0 0 10px 2px rgba(247, 223, 170, 0.65)',
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Diagonal soft champagne light beam sweep */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="animate-shimmer absolute -inset-y-12 left-0 w-1/2"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(242,216,158,0.09) 45%, rgba(255,244,210,0.2) 50%, rgba(242,216,158,0.09) 55%, transparent 100%)',
            animationDuration: '5.5s',
          }}
        />
      </div>

      {/* Aperture flash veil during opening transition */}
      {stage === 'flare' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 animate-veil-dissolve"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,244,214,0.88) 0%, rgba(206,172,102,0.42) 38%, rgba(14,12,10,0.6) 100%)',
          }}
        />
      )}

      {/* Stage 1: Cinematic Shimmering "Davetiyeyi Aç" Prologue */}
      {stage === 'intro' && (
        <div
          className={`relative z-20 flex flex-1 flex-col items-center justify-center overflow-hidden px-7 text-center ${
            isCompact
              ? 'pt-12 pb-10'
              : 'pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]'
          }`}
        >
          {/* Fine hairline golden frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-2xl border sm:inset-7"
            style={{ borderColor: 'rgba(229, 199, 134, 0.2)' }}
          />

          <p className="animate-cinema-line text-[10px] font-medium tracking-[0.28em] text-[#EED59D] uppercase">
            <InvitationText text={tplCopy.prologue} invitationLocale={locale} dirMode="locale" />
          </p>

          <div
            className="my-4 h-px w-16"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(238,213,157,0.85), transparent)',
            }}
          />

          <h2
            className={`max-w-[300px] font-normal leading-tight text-[#FFFBF2] drop-shadow-sm sm:max-w-md ${
              isScriptFont(data.fontFamily) ? 'text-5xl sm:text-6xl' : 'text-[38px] sm:text-5xl'
            }`}
            style={{
              fontFamily: fontCss,
              textShadow: '0 4px 28px rgba(212, 175, 105, 0.35)',
            }}
          >
            <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>

          <p className="mt-2.5 text-xs tracking-[0.18em] text-[#E9DFCD]/75 uppercase">
            <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
          </p>

          <button
            type="button"
            onClick={() => handleOpen(false)}
            className="group relative mt-9 overflow-hidden rounded-full border border-[#EED59D]/80 bg-[#1B1712]/65 px-9 py-3 text-xs font-medium tracking-[0.2em] text-[#FFF8E8] shadow-[0_0_32px_-8px_rgba(238,213,157,0.55)] backdrop-blur-md transition-all hover:bg-[#EED59D] hover:text-[#14110E] active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-shimmer"
            />
            <span className="relative z-10">
              <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
            </span>
          </button>
        </div>
      )}

      {/* Stage 3: Final Opened Invitation Page with Uploaded Photo (fits single mobile screen cleanly) */}
      {stage === 'card' && (
        <div className="preview-scroll relative z-20 flex-1 overflow-y-auto overscroll-contain">
          <div
            className={`mx-auto flex min-h-full w-full max-w-[360px] flex-col items-center justify-center text-center animate-card-reveal sm:max-w-md ${
              isCompact
                ? 'px-6 pt-12 pb-14'
                : 'px-6 pt-[calc(3.2rem+env(safe-area-inset-top))] pb-[calc(3.5rem+env(safe-area-inset-bottom))]'
            }`}
          >
            <p className="text-[10px] font-semibold tracking-[0.24em] text-[#EED59D] uppercase">
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>

            <h2
              className={`mt-1.5 max-w-[300px] font-normal leading-[1.08] text-[#FFFBF2] sm:max-w-md ${
                isScriptFont(data.fontFamily)
                  ? 'text-[42px] sm:text-5xl'
                  : 'text-[32px] sm:text-[44px]'
              }`}
              style={{
                fontFamily: fontCss,
                textShadow: '0 4px 24px rgba(0,0,0,0.6)',
              }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>

            {/* Responsive Arched Golden Portrait Frame displaying the uploaded photo */}
            <div
              className="relative mt-3 w-full max-w-[min(212px,54vw)] overflow-hidden rounded-t-[120px] rounded-b-2xl border p-1.5 shadow-[0_24px_54px_-18px_rgba(0,0,0,0.85)] sm:mt-4 sm:max-w-[248px] sm:rounded-t-[136px] sm:p-2"
              style={{
                borderColor: 'rgba(238, 213, 157, 0.52)',
                background:
                  'linear-gradient(180deg, rgba(238,213,157,0.16) 0%, rgba(20,17,13,0.45) 100%)',
              }}
            >
              <div className="relative aspect-[4/4.65] max-h-[34dvh] w-full overflow-hidden rounded-t-[114px] rounded-b-xl bg-[#1A1713] sm:aspect-[3/3.8] sm:max-h-[40dvh] sm:rounded-t-[128px]">
                <img
                  src={finalPhoto}
                  alt={data.names.trim() || copy.common.invitationTitleFallback}
                  referrerPolicy="no-referrer"
                  className="animate-ken-burns h-full w-full object-cover object-[center_24%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent"
                />
              </div>
            </div>

            <p className="mx-auto mt-3.5 max-w-[268px] text-[12.5px] leading-snug text-[#F5EDE0]/92 sm:mt-4 sm:max-w-[300px] sm:text-[13.5px] sm:leading-relaxed">
              <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            {/* Symmetric Date Band — center numeral auto-sized so weekday & time never clip */}
            <div
              className="mx-auto mt-3.5 grid w-full max-w-[288px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 border-y py-2.5 text-[11px] tabular-nums sm:mt-4 sm:max-w-[320px] sm:py-3 sm:text-xs"
              style={{ borderColor: 'rgba(238, 213, 157, 0.35)' }}
            >
              <span className="min-w-0 break-words text-left font-medium leading-tight text-[#EFE6D4]/85 uppercase">
                <InvitationText
                  text={displayDate.monthYear || displayDate.text}
                  invitationLocale={locale}
                  dirMode={dateDirMode}
                  isolateLtrTokens
                />
              </span>
              <span
                className="px-1 text-[28px] leading-none font-medium sm:text-3xl"
                style={{ fontFamily: fontCss, color: '#F0D598' }}
              >
                <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
              </span>
              <span className="min-w-0 break-words text-right font-semibold leading-tight text-[#FFF9EE]">
                <InvitationText
                  text={displayTime.text}
                  invitationLocale={locale}
                  dirMode={timeDirMode}
                  isolateLtrTokens
                />
              </span>
            </div>

            <p className="mx-auto mt-2.5 max-w-[276px] break-words text-[11.5px] font-medium tracking-[0.04em] text-[#FFF9EE]/92 sm:mt-3 sm:text-xs">
              <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            <span
              aria-hidden="true"
              className="mt-2.5 h-1 w-1 rounded-full opacity-75"
              style={{ backgroundColor: accent }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
