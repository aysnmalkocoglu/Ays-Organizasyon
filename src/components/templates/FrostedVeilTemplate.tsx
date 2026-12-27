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
import { InvitationText } from '../InvitationCanvasBoundary';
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

type Stage = 'veiled' | 'clearing' | 'card';

export function FrostedVeilTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('veiled');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runSequence = () => {
    clearTimers();
    setStage('veiled');
    timersRef.current.push(
      window.setTimeout(() => setStage('clearing'), Math.round(350 * speedScale)),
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
    setStage('clearing');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1150 * speedScale))
    );
  };

  const handleReplay = () => {
    clearTimers();
    setStage('veiled');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.frostedVeil;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#F2F3F5';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#2F4156';
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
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
        color: dark ? '#F5F2EC' : '#1E242B',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'veiled'
            ? tplCopy.stageClosed
            : stage === 'clearing'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'veiled'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      <div className="preview-scroll relative flex-1 overflow-y-auto">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-between text-center ${
            isCompact ? 'px-9 pt-20 pb-8' : 'px-12 pt-18 pb-10'
          }`}
        >
          <div className="mx-auto flex w-full max-w-[265px] flex-col items-center sm:max-w-[320px]">
            <p
              className="text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: readableAccent }}
            >
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>

            <h2
              className={`mt-3 font-normal ${
                data.fontFamily === 'great-vibes' ? 'text-6xl' : 'text-5xl'
              } leading-tight`}
              style={{ fontFamily: fontCss }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>

            <div
              className="my-5 h-px w-14 opacity-45"
              style={{ backgroundColor: readableAccent }}
            />

            <p
              className="mx-auto max-w-xs text-sm leading-relaxed"
              style={{ color: dark ? '#CBD3DC' : '#4B5560' }}
            >
              <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            <div
              className="mt-6 w-full max-w-xs border-y py-4 text-sm tabular-nums"
              style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(30,36,43,0.12)' }}
            >
              <p className="font-semibold">
                <InvitationText
                  text={displayDate.text}
                  invitationLocale={locale}
                  dirMode={dateDirMode}
                  isolateLtrTokens
                />
                {' · '}
                <InvitationText
                  text={displayTime.text}
                  invitationLocale={locale}
                  dirMode={timeDirMode}
                  isolateLtrTokens
                />
              </p>
              <p className="mt-1 text-xs opacity-80">
                <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>
            </div>
          </div>

          <div className="mt-4 w-full max-w-[310px] overflow-hidden">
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
      </div>

      {/* Frosted Translucent Veil Overlay */}
      {stage !== 'card' && (
        <div
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpen();
          }}
          className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center backdrop-blur-xl ${
            stage === 'clearing' ? 'pointer-events-none animate-veil-dissolve' : 'cursor-pointer'
          }`}
          style={{
            backgroundColor: dark ? 'rgba(26,32,39,0.72)' : 'rgba(248,249,250,0.68)',
          }}
        >
          <div className="max-w-[260px]">
            <p
              className="text-[10px] font-semibold tracking-[0.22em] uppercase"
              style={{ color: readableAccent }}
            >
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>
            <h2
              className="mt-3 text-4xl font-normal"
              style={{ fontFamily: fontCss }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>
            {stage === 'veiled' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpen();
                }}
                className="mt-6 rounded-full px-6 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-sm transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: accent, color: buttonText }}
              >
                <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
