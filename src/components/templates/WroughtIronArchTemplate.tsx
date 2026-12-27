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

interface WroughtIronArchTemplateProps {
  data: InvitationData;
  deviceMode: DeviceMode;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

type Stage = 'closed' | 'opening' | 'revealed';

export function WroughtIronArchTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: WroughtIronArchTemplateProps) {
  const [stage, setStage] = useState<Stage>('closed');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('opening');
    timersRef.current.push(
      window.setTimeout(() => setStage('revealed'), Math.round(1350 * speedScale))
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
    setStage('closed');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.wroughtIronArch;
  const isCompact = deviceMode === 'mobile';
  const isBirthday = data.eventType === 'Doğum Günü';
  const accent = data.themeColor || '#4B5D3E';
  const bg = data.backgroundColor || '#FAF7F2';
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const gatesOpen = stage !== 'closed';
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
        : isBirthday
          ? tplCopy.stageRevealedGarden
          : tplCopy.stageRevealedFloral;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#232722',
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

      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-between text-center transition-all ${
            isCompact ? 'px-9 pt-20 pb-8' : 'px-12 pt-16 pb-8'
          }`}
          style={{
            opacity: stage === 'revealed' ? 1 : 0.45,
            transform: stage === 'revealed' ? 'scale(1)' : 'scale(0.96)',
            transitionDuration: `${Math.round(900 * speedScale)}ms`,
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div className="relative z-10 mx-auto flex w-full max-w-[265px] flex-col items-center sm:max-w-[320px]">
            <p
              className="text-[11px] font-semibold tracking-[0.18em] uppercase"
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
              style={{ fontFamily: fontCss, textWrap: 'balance' }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>

            <p className="mx-auto mt-3 max-w-xs text-xs leading-relaxed opacity-80 sm:text-sm">
              <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            <div className="mt-5 grid w-full max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y border-current/12 py-3">
              <span className="text-left text-[11px] font-medium tracking-wider opacity-75 uppercase">
                <InvitationText
                  text={displayDate.monthYear || displayDate.text}
                  invitationLocale={locale}
                  dirMode={dateDirMode}
                  isolateLtrTokens
                />
              </span>

              <div className="flex items-center justify-center">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-full text-lg font-medium tabular-nums shadow-sm"
                  style={{ fontFamily: fontCss, backgroundColor: accent, color: buttonText }}
                >
                  <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
                </span>
              </div>

              <span className="text-right text-xs font-semibold tabular-nums">
                <InvitationText
                  text={displayTime.text}
                  invitationLocale={locale}
                  dirMode={timeDirMode}
                  isolateLtrTokens
                />
              </span>
            </div>

            <p className="mt-2.5 text-xs font-medium opacity-80">
              <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>
          </div>

          <div className="relative mt-4 w-full max-w-[320px] overflow-hidden rounded-lg">
            <img
              src={isBirthday ? ASSETS.babyGirlStreet : ASSETS.floralArchCouple}
              alt={isBirthday ? tplCopy.birthdayIllustrationAlt : tplCopy.coupleIllustrationAlt}
              referrerPolicy="no-referrer"
              className={`mx-auto h-auto max-h-[340px] w-full ${
                isBirthday
                  ? 'rounded-lg object-cover shadow-sm'
                  : `object-contain ${dark ? 'rounded-xl bg-[#FAF8F4]/95 p-2 shadow-md' : 'edge-feather-mask scale-[1.06] mix-blend-multiply'}`
              }`}
            />
          </div>
        </div>

        {/* Double Hinged Wrought-Iron Floral Gates Overlay */}
        {stage !== 'revealed' && (
          <div className="absolute inset-0 z-20 flex overflow-hidden perspective-1200">
            <div
              onClick={handleOpen}
              className="h-full w-1/2 origin-left cursor-pointer border-r border-[#3E433B] bg-[#2D352E]/94 transition-transform"
              style={{
                transform: gatesOpen ? 'rotateY(-112deg) translateX(-14%)' : 'rotateY(0deg)',
                transitionDuration: `${Math.round(1350 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg viewBox="0 0 220 560" className="h-full w-full" preserveAspectRatio="xMaxYMid slice">
                <g stroke="#C6B696" strokeWidth="2.4" fill="none" opacity="0.9">
                  <rect x="6" y="18" width="208" height="524" strokeWidth="4" />
                  <line x1="48" y1="18" x2="48" y2="542" />
                  <line x1="90" y1="18" x2="90" y2="542" />
                  <line x1="132" y1="18" x2="132" y2="542" />
                  <line x1="174" y1="18" x2="174" y2="542" />
                  <line x1="6" y1="280" x2="214" y2="280" strokeWidth="3.5" />
                  <path d="M174,150 C130,150 130,86 174,86 C205,86 205,126 185,132" />
                  <path d="M174,410 C130,410 130,346 174,346 C205,346 205,386 185,392" />
                  <circle cx="132" cy="280" r="24" />
                </g>
                <g>
                  <circle cx="182" cy="148" r="15" fill="#F8F2E8" />
                  <circle cx="162" cy="168" r="12" fill="#ECE2D3" />
                  <ellipse cx="146" cy="150" rx="13" ry="6" transform="rotate(-35 146 150)" fill="#7E9682" />
                  <circle cx="176" cy="396" r="14" fill="#F8F2E8" />
                  <ellipse cx="154" cy="388" rx="13" ry="6" transform="rotate(-25 154 388)" fill="#6C8470" />
                </g>
                <circle cx="194" cy="280" r="8" stroke="#E5D4B3" strokeWidth="2.5" fill="none" />
              </svg>
            </div>

            <div
              onClick={handleOpen}
              className="h-full w-1/2 origin-right cursor-pointer border-l border-[#3E433B] bg-[#2D352E]/94 transition-transform"
              style={{
                transform: gatesOpen ? 'rotateY(112deg) translateX(14%)' : 'rotateY(0deg)',
                transitionDuration: `${Math.round(1350 * speedScale)}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg viewBox="0 0 220 560" className="h-full w-full" preserveAspectRatio="xMinYMid slice">
                <g stroke="#C6B696" strokeWidth="2.4" fill="none" opacity="0.9">
                  <rect x="6" y="18" width="208" height="524" strokeWidth="4" />
                  <line x1="46" y1="18" x2="46" y2="542" />
                  <line x1="88" y1="18" x2="88" y2="542" />
                  <line x1="130" y1="18" x2="130" y2="542" />
                  <line x1="172" y1="18" x2="172" y2="542" />
                  <line x1="6" y1="280" x2="214" y2="280" strokeWidth="3.5" />
                  <path d="M46,150 C90,150 90,86 46,86 C15,86 15,126 35,132" />
                  <path d="M46,410 C90,410 90,346 46,346 C15,346 15,386 35,392" />
                  <circle cx="88" cy="280" r="24" />
                </g>
                <g>
                  <circle cx="38" cy="148" r="15" fill="#F8F2E8" />
                  <circle cx="58" cy="168" r="12" fill="#ECE2D3" />
                  <ellipse cx="74" cy="150" rx="13" ry="6" transform="rotate(35 74 150)" fill="#7E9682" />
                  <circle cx="44" cy="396" r="14" fill="#F8F2E8" />
                  <ellipse cx="66" cy="388" rx="13" ry="6" transform="rotate(25 66 388)" fill="#6C8470" />
                </g>
                <circle cx="26" cy="280" r="8" stroke="#E5D4B3" strokeWidth="2.5" fill="none" />
              </svg>
            </div>

            {stage === 'closed' && (
              <div className="pointer-events-auto absolute left-1/2 top-1/2 z-30 w-[82%] max-w-[290px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#E6E0D6] bg-[#FAF7F2]/95 px-6 py-7 text-center text-[#262B24] shadow-[0_24px_54px_-20px_rgba(0,0,0,0.45)] backdrop-blur-sm animate-fade-in-soft">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#6B6A60] uppercase">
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
                  className="mt-5 w-full rounded-full px-6 py-3 text-xs font-semibold tracking-[0.16em] shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95"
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
                  className="mt-3 text-[11px] font-medium text-[#706F66] underline-offset-4 hover:underline"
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
        )}
      </div>
    </div>
  );
}
