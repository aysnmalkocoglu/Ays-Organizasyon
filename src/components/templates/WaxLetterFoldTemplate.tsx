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
  extractMonogram,
  getContrastText,
  getReadableAccent,
  isDarkColor,
  splitNamesPair,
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

type Stage = 'folded' | 'unfolding' | 'card';

export function WaxLetterFoldTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('folded');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('unfolding');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1320 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('folded');
      timersRef.current.push(
        window.setTimeout(() => setStage('unfolding'), Math.round(300 * speedScale)),
        window.setTimeout(() => setStage('card'), Math.round(1620 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('folded');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.waxLetterFold;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FAF6EE';
  const accent = data.themeColor || '#A5875A';
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const localizedEventType = getLocalizedInvitationEventType(data.eventType, locale);
  const monogram = data.names.trim() ? extractMonogram(data.names) : copy.common.monogramFallback;
  const [rawFirstName, secondName] = splitNamesPair(data.names);
  const firstName = data.names.trim() ? rawFirstName : copy.common.guestFallbackName;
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
  const unfolding = stage === 'unfolding';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#26211B',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'folded'
            ? tplCopy.stageClosed
            : stage === 'unfolding'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'folded'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Revealed Stationery Letter */}
      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-between text-center transition-all ${
            isCompact ? 'px-9 pt-20 pb-10' : 'px-14 pt-16 pb-10'
          }`}
          style={{
            opacity: stage === 'card' ? 1 : 0.25,
            transform: stage === 'card' ? 'scale(1)' : 'scale(0.96)',
            transitionDuration: `${Math.round(750 * speedScale)}ms`,
          }}
        >
          {/* Inner hairline border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-sm border opacity-30 sm:inset-6"
            style={{ borderColor: readableAccent }}
          />

          <div className="relative z-10 mx-auto flex w-full max-w-[265px] flex-col items-center sm:max-w-[320px]">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full border text-sm font-medium"
              style={{
                borderColor: readableAccent,
                color: readableAccent,
                fontFamily: fontCss,
              }}
            >
              <InvitationLtrToken>{monogram}</InvitationLtrToken>
            </span>

            <p
              className="mt-4 text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: readableAccent }}
            >
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>

            <h2
              className={`mt-2 font-normal leading-[1.08] ${
                data.fontFamily === 'great-vibes' ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
              }`}
              style={{ fontFamily: fontCss }}
            >
              <InvitationText text={firstName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              {secondName && (
                <>
                  <span
                    className="mx-2 text-2xl italic"
                    style={{ color: readableAccent }}
                  >
                    &amp;
                  </span>
                  <span className="block sm:inline">
                    <InvitationText text={secondName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                  </span>
                </>
              )}
            </h2>

            <p className="mx-auto mt-3 max-w-xs text-xs leading-relaxed opacity-80 sm:text-sm">
              <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            <div
              className="mt-5 grid w-full max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums"
              style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(29,28,26,0.12)' }}
            >
              <span className="text-left text-[11px] font-medium uppercase opacity-75">
                <InvitationText
                  text={displayDate.monthYear || displayDate.text}
                  invitationLocale={locale}
                  dirMode={dateDirMode}
                  isolateLtrTokens
                />
              </span>
              <span
                className="text-3xl leading-none font-medium"
                style={{ fontFamily: fontCss, color: readableAccent }}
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

            <p className="mt-2.5 text-xs font-medium opacity-85">
              <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>
          </div>

          <div className="relative z-10 mt-4 w-full max-w-[270px] overflow-hidden rounded-lg">
            <img
              src={ASSETS.olivePassport}
              alt={tplCopy.illustrationAlt}
              referrerPolicy="no-referrer"
              className={`h-auto w-full object-contain ${
                dark
                  ? 'rounded-xl bg-[#FAF8F4]/95 p-2 shadow-md'
                  : 'edge-feather-mask scale-[1.06] mix-blend-multiply'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Tri-Fold Letter & Silk Ribbon Overlay */}
      {stage !== 'card' && (
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center overflow-hidden p-5 perspective-1200 ${
            unfolding ? 'pointer-events-none' : 'cursor-pointer'
          }`}
          style={{
            backgroundColor: dark ? 'rgba(22,26,31,0.94)' : 'rgba(244,238,228,0.96)',
          }}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpen();
          }}
          aria-label={tplCopy.openAria}
        >
          <div className="relative h-[400px] w-full max-w-[290px] preserve-3d">
            {/* Base center fold */}
            <div className="absolute inset-0 rounded-md border border-[#D8CEBE] bg-[#FCF9F3] shadow-[0_28px_56px_-22px_rgba(35,28,18,0.34)]" />

            {/* Top hinged fold */}
            <div
              className="backface-hidden absolute inset-x-0 top-0 h-1/2 origin-top rounded-t-md border border-[#D5C9B6] bg-[#F5EDE0] shadow-md transition-all"
              style={{
                transform: unfolding ? 'rotateX(162deg)' : 'rotateX(0deg)',
                opacity: unfolding ? 0 : 1,
                transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div className="flex h-full flex-col items-center justify-end pb-14 text-center text-[#5A4B38]">
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase opacity-75">
                  <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
                </p>
                <p className="mt-1 text-2xl" style={{ fontFamily: fontCss }}>
                  <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                </p>
              </div>
            </div>

            {/* Bottom hinged fold */}
            <div
              className="backface-hidden absolute inset-x-0 bottom-0 h-1/2 origin-bottom rounded-b-md border border-[#D5C9B6] bg-[#EFE5D5] shadow-md transition-all"
              style={{
                transform: unfolding ? 'rotateX(-162deg)' : 'rotateX(0deg)',
                opacity: unfolding ? 0 : 1,
                transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Left silk ribbon */}
            <div
              className="absolute left-0 top-1/2 z-10 h-6 w-1/2 transition-all"
              style={{
                background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 78%, white), ${accent}, color-mix(in srgb, ${accent} 75%, black))`,
                transform: unfolding ? 'translate(-120%, -50%)' : 'translate(0, -50%)',
                opacity: unfolding ? 0 : 1,
                transitionDuration: `${Math.round(620 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Right silk ribbon */}
            <div
              className="absolute right-0 top-1/2 z-10 h-6 w-1/2 transition-all"
              style={{
                background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 78%, white), ${accent}, color-mix(in srgb, ${accent} 75%, black))`,
                transform: unfolding ? 'translate(120%, -50%)' : 'translate(0, -50%)',
                opacity: unfolding ? 0 : 1,
                transitionDuration: `${Math.round(620 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />

            {/* Central wax seal */}
            <div
              className={`absolute left-1/2 top-1/2 z-20 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#FBF7EF] text-lg font-medium shadow-xl transition-transform hover:scale-105 ${
                unfolding ? 'animate-seal-dissolve' : ''
              }`}
              style={{
                backgroundColor: accent,
                color: buttonText,
                fontFamily: fontCss,
              }}
            >
              <InvitationLtrToken>{monogram}</InvitationLtrToken>
            </div>

            {stage === 'folded' && (
              <div className="absolute inset-x-0 -bottom-14 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpen();
                  }}
                  className="rounded-full px-6 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-sm transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: accent, color: buttonText }}
                >
                  <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
