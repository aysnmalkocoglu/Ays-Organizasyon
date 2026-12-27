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
  getContrastText,
  getReadableAccent,
  isDarkColor,
  splitNamesPair,
  type DeviceMode,
  type InvitationData,
  type SplitSideChoice,
} from '../../types/invitation';
import { InvitationLtrToken, InvitationText } from '../InvitationCanvasBoundary';
import { TemplateOverlayEffects } from './TemplateOverlayEffects';
import { TemplateTopBar } from './TemplateTopBar';

interface SplitChoiceTemplateProps {
  variant: 'wedding-sides' | 'baby-shower';
  data: InvitationData;
  deviceMode: DeviceMode;
  sideChoice: SplitSideChoice;
  onSelectSide: (choice: SplitSideChoice) => void;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

function TeddyIcon({ hovered }: { hovered: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-12 w-12 drop-shadow-sm transition-transform duration-300 ${
        hovered ? 'scale-115 animate-icon-hover' : ''
      }`}
    >
      <circle cx="19" cy="18" r="8" fill="#C98A52" />
      <circle cx="19" cy="18" r="4.5" fill="#E3B386" />
      <circle cx="45" cy="18" r="8" fill="#C98A52" />
      <circle cx="45" cy="18" r="4.5" fill="#E3B386" />
      <ellipse cx="32" cy="46" rx="15" ry="13" fill="#C98A52" />
      <ellipse cx="32" cy="47" rx="9" ry="8" fill="#E5BE96" />
      <circle cx="17" cy="44" r="6" fill="#B97B45" />
      <circle cx="47" cy="44" r="6" fill="#B97B45" />
      <circle cx="32" cy="28" r="15" fill="#CF9058" />
      <ellipse cx="32" cy="33" rx="6.5" ry="5" fill="#E7C29C" />
      <circle cx="26.5" cy="26" r="2.1" fill="#3D2817" />
      <circle cx="37.5" cy="26" r="2.1" fill="#3D2817" />
      <ellipse cx="32" cy="31.5" rx="2.5" ry="1.8" fill="#4A2E1A" />
      <path d="M29.5 34.5 Q32 36.8 34.5 34.5" stroke="#4A2E1A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function RibbonBowIcon({ hovered }: { hovered: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-12 w-12 drop-shadow-sm transition-transform duration-300 ${
        hovered ? 'scale-115 animate-icon-hover' : ''
      }`}
    >
      <path d="M27 31 L14 50 L23 47 L28 54 L31 35 Z" fill="#C94A60" />
      <path d="M37 31 L50 50 L41 47 L36 54 L33 35 Z" fill="#C94A60" />
      <path d="M31 28 C16 14 7 22 11 32 C14 38 25 36 31 31 Z" fill="#E05A72" />
      <path d="M33 28 C48 14 57 22 53 32 C50 38 39 36 33 31 Z" fill="#E05A72" />
      <ellipse cx="32" cy="29" rx="5.5" ry="5" fill="#B83B52" />
    </svg>
  );
}

function GroomEmblem({ hovered }: { hovered: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-12 w-12 drop-shadow-sm transition-transform duration-300 ${
        hovered ? 'scale-115 animate-icon-hover' : ''
      }`}
    >
      <path d="M10 20 L31 32 L10 44 Z" fill="#3B6488" />
      <path d="M54 20 L33 32 L54 44 Z" fill="#3B6488" />
      <rect x="27" y="25" width="10" height="14" rx="4" fill="#2A4C6B" />
    </svg>
  );
}

function BrideEmblem({ hovered }: { hovered: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-12 w-12 drop-shadow-sm transition-transform duration-300 ${
        hovered ? 'scale-115 animate-icon-hover' : ''
      }`}
    >
      <circle cx="32" cy="36" r="14" stroke="#E9A2B3" strokeWidth="3.5" fill="none" />
      <polygon points="32,12 40,21 32,27 24,21" fill="#FFFFFF" stroke="#E18FA3" strokeWidth="1.5" />
    </svg>
  );
}

export function SplitChoiceTemplate({
  variant,
  data,
  deviceMode,
  sideChoice,
  onSelectSide,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: SplitChoiceTemplateProps) {
  const [hoveredSide, setHoveredSide] = useState<'left' | 'right' | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const timerRef = useRef<number | null>(null);

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const isBaby = variant === 'baby-shower';
  const isCompact = deviceMode === 'mobile';
  const [rawFirstName, secondName] = splitNamesPair(data.names);
  const firstName = data.names.trim() ? rawFirstName : copy.common.guestFallbackName;
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const localizedEventType = data.eventType
    ? getLocalizedInvitationEventType(data.eventType, locale)
    : isBaby
      ? copy.sideChoice.babyShower.fallbackEyebrow
      : copy.sideChoice.wedding.fallbackEyebrow;
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue}`,
  });

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleChoose = (choice: 'left' | 'right') => {
    clearTimer();
    setIsOpening(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onSelectSide(choice);
      setIsOpening(false);
    }, Math.round(520 * speedScale));
  };

  useEffect(() => {
    if (playTrigger > 0) {
      handleChoose(sideChoice ?? 'right');
    }
    return () => clearTimer();
  }, [playTrigger]);

  const handleReset = () => {
    clearTimer();
    setIsOpening(false);
    setHoveredSide(null);
    onSelectSide(null);
  };

  const revealedCardBg = data.backgroundColor
    ? data.backgroundColor
    : isBaby
      ? sideChoice === 'left'
        ? '#EEF5FA'
        : '#FCF2F4'
      : '#FCF4F6';

  const dark = isDarkColor(revealedCardBg);

  const rawAccent =
    data.themeColor ||
    (isBaby
      ? sideChoice === 'left'
        ? '#4E82AE'
        : '#C66B82'
      : sideChoice === 'left'
        ? '#3D6587'
        : '#B75E75');

  const revealedAccent = getReadableAccent(rawAccent, revealedCardBg);

  const leftWidth =
    hoveredSide === 'left' ? '58%' : hoveredSide === 'right' ? '42%' : '50%';
  const rightWidth =
    hoveredSide === 'right' ? '58%' : hoveredSide === 'left' ? '42%' : '50%';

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
  const rawTimeTokens = data.time.trim() ? data.time.trim().split(/\s+/) : [];
  const hasUserTimePrefix =
    displayTime.source === 'user-custom-text' && rawTimeTokens.length > 1;
  const leftTimeLabel = hasUserTimePrefix
    ? rawTimeTokens[0]
    : copy.common.eventFallbackBadge;
  const rightTimeLabel =
    displayTime.source === 'system-formatted'
      ? displayTime.text
      : rawTimeTokens.slice(-1)[0] ?? displayTime.text;

  const barLabel =
    sideChoice === null
      ? copy.sideChoice.stagePrompt
      : isBaby
        ? sideChoice === 'left'
          ? copy.sideChoice.babyShower.leftStageBadge
          : copy.sideChoice.babyShower.rightStageBadge
        : sideChoice === 'left'
          ? copy.sideChoice.wedding.leftLabel
          : copy.sideChoice.wedding.rightLabel;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: sideChoice ? revealedCardBg : '#F6F5F1',
        color: sideChoice && dark ? '#F5F2EC' : '#1E2326',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={barLabel}
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReset}
        isCompact={isCompact}
        isDark={Boolean(sideChoice && dark)}
        showReplay={sideChoice !== null}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={revealedAccent} />

      {/* Revealed Card */}
      <div className="preview-scroll relative h-full w-full overflow-y-auto">
        <div
          className={`mx-auto flex min-h-full max-w-xl flex-col justify-between text-center transition-all ${
            sideChoice ? 'opacity-100 scale-100' : 'opacity-40 scale-95'
          }`}
          style={{ transitionDuration: `${Math.round(700 * speedScale)}ms` }}
        >
          <div className={`mx-auto w-full max-w-[330px] sm:max-w-[380px] ${isCompact ? 'px-8 pt-20 pb-3' : 'px-12 pt-16 pb-4'}`}>
            <p
              className="text-[11px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: revealedAccent }}
            >
              <InvitationText
                text={isBaby ? copy.sideChoice.babyShower.revealedEyebrow : heading}
                invitationLocale={locale}
                dirMode="locale"
              />
            </p>

            <div className="mt-4 flex flex-col items-center">
              <h2
                className={`${
                  data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
                } font-medium tracking-tight`}
                style={{ fontFamily: fontCss }}
              >
                <InvitationText text={firstName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>
              {secondName && (
                <>
                  <span
                    className="my-0.5 text-lg italic"
                    style={{ fontFamily: fontCss, color: revealedAccent }}
                  >
                    &amp;
                  </span>
                  <h2
                    className={`${
                      data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
                    } font-medium tracking-tight`}
                    style={{ fontFamily: fontCss }}
                  >
                    <InvitationText text={secondName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                  </h2>
                </>
              )}
            </div>

            <p className="mx-auto mt-4 max-w-[265px] text-xs leading-relaxed opacity-80 sm:text-sm">
              <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            <div className="mx-auto mt-6 grid max-w-[265px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y border-current/12 py-3.5">
              <div className="text-left text-[11px] font-medium tracking-wider opacity-75 uppercase">
                <InvitationText
                  text={leftTimeLabel}
                  invitationLocale={locale}
                  dirMode={hasUserTimePrefix ? 'auto' : 'locale'}
                  isolateLtrTokens
                />
              </div>

              <div className="flex flex-col items-center">
                {displayDate.day ? (
                  <>
                    <span
                      className="text-4xl leading-none font-medium tabular-nums"
                      style={{ fontFamily: fontCss, color: revealedAccent }}
                    >
                      <InvitationLtrToken>{displayDate.day}</InvitationLtrToken>
                    </span>
                    <span className="mt-1 text-[10px] font-medium tracking-widest opacity-65 uppercase">
                      <InvitationText
                        text={displayDate.monthYear}
                        invitationLocale={locale}
                        dirMode={dateDirMode}
                        isolateLtrTokens
                      />
                    </span>
                  </>
                ) : (
                  <span
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: revealedAccent }}
                  >
                    <InvitationText
                      text={displayDate.text}
                      invitationLocale={locale}
                      dirMode={dateDirMode}
                      isolateLtrTokens
                    />
                  </span>
                )}
              </div>

              <div className="text-right text-xs font-semibold tabular-nums">
                <InvitationText
                  text={rightTimeLabel}
                  invitationLocale={locale}
                  dirMode={timeDirMode}
                  isolateLtrTokens
                />
              </div>
            </div>

            <p className="mt-3 text-[11px] font-medium tracking-[0.12em] opacity-80 uppercase">
              <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </p>

            {sideChoice && (
              <div
                className={`mt-4 inline-flex items-center gap-1 rounded-md border p-1 ${
                  dark
                    ? 'border-white/20 bg-white/10 text-white'
                    : 'border-black/10 bg-white/80 text-[#2C2C2C]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSide('left')}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    sideChoice === 'left'
                      ? ''
                      : dark
                        ? 'hover:bg-white/10'
                        : 'hover:bg-black/5'
                  }`}
                  style={
                    sideChoice === 'left'
                      ? {
                          backgroundColor: isBaby ? '#3F76A2' : '#3D6587',
                          color: getContrastText(isBaby ? '#3F76A2' : '#3D6587'),
                        }
                      : undefined
                  }
                >
                  <InvitationText
                    text={isBaby ? copy.sideChoice.babyShower.leftLabel : copy.sideChoice.wedding.leftLabel}
                    invitationLocale={locale}
                    dirMode="locale"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSide('right')}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                    sideChoice === 'right'
                      ? ''
                      : dark
                        ? 'hover:bg-white/10'
                        : 'hover:bg-black/5'
                  }`}
                  style={
                    sideChoice === 'right'
                      ? {
                          backgroundColor: isBaby ? '#BE647D' : '#B75E75',
                          color: getContrastText(isBaby ? '#BE647D' : '#B75E75'),
                        }
                      : undefined
                  }
                >
                  <InvitationText
                    text={isBaby ? copy.sideChoice.babyShower.rightLabel : copy.sideChoice.wedding.rightLabel}
                    invitationLocale={locale}
                    dirMode="locale"
                  />
                </button>
              </div>
            )}
          </div>

          <div className="relative mt-auto w-full overflow-hidden px-3 pb-3" style={{ aspectRatio: '4 / 3' }}>
            <img
              src={
                isBaby
                  ? sideChoice === 'left'
                    ? ASSETS.babyBoyStreet
                    : ASSETS.babyGirlStreet
                  : ASSETS.floralArchCouple
              }
              alt={
                isBaby
                  ? copy.templates.splitChoice.babyIllustrationAlt
                  : copy.templates.splitChoice.weddingIllustrationAlt
              }
              referrerPolicy="no-referrer"
              className={`h-full w-full ${
                isBaby
                  ? 'rounded-lg object-cover'
                  : `object-contain ${dark ? 'rounded-xl bg-[#FAF8F4]/95 p-2 shadow-md' : 'edge-feather-mask scale-[1.05] px-2 mix-blend-multiply'}`
              }`}
            />
          </div>
        </div>
      </div>

      {/* Animated Split-Screen Curtains */}
      {sideChoice === null && (
        <div className="absolute inset-0 z-20 flex overflow-hidden">
          <button
            type="button"
            onMouseEnter={() => setHoveredSide('left')}
            onMouseLeave={() => setHoveredSide(null)}
            onFocus={() => setHoveredSide('left')}
            onBlur={() => setHoveredSide(null)}
            onClick={() => handleChoose('left')}
            style={{
              width: leftWidth,
              transform: isOpening ? 'translateX(-102%)' : 'translateX(0)',
              transitionDuration: `${Math.round(520 * speedScale)}ms`,
              background: isBaby
                ? 'linear-gradient(180deg, #98CCE2 0%, #86BDD6 50%, #72AAC6 100%)'
                : 'linear-gradient(180deg, #88B0CE 0%, #6D95B5 55%, #567B9C 100%)',
            }}
            className="group relative flex h-full cursor-pointer flex-col items-center justify-end overflow-hidden pb-20 text-white transition-all focus:outline-none"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-opacity duration-300 ${
                hoveredSide === 'left' ? 'animate-shimmer opacity-100' : 'opacity-0'
              }`}
            />
            <div className="relative z-10 flex flex-col items-center px-3 transition-transform duration-300 group-hover:-translate-y-2">
              {isBaby ? (
                <TeddyIcon hovered={hoveredSide === 'left'} />
              ) : (
                <GroomEmblem hovered={hoveredSide === 'left'} />
              )}
              <span className="mt-2 font-serif text-xl font-medium tracking-wide drop-shadow-sm">
                <InvitationText
                  text={isBaby ? copy.sideChoice.babyShower.leftLabel : copy.sideChoice.wedding.leftLabel}
                  invitationLocale={locale}
                  dirMode="locale"
                />
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.16em] text-white/88 uppercase">
                <InvitationText
                  text={isBaby ? copy.sideChoice.babyShower.leftTeam : copy.sideChoice.wedding.leftSubtitle}
                  invitationLocale={locale}
                  dirMode="locale"
                />
              </span>
            </div>
          </button>

          <button
            type="button"
            onMouseEnter={() => setHoveredSide('right')}
            onMouseLeave={() => setHoveredSide(null)}
            onFocus={() => setHoveredSide('right')}
            onBlur={() => setHoveredSide(null)}
            onClick={() => handleChoose('right')}
            style={{
              width: rightWidth,
              transform: isOpening ? 'translateX(102%)' : 'translateX(0)',
              transitionDuration: `${Math.round(520 * speedScale)}ms`,
              background: isBaby
                ? 'linear-gradient(180deg, #F3AEB9 0%, #EB97A7 50%, #DF7F94 100%)'
                : 'linear-gradient(180deg, #E8A8B6 0%, #D98A9C 55%, #C67085 100%)',
            }}
            className="group relative flex h-full cursor-pointer flex-col items-center justify-end overflow-hidden pb-20 text-white transition-all focus:outline-none"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-opacity duration-300 ${
                hoveredSide === 'right' ? 'animate-shimmer opacity-100' : 'opacity-0'
              }`}
            />
            <div className="relative z-10 flex flex-col items-center px-3 transition-transform duration-300 group-hover:-translate-y-2">
              {isBaby ? (
                <RibbonBowIcon hovered={hoveredSide === 'right'} />
              ) : (
                <BrideEmblem hovered={hoveredSide === 'right'} />
              )}
              <span className="mt-2 font-serif text-xl font-medium tracking-wide drop-shadow-sm">
                <InvitationText
                  text={isBaby ? copy.sideChoice.babyShower.rightLabel : copy.sideChoice.wedding.rightLabel}
                  invitationLocale={locale}
                  dirMode="locale"
                />
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.16em] text-white/88 uppercase">
                <InvitationText
                  text={isBaby ? copy.sideChoice.babyShower.rightTeam : copy.sideChoice.wedding.rightSubtitle}
                  invitationLocale={locale}
                  dirMode="locale"
                />
              </span>
            </div>
          </button>

          <div
            className={`pointer-events-none absolute inset-x-0 z-30 flex flex-col items-center px-6 text-center text-white transition-opacity duration-300 ${
              isCompact ? 'top-20' : 'top-16'
            } ${
              isOpening ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="rounded-full bg-white/22 px-3.5 py-1 text-[10px] font-semibold tracking-[0.2em] uppercase backdrop-blur-sm">
              <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
            </span>

            <h2
              className="mt-4 text-4xl leading-none font-normal drop-shadow-sm sm:text-5xl"
              style={{ fontFamily: fontCss }}
            >
              <InvitationText text={firstName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>
            {secondName && (
              <>
                <span className="my-1 font-serif text-base italic opacity-90">&amp;</span>
                <h2
                  className="text-4xl leading-none font-normal drop-shadow-sm sm:text-5xl"
                  style={{ fontFamily: fontCss }}
                >
                  <InvitationText text={secondName} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
                </h2>
              </>
            )}

            <p className="mt-4 font-serif text-2xl italic tracking-wide drop-shadow-sm">
              <InvitationText
                text={isBaby ? copy.sideChoice.babyShower.question : copy.sideChoice.wedding.question}
                invitationLocale={locale}
                dirMode="locale"
              />
            </p>

            <span className="mt-3 rounded-full bg-black/20 px-4 py-1.5 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
              <InvitationText
                text={copy.sideChoice.selectPromptSubtitle}
                invitationLocale={locale}
                dirMode="locale"
              />
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleChoose('right')}
            className={`absolute bottom-5 left-1/2 z-30 -translate-x-1/2 text-[11px] font-medium tracking-wide text-white/90 underline-offset-4 transition-opacity hover:underline ${
              isOpening ? 'opacity-0' : 'opacity-100'
            }`}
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
  );
}
