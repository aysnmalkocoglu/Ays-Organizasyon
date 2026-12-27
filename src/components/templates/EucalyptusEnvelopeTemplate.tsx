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
  extractMonogram,
  getContrastText,
  getReadableAccent,
  isDarkColor,
  type DeviceMode,
  type InvitationData,
} from '../../types/invitation';
import { InvitationLtrToken, InvitationText } from '../InvitationCanvasBoundary';
import { TemplateOverlayEffects } from './TemplateOverlayEffects';
import { TemplateTopBar } from './TemplateTopBar';

interface EucalyptusEnvelopeTemplateProps {
  data: InvitationData;
  deviceMode: DeviceMode;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

type Stage = 'sealed' | 'flap-open' | 'card-sliding' | 'revealed';

export function EucalyptusEnvelopeTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: EucalyptusEnvelopeTemplateProps) {
  const [stage, setStage] = useState<Stage>('sealed');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('flap-open');
    timersRef.current.push(
      window.setTimeout(() => setStage('card-sliding'), Math.round(520 * speedScale)),
      window.setTimeout(() => setStage('revealed'), Math.round(1450 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      handleOpen();
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('sealed');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.eucalyptusEnvelope;
  const isCompact = deviceMode === 'mobile';
  const accent = data.themeColor || '#546E5A';
  const bg = data.backgroundColor || '#FAF9F6';
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const monogram = data.names.trim() ? extractMonogram(data.names) : copy.common.monogramFallback;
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

  const stageLabel =
    stage === 'sealed'
      ? tplCopy.stageClosed
      : stage === 'revealed'
        ? tplCopy.stageRevealed
        : tplCopy.stageOpening;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#242B25',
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
        showReplay={stage !== 'sealed'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        {stage !== 'revealed' ? (
          <div className={`relative flex min-h-full flex-col items-center justify-center px-5 ${isCompact ? 'pt-18 pb-8' : 'py-14'}`}>
            <div className={`relative perspective-1200 w-full ${isCompact ? 'max-w-[270px]' : 'max-w-[320px]'}`} style={{ aspectRatio: '4 / 3' }}>
              <svg
                viewBox="0 0 120 120"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rotate-12 opacity-85"
              >
                <path
                  d="M12 108 C36 82 64 52 104 16"
                  stroke={dark ? '#B8CEB8' : '#617C64'}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {[
                  { cx: 36, cy: 78, rx: 11, ry: 6, r: -48 },
                  { cx: 52, cy: 84, rx: 10, ry: 5.5, r: 16 },
                  { cx: 52, cy: 60, rx: 12, ry: 6.5, r: -52 },
                  { cx: 68, cy: 64, rx: 11, ry: 6, r: 12 },
                  { cx: 68, cy: 42, rx: 11, ry: 6, r: -46 },
                  { cx: 84, cy: 46, rx: 10, ry: 5.5, r: 18 },
                  { cx: 88, cy: 26, rx: 9, ry: 5, r: -30 },
                ].map((leaf, i) => (
                  <ellipse
                    key={i}
                    cx={leaf.cx}
                    cy={leaf.cy}
                    rx={leaf.rx}
                    ry={leaf.ry}
                    transform={`rotate(${leaf.r} ${leaf.cx} ${leaf.cy})`}
                    fill={dark ? '#8BA68D' : '#8EA690'}
                    fillOpacity={0.5 + (i % 3) * 0.14}
                    stroke={dark ? '#C6DBC7' : '#536D56'}
                    strokeWidth="0.7"
                  />
                ))}
              </svg>

              <div className="absolute inset-0 rounded-[4px] border border-[#D4CFC5] bg-[#E8E2D7] shadow-[0_24px_48px_-24px_rgba(40,48,40,0.34)]" />

              <div
                className="absolute inset-x-4 bottom-3 top-3 rounded-[2px] border border-[#E6E2DA] bg-[#FCFBF9] shadow-sm transition-transform"
                style={{
                  transform:
                    stage === 'card-sliding'
                      ? 'translateY(-78%) scale(1.04)'
                      : 'translateY(4%)',
                  transitionDuration: `${Math.round(900 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  zIndex: 8,
                }}
              />

              <svg
                viewBox="0 0 400 300"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                preserveAspectRatio="none"
              >
                <polygon points="0,0 200,158 0,300" fill="#F0EBE1" stroke="#D8D2C6" strokeWidth="1" />
                <polygon points="400,0 200,158 400,300" fill="#EFEAE0" stroke="#D8D2C6" strokeWidth="1" />
                <polygon points="0,300 200,148 400,300" fill="#F5F1E9" stroke="#D8D2C6" strokeWidth="1" />
              </svg>

              <div
                className="absolute inset-x-0 top-0 h-[56%] origin-top transition-transform"
                style={{
                  transform: stage === 'sealed' ? 'rotateX(0deg)' : 'rotateX(174deg)',
                  transitionDuration: `${Math.round(520 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  zIndex: stage === 'sealed' ? 14 : 4,
                }}
              >
                <svg
                  viewBox="0 0 400 170"
                  className="h-full w-full drop-shadow-sm"
                  preserveAspectRatio="none"
                >
                  <polygon points="0,0 400,0 200,165" fill="#F7F3EC" stroke="#D5CFC3" strokeWidth="1.2" />
                </svg>
              </div>

              <div
                className={`pointer-events-none absolute left-1/2 top-[53%] z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 text-xs font-semibold shadow-md transition-opacity duration-300 ${
                  stage === 'sealed' ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  fontFamily: fontCss,
                  color: buttonText,
                  background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${accent} 65%, white) 0%, ${accent} 72%, color-mix(in srgb, ${accent} 78%, black) 100%)`,
                }}
              >
                <InvitationLtrToken>{monogram}</InvitationLtrToken>
              </div>
            </div>

            {stage === 'sealed' && (
              <div className="relative z-30 -mt-5 w-full max-w-[290px] rounded-2xl border border-[#E5E2DA] bg-[#FCFBF8]/95 px-6 py-5 text-center text-[#252A25] shadow-[0_20px_45px_-24px_rgba(32,36,32,0.28)] backdrop-blur-sm animate-fade-in-soft">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7D786F] uppercase">
                  <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
                </p>
                <h2
                  className="mt-2 text-3xl font-normal sm:text-4xl"
                  style={{ fontFamily: fontCss }}
                >
                  <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                </h2>

                <button
                  type="button"
                  onClick={handleOpen}
                  className="mt-4 w-full rounded-full px-6 py-3 text-xs font-semibold tracking-[0.16em] shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95"
                  style={{ backgroundColor: accent, color: buttonText }}
                >
                  <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    setStage('revealed');
                  }}
                  className="mt-2.5 text-[11px] font-medium text-[#7C776E] underline-offset-4 hover:underline"
                >
                  <InvitationText
                    text={copy.common.openDirectly}
                    invitationLocale={locale}
                    dirMode="locale"
                  />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="animate-card-reveal mx-auto flex min-h-full max-w-xl flex-col items-center justify-between text-center">
            <div className={`mx-auto w-full max-w-[340px] sm:max-w-[380px] ${isCompact ? 'px-8 pt-20' : 'px-12 pt-16'}`}>
              <p
                className="text-[11px] font-medium tracking-[0.16em] uppercase"
                style={{ color: readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <h2
                className={`mt-2 font-normal ${
                  data.fontFamily === 'great-vibes'
                    ? 'text-5xl sm:text-6xl'
                    : isCompact
                      ? 'text-4xl leading-tight'
                      : 'text-5xl leading-tight'
                }`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              <p className="mx-auto mt-3 max-w-[270px] text-sm leading-relaxed opacity-80">
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              <div className="mx-auto mt-6 grid max-w-[270px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y border-current/12 py-3.5">
                <div className="text-left text-[11px] font-medium tracking-wider opacity-75 uppercase">
                  <InvitationText
                    text={displayDate.monthYear || displayDate.text}
                    invitationLocale={locale}
                    dirMode={dateDirMode}
                    isolateLtrTokens
                  />
                </div>

                <div className="flex flex-col items-center">
                  <span
                    className="text-4xl leading-none font-medium tabular-nums"
                    style={{ fontFamily: fontCss, color: readableAccent }}
                  >
                    <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
                  </span>
                </div>

                <div className="text-right text-xs font-semibold tabular-nums">
                  <InvitationText
                    text={displayTime.text}
                    invitationLocale={locale}
                    dirMode={timeDirMode}
                    isolateLtrTokens
                  />
                </div>
              </div>

              <p className="mt-3 text-xs font-medium tracking-wide opacity-80">
                <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>
            </div>

            <div className="mt-4 w-full max-w-[330px] overflow-hidden px-6 pb-4">
              <img
                src={ASSETS.eucalyptusCouple}
                alt={tplCopy.illustrationAlt}
                referrerPolicy="no-referrer"
                className={`h-auto w-full object-contain ${
                  dark
                    ? 'rounded-xl bg-[#FAF8F4]/95 p-2 shadow-md'
                    : 'edge-feather-mask mix-blend-multiply'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
