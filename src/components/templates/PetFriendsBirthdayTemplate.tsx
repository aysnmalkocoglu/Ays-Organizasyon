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

type Stage = 'idle' | 'opening' | 'card';

function AnimatedPuppy({ excited = false, compact = false }: { excited?: boolean; compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`${compact ? 'h-16 w-16' : 'h-24 w-24 sm:h-28 sm:w-28'} overflow-visible drop-shadow-sm`}
      aria-hidden="true"
    >
      {/* Wagging tail pivoted at rump */}
      <g
        className={excited ? 'animate-tail-wag-excited' : 'animate-tail-wag'}
        style={{ transformOrigin: '34px 78px' }}
      >
        <path
          d="M34 78 Q14 70 12 52 Q16 49 22 57 Q24 68 37 74 Z"
          fill="#E5C898"
          stroke="#A88450"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>

      {/* Body */}
      <ellipse cx="56" cy="84" rx="24" ry="20" fill="#F2DEC0" stroke="#A88450" strokeWidth="2" />
      {/* Belly */}
      <ellipse cx="58" cy="87" rx="13" ry="13" fill="#FFF7E8" />
      {/* Paws */}
      <ellipse cx="44" cy="101" rx="8" ry="5.5" fill="#F2DEC0" stroke="#A88450" strokeWidth="1.8" />
      <ellipse cx="68" cy="101" rx="8" ry="5.5" fill="#F2DEC0" stroke="#A88450" strokeWidth="1.8" />

      {/* Head group with gentle tilt */}
      <g className={excited ? 'animate-puppy-bob' : ''}>
        {/* Floppy ears */}
        <path
          d="M37 42 Q22 46 25 66 Q33 68 39 54 Z"
          fill="#DFBE89"
          stroke="#A88450"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M79 42 Q94 46 91 66 Q83 68 77 54 Z"
          fill="#DFBE89"
          stroke="#A88450"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Head */}
        <circle cx="58" cy="50" r="24" fill="#F6E5C8" stroke="#A88450" strokeWidth="2" />
        {/* Soft cheek blush */}
        <ellipse cx="44" cy="56" rx="4.5" ry="2.8" fill="#E8A9A4" opacity="0.55" />
        <ellipse cx="72" cy="56" rx="4.5" ry="2.8" fill="#E8A9A4" opacity="0.55" />

        {/* Blinking eyes */}
        <g className="animate-pet-blink" style={{ transformOrigin: '58px 47px' }}>
          <circle cx="49" cy="47" r="3.2" fill="#2E241C" />
          <circle cx="50" cy="45.8" r="1.1" fill="#FFFFFF" />
          <circle cx="67" cy="47" r="3.2" fill="#2E241C" />
          <circle cx="68" cy="45.8" r="1.1" fill="#FFFFFF" />
        </g>

        {/* Nose & happy smile */}
        <ellipse cx="58" cy="54" rx="4.2" ry="3" fill="#3B2D23" />
        <path
          d="M52 59 Q58 64 64 59"
          fill="none"
          stroke="#3B2D23"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M56 61.5 Q58 68 60 61.5 Z" fill="#E28489" />

        {/* Striped party hat */}
        <path
          d="M45 29 L58 6 L71 29 Z"
          fill="#96B09A"
          stroke="#6A856E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M49 23 L67 23" stroke="#F6E6BC" strokeWidth="3" strokeLinecap="round" />
        <path d="M53 16 L63 16" stroke="#E8B8B3" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="58" cy="5" r="3.8" fill="#E5C072" stroke="#B68E3B" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

function AnimatedKitten({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 110 110"
      className={`${compact ? 'h-14 w-14' : 'h-20 w-20 sm:h-24 sm:w-24'} overflow-visible drop-shadow-sm`}
      aria-hidden="true"
    >
      {/* Swishing curved tail */}
      <g className="animate-cat-tail" style={{ transformOrigin: '78px 82px' }}>
        <path
          d="M78 82 Q98 76 96 52 Q95 44 89 47 Q87 51 90 56 Q91 70 74 76"
          fill="none"
          stroke="#E3A872"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M78 82 Q98 76 96 52 Q95 44 89 47 Q87 51 90 56 Q91 70 74 76"
          fill="none"
          stroke="#AE7442"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* Body */}
      <ellipse cx="54" cy="80" rx="22" ry="18" fill="#F2C89E" stroke="#AE7442" strokeWidth="1.9" />
      <ellipse cx="54" cy="83" rx="11" ry="11" fill="#FFF7EB" />
      {/* Tiny bow tie */}
      <path d="M46 66 L54 69 L46 72 Z" fill="#D98B98" stroke="#A85D6A" strokeWidth="1.2" />
      <path d="M62 66 L54 69 L62 72 Z" fill="#D98B98" stroke="#A85D6A" strokeWidth="1.2" />
      <circle cx="54" cy="69" r="2.2" fill="#C46E7D" />

      {/* Ears */}
      <path
        d="M36 42 L34 22 L49 34 Z"
        fill="#F2C89E"
        stroke="#AE7442"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M38 38 L37 28 L45 34 Z" fill="#F0B5BC" />
      <path
        d="M72 42 L74 22 L59 34 Z"
        fill="#F2C89E"
        stroke="#AE7442"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M70 38 L71 28 L63 34 Z" fill="#F0B5BC" />

      {/* Head */}
      <circle cx="54" cy="49" r="20" fill="#F7D7B5" stroke="#AE7442" strokeWidth="1.9" />
      {/* Tabby forehead stripes */}
      <path d="M50 32 L50 38 M54 31 L54 38 M58 32 L58 38" stroke="#CC8F58" strokeWidth="2" strokeLinecap="round" />

      {/* Blinking eyes */}
      <g className="animate-pet-blink" style={{ transformOrigin: '54px 48px', animationDelay: '1.4s' }}>
        <circle cx="46.5" cy="48" r="2.8" fill="#4E6648" />
        <circle cx="47.3" cy="47" r="1" fill="#FFFFFF" />
        <circle cx="61.5" cy="48" r="2.8" fill="#4E6648" />
        <circle cx="62.3" cy="47" r="1" fill="#FFFFFF" />
      </g>

      {/* Nose & whiskers */}
      <path d="M51.5 53 L56.5 53 L54 56 Z" fill="#D98B98" />
      <path
        d="M50 57 Q54 60 54 56 Q54 60 58 57"
        fill="none"
        stroke="#5A3E2A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M32 51 L41 52 M31 56 L41 55 M67 52 L76 51 M67 55 L77 56"
        stroke="#9A704E"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function AnimatedChick({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`${compact ? 'h-12 w-12' : 'h-16 w-16 sm:h-20 sm:w-20'} overflow-visible animate-chick-hop drop-shadow-sm`}
      aria-hidden="true"
    >
      {/* Feet */}
      <path d="M33 65 L33 72 M29 72 L37 72 M47 65 L47 72 M43 72 L51 72" stroke="#D1883C" strokeWidth="2.8" strokeLinecap="round" />
      {/* Little head tuft */}
      <path d="M38 21 Q36 12 42 15 Q44 10 47 18" fill="none" stroke="#C89E32" strokeWidth="2.2" strokeLinecap="round" />
      {/* Body */}
      <ellipse cx="40" cy="46" rx="22" ry="20" fill="#FCE588" stroke="#C89E32" strokeWidth="2" />
      {/* Wing */}
      <ellipse cx="53" cy="48" rx="9" ry="6" fill="#F6D55C" stroke="#C89E32" strokeWidth="1.6" />
      {/* Blush */}
      <ellipse cx="29" cy="46" rx="3.8" ry="2.2" fill="#EFA39A" opacity="0.6" />
      <ellipse cx="46" cy="46" rx="3.8" ry="2.2" fill="#EFA39A" opacity="0.6" />
      {/* Eyes */}
      <circle cx="32" cy="40" r="2.6" fill="#2F261A" />
      <circle cx="32.8" cy="39" r="0.9" fill="#FFFFFF" />
      <circle cx="43" cy="40" r="2.6" fill="#2F261A" />
      <circle cx="43.8" cy="39" r="0.9" fill="#FFFFFF" />
      {/* Beak */}
      <path d="M34 45 L41 45 L37.5 51 Z" fill="#EB923E" stroke="#BC6A20" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function PetFriendsBirthdayTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('opening');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1450 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('idle');
      timersRef.current.push(
        window.setTimeout(() => setStage('opening'), Math.round(420 * speedScale)),
        window.setTimeout(() => setStage('card'), Math.round(1870 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('idle');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.petFriendsBirthday;
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FAF6EE';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#A5875A';
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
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

  return (
    <div
      className="paper-texture relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#FAF6EE' : '#2E261E',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'idle'
            ? tplCopy.stageClosed
            : stage === 'opening'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'idle'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Stage 3: Revealed Storybook Birthday Card */}
      <div className="preview-scroll relative z-10 flex-1 overflow-y-auto">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-center text-center transition-all ${
            isCompact ? 'px-8 pt-20 pb-20' : 'px-12 pt-16 pb-16'
          }`}
          style={{
            opacity: stage === 'card' ? 1 : stage === 'opening' ? 0.45 : 0,
            transform: stage === 'card' ? 'translateY(0) scale(1)' : 'translateY(26px) scale(0.96)',
            transitionDuration: `${Math.round(1050 * speedScale)}ms`,
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Floating bunting line */}
          <svg
            viewBox="0 0 360 34"
            className="mb-2 h-8 w-full max-w-xs opacity-90"
            aria-hidden="true"
          >
            <path d="M8 6 Q180 30 352 6" fill="none" stroke={readableAccent} strokeWidth="1.4" opacity="0.55" />
            {[
              { x: 46, c: '#F1D48A' },
              { x: 96, c: '#C2D0BF' },
              { x: 146, c: '#ECC2C6' },
              { x: 196, c: '#F1D48A' },
              { x: 246, c: '#C2D0BF' },
              { x: 296, c: '#ECC2C6' },
            ].map((flag, i) => (
              <polygon
                key={i}
                points={`${flag.x - 14},${11 + (i === 2 || i === 3 ? 6 : i === 1 || i === 4 ? 3 : 0)} ${flag.x + 14},${11 + (i === 2 || i === 3 ? 6 : i === 1 || i === 4 ? 3 : 0)} ${flag.x},${28 + (i === 2 || i === 3 ? 5 : 2)}`}
                fill={flag.c}
                opacity="0.92"
              />
            ))}
          </svg>

          <p
            className="text-[11px] font-semibold tracking-[0.18em] uppercase"
            style={{ color: readableAccent }}
          >
            <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
          </p>

          <h2
            className={`mt-1.5 font-normal leading-tight ${
              data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
            }`}
            style={{ fontFamily: fontCss }}
          >
            <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>

          {/* Main watercolor illustration framed cleanly */}
          <div className="relative mx-auto mt-3 w-full max-w-[240px] sm:max-w-[280px]">
            <div
              className="overflow-hidden rounded-2xl border p-1.5 shadow-md"
              style={{
                backgroundColor: dark ? '#FAF6EE' : 'rgba(255, 253, 249, 0.86)',
                borderColor: dark ? 'rgba(255,255,255,0.22)' : 'rgba(165,135,90,0.28)',
              }}
            >
              <img
                src={ASSETS.puppyBirthday}
                alt={tplCopy.illustrationAlt}
                referrerPolicy="no-referrer"
                className="h-auto w-full rounded-xl object-cover"
                style={{ maxHeight: isCompact ? '205px' : '245px', objectPosition: 'center 70%' }}
              />
            </div>

            {/* Tiny playful animated companions perched on the frame corners */}
            <div className="pointer-events-none absolute -bottom-3 -left-2">
              <AnimatedPuppy excited compact />
            </div>
            <div className="pointer-events-none absolute -right-2 -bottom-2">
              <AnimatedChick compact />
            </div>
          </div>

          <p className="mx-auto mt-6 max-w-[260px] text-sm leading-relaxed opacity-85 sm:max-w-xs">
            <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </p>

          <div
            className="mx-auto mt-5 grid w-full max-w-[260px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums sm:max-w-xs"
            style={{ borderColor: dark ? 'rgba(255,255,255,0.18)' : 'rgba(46,38,30,0.14)' }}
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

          <p className="mt-3.5 text-xs font-medium tracking-wide opacity-85">
            <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </p>
        </div>
      </div>

      {/* Stage 1 & 2: Animated Pet Friends Opening Doors */}
      {stage !== 'card' && (
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center overflow-hidden ${
            stage === 'opening' ? 'pointer-events-none' : ''
          }`}
        >
          {/* Left soft storybook panel */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 border-r border-[#DFD6C3] transition-transform"
            style={{
              backgroundColor: dark ? '#26211C' : '#FBF6EC',
              transform: stage === 'opening' ? 'translateX(-104%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1350 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div className="absolute left-6 top-20 h-14 w-10 rounded-full bg-[#F1D996]/55 animate-balloon-sway" />
            <div className="absolute bottom-24 left-8 h-12 w-9 rounded-full bg-[#C7D4C3]/55 animate-balloon-sway" style={{ animationDelay: '0.8s' }} />
          </div>

          {/* Right soft storybook panel */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 border-l border-[#DFD6C3] transition-transform"
            style={{
              backgroundColor: dark ? '#26211C' : '#FBF6EC',
              transform: stage === 'opening' ? 'translateX(104%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1350 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div className="absolute right-7 top-24 h-14 w-10 rounded-full bg-[#EBC6CA]/55 animate-balloon-sway" style={{ animationDelay: '0.4s' }} />
            <div className="absolute bottom-28 right-8 h-12 w-9 rounded-full bg-[#F2DCA0]/55 animate-balloon-sway" style={{ animationDelay: '1.1s' }} />
          </div>

          {/* Center interactive animal troupe */}
          <div
            className="relative z-10 flex max-w-sm flex-col items-center px-6 text-center transition-all"
            style={{
              opacity: stage === 'opening' ? 0 : 1,
              transform: stage === 'opening' ? 'scale(1.08) translateY(-18px)' : 'scale(1) translateY(0)',
              transitionDuration: `${Math.round(780 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div className="flex items-end justify-center gap-0">
              <div className="-mr-3">
                <AnimatedPuppy excited={stage === 'opening'} compact={isCompact} />
              </div>
              <div className="z-10 -mx-1 pb-0.5">
                <AnimatedChick compact={isCompact} />
              </div>
              <div className="-ml-2">
                <AnimatedKitten compact={isCompact} />
              </div>
            </div>

            <div
              className="mt-2 h-px w-44 opacity-50"
              style={{ backgroundColor: readableAccent }}
            />

            <p
              className="mt-4 text-[10px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: readableAccent }}
            >
              <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
            </p>
            <h2
              className={`mt-1.5 font-normal leading-tight ${
                data.fontFamily === 'great-vibes' ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'
              }`}
              style={{ fontFamily: fontCss, color: dark ? '#FAF6EE' : '#2E261E' }}
            >
              <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
            </h2>
            <p className="mt-2 max-w-[240px] text-xs opacity-75">
              <InvitationText text={tplCopy.introCopy} invitationLocale={locale} dirMode="locale" />
            </p>

            <button
              type="button"
              onClick={handleOpen}
              className="mt-6 rounded-full px-7 py-2.5 text-xs font-semibold tracking-[0.14em] shadow-md transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: accent, color: buttonText }}
            >
              <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
