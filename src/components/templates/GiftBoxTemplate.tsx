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

type Stage = 'closed' | 'popping' | 'card';

export function GiftBoxTemplate({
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
      window.setTimeout(() => setStage('popping'), Math.round(350 * speedScale)),
      window.setTimeout(() => setStage('card'), Math.round(1350 * speedScale))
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
    setStage('popping');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(980 * speedScale))
    );
  };

  const handleReplay = () => {
    clearTimers();
    setStage('closed');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.giftBox;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FCF2F4';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#C66B82';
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
  const isBirthday = data.eventType === 'Doğum Günü';
  const isBlueTheme = ['#4E82AE', '#2F4156'].includes(accent.toUpperCase());

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#231F1D',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'closed'
            ? tplCopy.stageClosed
            : stage === 'popping'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'closed'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects
        addon={stage === 'popping' ? 'confetti' : data.animationAddon}
        accent={readableAccent}
      />

      <div className="preview-scroll relative flex-1 overflow-y-auto">
        {stage !== 'card' ? (
          <div className="flex min-h-full flex-col items-center justify-center px-6 py-16 text-center">
            {/* Tactile Gift Box */}
            <button
              type="button"
              onClick={handleOpen}
              className="group relative flex flex-col items-center focus:outline-none"
              aria-label={tplCopy.openAria}
            >
              {/* Lid + Ribbon Bow */}
              <div
                className={`relative z-20 flex flex-col items-center transition-transform duration-300 ${
                  stage === 'popping' ? 'animate-gift-lid' : 'group-hover:-translate-y-2'
                }`}
              >
                {/* Bow */}
                <svg viewBox="0 0 90 42" className="relative z-10 -mb-1.5 h-11 w-24">
                  <path
                    d="M44 30 C22 4 4 14 10 30 C16 40 32 38 44 32 Z"
                    fill={accent}
                  />
                  <path
                    d="M46 30 C68 4 86 14 80 30 C74 40 58 38 46 32 Z"
                    fill={accent}
                  />
                  <circle cx="45" cy="30" r="7" fill="white" fillOpacity="0.45" />
                </svg>
                {/* Box lid */}
                <div
                  className="h-9 w-48 rounded-md border border-black/10 shadow-md"
                  style={{
                    backgroundColor: dark ? '#2D343E' : '#FFFFFF',
                  }}
                >
                  <div
                    className="mx-auto h-full w-6"
                    style={{ backgroundColor: accent }}
                  />
                </div>
              </div>

              {/* Box base */}
              <div
                className="relative -mt-1 h-36 w-44 rounded-b-lg border border-black/10 shadow-xl"
                style={{
                  backgroundColor: dark ? '#262C35' : '#FFFDF9',
                }}
              >
                <div
                  className="mx-auto h-full w-6"
                  style={{ backgroundColor: accent }}
                />
              </div>
            </button>

            <p className="mt-8 text-xs font-semibold tracking-[0.18em] uppercase" style={{ color: readableAccent }}>
              <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
            </p>
            <h2
              className="mt-2 text-4xl font-normal"
              style={{ fontFamily: fontCss }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>

            {stage === 'closed' && (
              <button
                type="button"
                onClick={handleOpen}
                className="mt-6 rounded-full px-7 py-3 text-xs font-semibold tracking-[0.16em] shadow-sm transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: accent, color: buttonText }}
              >
                <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
              </button>
            )}
          </div>
        ) : (
          <div className="animate-card-reveal mx-auto flex min-h-full max-w-xl flex-col items-center justify-between text-center">
            <div className={`mx-auto w-full max-w-[330px] sm:max-w-[380px] ${isCompact ? 'px-8 pt-20 pb-4' : 'px-12 pt-16 pb-5'}`}>
              <p
                className="text-[11px] font-semibold tracking-[0.18em] uppercase"
                style={{ color: readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <h2
                className={`mt-2 font-normal ${
                  data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
                }`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              <p
                className="mx-auto mt-3 max-w-[265px] text-sm leading-relaxed"
                style={{ color: dark ? '#D4CFC6' : '#524B46' }}
              >
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              <div
                className="mx-auto mt-5 max-w-[265px] border-y py-3.5 text-sm tabular-nums"
                style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(29,28,26,0.12)' }}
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

            <div className="relative mt-auto w-full overflow-hidden px-3 pb-3" style={{ aspectRatio: '4 / 3' }}>
              <img
                src={isBirthday || !isBlueTheme ? ASSETS.babyGirlStreet : ASSETS.babyBoyStreet}
                alt={tplCopy.illustrationAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-lg object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
