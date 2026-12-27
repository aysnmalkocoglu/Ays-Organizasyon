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
  getContrastText,
  getReadableAccent,
  isDarkColor,
  splitNamesPair,
  type DeviceMode,
  type InvitationData,
} from '../../types/invitation';
import { InvitationText } from '../InvitationCanvasBoundary';
import { TemplateOverlayEffects } from './TemplateOverlayEffects';
import { TemplateTopBar } from './TemplateTopBar';
import { WatercolorButterfly } from './WatercolorButterfly';

interface TemplateProps {
  data: InvitationData;
  deviceMode: DeviceMode;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

type Stage = 'closed' | 'opening' | 'card';

export function StageCurtainTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('closed');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runSequence = () => {
    clearTimers();
    setStage('closed');
    timersRef.current.push(
      window.setTimeout(() => setStage('opening'), Math.round(350 * speedScale)),
      window.setTimeout(() => setStage('card'), Math.round(1450 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      runSequence();
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleOpen = () => {
    clearTimers();
    setStage('opening');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1150 * speedScale))
    );
  };

  const handleReplay = () => {
    clearTimers();
    setStage('closed');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.stageCurtain;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FAF6EE';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#7A3B46';
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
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

  const stageLabel =
    stage === 'closed'
      ? tplCopy.stageClosed
      : stage === 'opening'
        ? tplCopy.stageOpening
        : tplCopy.stageRevealed;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#24201C',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={stageLabel}
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'closed'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Revealed Spotlight Invitation Card */}
      <div className="preview-scroll relative flex-1 overflow-y-auto">
        <div
          className={`mx-auto flex min-h-full max-w-md flex-col items-center justify-center text-center transition-all ${
            isCompact ? 'px-9 pt-20 pb-12' : 'px-12 py-20'
          }`}
          style={{
            opacity: stage === 'card' ? 1 : 0.35,
            transform: stage === 'card' ? 'scale(1)' : 'scale(0.95)',
            transitionDuration: `${Math.round(800 * speedScale)}ms`,
            background: dark
              ? `radial-gradient(circle at center, ${accent}33 0%, transparent 70%)`
              : `radial-gradient(circle at center, ${accent}18 0%, transparent 68%)`,
          }}
        >
          <p
            className="text-xs font-semibold tracking-[0.2em] uppercase"
            style={{ color: readableAccent }}
          >
            <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
          </p>

          <div
            className="my-5 h-px w-12 opacity-60"
            style={{ backgroundColor: readableAccent }}
          />

          <h2
            className={`${
              data.fontFamily === 'great-vibes' ? 'text-6xl' : 'text-5xl'
            } leading-[1.08] font-normal`}
            style={{ fontFamily: fontCss }}
          >
            <InvitationText text={firstName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>
          {secondName && (
            <>
              <span
                className="my-1 text-2xl italic"
                style={{ fontFamily: fontCss, color: readableAccent }}
              >
                &amp;
              </span>
              <h2
                className={`${
                  data.fontFamily === 'great-vibes' ? 'text-6xl' : 'text-5xl'
                } leading-[1.08] font-normal`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={secondName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
            </>
          )}

          <p
            className="mx-auto mt-5 max-w-xs text-sm leading-relaxed"
            style={{ color: dark ? '#D4CFC6' : '#575049' }}
          >
            <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </p>

          <div
            className="mt-7 w-full max-w-xs border-y py-4 text-sm tabular-nums"
            style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(29,28,26,0.12)' }}
          >
            <p className="font-semibold">
              <InvitationText
                text={displayDate.text}
                invitationLocale={locale}
                dirMode={dateDirMode}
                isolateLtrTokens
              />
            </p>
            <p className="mt-1 opacity-80">
              <InvitationText
                text={displayTime.text}
                invitationLocale={locale}
                dirMode={timeDirMode}
                isolateLtrTokens
              />
            </p>
            <p className="mt-1.5 text-xs opacity-85">
              <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>
          </div>

          <div className="mt-6 animate-butterfly-flutter opacity-95">
            <WatercolorButterfly
              className="h-20 w-24"
              accent={readableAccent}
              isDark={dark}
            />
          </div>
        </div>
      </div>

      {/* Theatrical Velvet Double Curtains */}
      {stage !== 'card' && (
        <div className="absolute inset-0 z-30 flex overflow-hidden">
          <div
            onClick={handleOpen}
            className="h-full w-1/2 cursor-pointer transition-transform"
            style={{
              transform: stage === 'opening' ? 'translateX(-105%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1150 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              background: `repeating-linear-gradient(90deg, ${accent} 0px, color-mix(in srgb, ${accent} 72%, black) 22px, ${accent} 44px)`,
            }}
          />
          <div
            onClick={handleOpen}
            className="h-full w-1/2 cursor-pointer transition-transform"
            style={{
              transform: stage === 'opening' ? 'translateX(105%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1150 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              background: `repeating-linear-gradient(90deg, ${accent} 0px, color-mix(in srgb, ${accent} 72%, black) 22px, ${accent} 44px)`,
            }}
          />

          {/* Top curtain valance */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-14 transition-transform"
            style={{
              transform: stage === 'opening' ? 'translateY(-110%)' : 'translateY(0)',
              transitionDuration: `${Math.round(900 * speedScale)}ms`,
              background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 62%, black), ${accent})`,
            }}
          />

          {stage === 'closed' && (
            <div className="pointer-events-auto absolute left-1/2 top-1/2 z-40 w-[82%] max-w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/25 bg-white/95 px-6 py-7 text-center text-[#1D1C1A] shadow-2xl">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#6B665D] uppercase">
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>
              <h2
                className="mt-2 text-4xl font-normal"
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
              <button
                type="button"
                onClick={handleOpen}
                className="mt-5 w-full rounded-full px-5 py-3 text-xs font-semibold tracking-[0.16em] transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: accent, color: buttonText }}
              >
                <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
