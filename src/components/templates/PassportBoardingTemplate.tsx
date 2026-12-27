import { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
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

type Stage = 'cover' | 'opening' | 'ticket';

export function PassportBoardingTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('cover');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('opening');
    timersRef.current.push(
      window.setTimeout(() => setStage('ticket'), Math.round(1050 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('cover');
      timersRef.current.push(
        window.setTimeout(() => setStage('opening'), Math.round(300 * speedScale)),
        window.setTimeout(() => setStage('ticket'), Math.round(1350 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('cover');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.passportBoarding;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FFFDF9';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#4B5D3E';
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
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#212521',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'cover'
            ? tplCopy.stageClosed
            : stage === 'opening'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark || stage === 'cover'}
        showReplay={stage !== 'cover'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-center ${
            isCompact ? 'px-8 pt-20 pb-10' : 'px-12 pt-16 pb-10'
          }`}
        >
          {/* Boarding Pass Ticket */}
          <div
            className={`w-full max-w-[300px] overflow-hidden rounded-xl border shadow-[0_24px_50px_-24px_rgba(29,28,26,0.3)] transition-all sm:max-w-[330px] ${
              stage === 'ticket' ? 'opacity-100 scale-100' : 'opacity-25 scale-95'
            }`}
            style={{
              backgroundColor: dark ? '#272E37' : '#FFFFFF',
              borderColor: dark ? 'rgba(255,255,255,0.14)' : '#DDD8CE',
              transitionDuration: `${Math.round(700 * speedScale)}ms`,
            }}
          >
            {/* Header strip */}
            <div
              className="flex items-center justify-between px-5 py-3.5 text-xs"
              style={{ backgroundColor: accent, color: buttonText }}
            >
              <span className="font-semibold tracking-[0.16em] uppercase">
                <InvitationText
                  text={tplCopy.boardingPassTitle}
                  invitationLocale={locale}
                  dirMode="locale"
                />
              </span>
              <span className="font-medium opacity-90">
                <InvitationLtrToken>{monogram}</InvitationLtrToken>
              </span>
            </div>

            <div className="px-5 pt-5 pb-4 text-left">
              <p
                className="text-[10px] font-semibold tracking-[0.18em] uppercase"
                style={{ color: readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>
              <h2
                className="mt-1.5 text-3xl font-normal leading-tight"
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed opacity-80">
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div>
                  <p className="text-[10px] uppercase opacity-60">
                    <InvitationText
                      text={copy.common.dateLabel}
                      invitationLocale={locale}
                      dirMode="locale"
                    />
                  </p>
                  <p className="mt-0.5 font-semibold">
                    <InvitationText
                      text={displayDate.text}
                      invitationLocale={locale}
                      dirMode={dateDirMode}
                      isolateLtrTokens
                    />
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase opacity-60">
                    <InvitationText
                      text={copy.common.timeLabel}
                      invitationLocale={locale}
                      dirMode="locale"
                    />
                  </p>
                  <p className="mt-0.5 font-semibold">
                    <InvitationText
                      text={displayTime.text}
                      invitationLocale={locale}
                      dirMode={timeDirMode}
                      isolateLtrTokens
                    />
                  </p>
                </div>
              </div>

              <div className="mt-3 text-xs">
                <p className="text-[10px] uppercase opacity-60">
                  <InvitationText
                    text={copy.common.routeVenueLabel}
                    invitationLocale={locale}
                    dirMode="locale"
                  />
                </p>
                <p className="mt-0.5 font-semibold">
                  <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                </p>
              </div>
            </div>

            {/* Perforated tear divider */}
            <div className="relative flex items-center py-1">
              <span
                className="h-4 w-4 -ml-2 rounded-full border"
                style={{
                  backgroundColor: bg,
                  borderColor: dark ? 'rgba(255,255,255,0.14)' : '#DDD8CE',
                }}
              />
              <div
                className="mx-1 flex-1 border-t border-dashed"
                style={{ borderColor: dark ? 'rgba(255,255,255,0.22)' : '#C8C1B4' }}
              />
              <span
                className="h-4 w-4 -mr-2 rounded-full border"
                style={{
                  backgroundColor: bg,
                  borderColor: dark ? 'rgba(255,255,255,0.14)' : '#DDD8CE',
                }}
              />
            </div>

            {/* Bottom stub */}
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <img
                src={ASSETS.olivePassport}
                alt={tplCopy.illustrationAlt}
                referrerPolicy="no-referrer"
                className={`h-14 w-20 object-contain ${
                  dark ? 'rounded bg-[#FAF8F4]/95 p-1' : 'edge-feather-mask scale-[1.08] mix-blend-multiply'
                }`}
              />
              <div className="text-right">
                <p
                  className="inline-block rotate-[-4deg] rounded border px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{ borderColor: readableAccent, color: readableAccent }}
                >
                  <InvitationText
                    text={tplCopy.approvedStamp}
                    invitationLocale={locale}
                    dirMode="locale"
                  />
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hinged Passport Booklet Cover */}
      {stage !== 'ticket' && (
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center p-6 perspective-1200 ${
            stage === 'opening' ? 'pointer-events-none' : 'cursor-pointer'
          }`}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpen();
          }}
          aria-label={tplCopy.openAria}
        >
          <div
            className="backface-hidden flex h-[430px] w-full max-w-[300px] origin-left flex-col items-center justify-between rounded-r-xl rounded-l-sm border-2 px-6 py-10 text-center shadow-2xl transition-all"
            style={{
              backgroundColor: isDarkColor(accent) ? accent : '#344132',
              borderColor: 'rgba(232, 211, 162, 0.45)',
              color: '#F4E5C1',
              transform: stage === 'opening' ? 'rotateY(-150deg)' : 'rotateY(0deg)',
              opacity: stage === 'opening' ? 0 : 1,
              transitionDuration: `${Math.round(1020 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <p className="text-[10px] font-semibold tracking-[0.28em] uppercase opacity-85">
              <InvitationText
                text={tplCopy.coverTitle}
                invitationLocale={locale}
                dirMode="locale"
              />
            </p>

            <div className="flex flex-col items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#F4E5C1]/50">
                <Compass className="h-9 w-9 stroke-[1.4]" />
              </div>
              <h2 className="mt-5 text-4xl font-normal" style={{ fontFamily: fontCss }}>
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
              <p className="mt-2 text-[11px] tracking-[0.18em] uppercase opacity-80">
                <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
              </p>
            </div>

            {stage === 'cover' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpen();
                }}
                className="rounded-full border border-[#F4E5C1]/65 bg-white/10 px-6 py-2.5 text-xs font-semibold tracking-[0.16em] text-[#FBF2DB] backdrop-blur-xs transition-colors hover:bg-white/20"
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
