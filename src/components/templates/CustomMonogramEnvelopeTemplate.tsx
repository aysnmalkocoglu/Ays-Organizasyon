import { useEffect, useRef, useState } from 'react';
import {
  formatInvitationMessage,
  getInvitationCopy,
  getInvitationDir,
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
  getReadableAccent,
  isDarkColor,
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

type Stage = 'closed' | 'opening' | 'card';

export function CustomMonogramEnvelopeTemplate({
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

  const handleOpen = (includeLead = false) => {
    clearTimers();
    const lead = includeLead ? Math.round(280 * speedScale) : 0;
    const flapHold = Math.round(1450 * speedScale);
    if (lead > 0) setStage('closed');
    timersRef.current.push(
      window.setTimeout(() => setStage('opening'), lead),
      window.setTimeout(() => setStage('card'), lead + flapHold)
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
    setStage('closed');
  };

  const locale = resolveInvitationLocale(data.invitationLocale);
  const copy = getInvitationCopy(locale);
  const tplCopy = copy.templates.customMonogramEnvelope;
  const textDir = getInvitationDir(locale);
  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#F6F2EA';
  const darkBg = isDarkColor(bg);
  const accent = data.themeColor || '#A5875A';
  const readableAccent = getReadableAccent(accent, bg);
  const monogram = extractMonogram(data.names, {
    locale,
    fallback: copy.common.monogramFallback,
  });
  const fontCss = resolveInvitationFontFamily(data.fontFamily, {
    locale,
    text: `${data.names} ${data.subtitle} ${data.venue} ${monogram}`,
  });
  const heading =
    copy.headings[data.eventType as InvitationEventTypeKey] ?? copy.headings.default;
  const localizedEventType = data.eventType
    ? getLocalizedInvitationEventType(data.eventType, locale)
    : copy.common.invitationTitleFallback;
  const envelopeEyebrow = formatInvitationMessage(tplCopy.envelopeEyebrow, {
    eventType: localizedEventType,
  });
  const openAria = formatInvitationMessage(tplCopy.openAria, { monogram });
  const [sealInitialsPrefix, sealInitialsSuffix = ''] =
    tplCopy.sealInitialsTitle.split('{{monogram}}');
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
  const finalPhoto = data.customPhoto || ASSETS.customMonogramEnvelope;
  const flapOpen = stage === 'opening' || stage === 'card';
  const ink = darkBg ? '#FAF5EB' : '#241F1A';
  const subtleInk = darkBg ? 'rgba(250,245,235,0.72)' : '#6C6458';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture"
      style={{
        backgroundColor: bg,
        color: ink,
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'closed'
            ? tplCopy.stageClosed
            : stage === 'opening'
              ? tplCopy.stageOpening
              : tplCopy.stageRevealed
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={darkBg}
        showReplay={stage !== 'closed'}
        invitationLocale={locale}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Subtle ambient warmth behind envelope */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: darkBg
            ? `radial-gradient(circle at 50% 42%, ${accent}28 0%, transparent 64%)`
            : `radial-gradient(circle at 50% 42%, ${accent}1F 0%, transparent 62%)`,
        }}
      />

      {/* Stages 1 & 2: Premium 3D Monogrammed Wax-Seal Envelope */}
      {stage !== 'card' && (
        <div
          className={`relative z-20 flex flex-1 flex-col items-center justify-center px-6 text-center ${
            isCompact
              ? 'pt-14 pb-8'
              : 'pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(3rem+env(safe-area-inset-bottom))]'
          }`}
        >
          <p
            className="mb-6 text-[10px] font-semibold tracking-[0.26em] uppercase"
            style={{ color: readableAccent }}
          >
            <InvitationText text={envelopeEyebrow} invitationLocale={locale} dirMode="locale" />
          </p>

          {/* 3D Interactive Envelope */}
          <button
            type="button"
            onClick={() => handleOpen(false)}
            aria-label={openAria}
            className="perspective-1200 group relative w-full max-w-[300px] aspect-[4/3] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171513]"
          >
            {/* Envelope Base Body & Soft Elevation Shadow */}
            <div
              className="relative h-full w-full rounded-md shadow-[0_28px_55px_-20px_rgba(23,21,19,0.34)] transition-transform duration-500 group-hover:scale-[1.018]"
              style={{
                background: 'linear-gradient(155deg, #211D19 0%, #161310 100%)',
              }}
            >
              {/* Inner gold liner visible as flap lifts */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-md"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(212,175,105,0.22) 0%, rgba(16,13,10,0.4) 55%)',
                }}
              />

              {/* Rising cream invitation card peeking out during opening */}
              <div
                className="absolute inset-x-4 bottom-3 top-5 flex flex-col items-center justify-center rounded-sm border border-[#E4D6B8] bg-[#FCF9F3] p-4 shadow-md transition-transform"
                style={{
                  transform: flapOpen ? 'translateY(-44%)' : 'translateY(0%)',
                  transitionDuration: `${Math.round(1250 * speedScale)}ms`,
                  transitionDelay: `${Math.round(280 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <span className="text-[9px] font-semibold tracking-[0.22em] text-[#8E7342] uppercase">
                  <InvitationText text={localizedEventType} invitationLocale={locale} dirMode="locale" />
                </span>
                <span
                  className="mt-1 text-2xl font-normal text-[#1E1A16]"
                  style={{ fontFamily: fontCss }}
                >
                  <InvitationText text={monogram} invitationLocale={locale} dirMode="auto" />
                </span>
              </div>

              {/* Left Fold Triangle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-md"
                style={{
                  background: 'linear-gradient(115deg, #25201B 0%, #1A1613 100%)',
                  clipPath: 'polygon(0 0, 52% 52%, 0 100%)',
                }}
              />

              {/* Right Fold Triangle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-md"
                style={{
                  background: 'linear-gradient(245deg, #231E19 0%, #181411 100%)',
                  clipPath: 'polygon(100% 0, 48% 52%, 100% 100%)',
                }}
              />

              {/* Bottom Pocket Triangle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-md"
                style={{
                  background: 'linear-gradient(180deg, #1E1A16 0%, #14110E 100%)',
                  clipPath: 'polygon(0 100%, 50% 48%, 100% 100%)',
                  filter: 'drop-shadow(0 -2px 6px rgba(0,0,0,0.28))',
                }}
              />

              {/* Fine Champagne Gold Foil Perimeter Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[7px] rounded-[3px] border"
                style={{ borderColor: 'rgba(229, 199, 134, 0.34)' }}
              />

              {/* Top Triangular Flap (3D hinged rotateX) */}
              <div
                className="preserve-3d absolute inset-x-0 top-0 h-[56%] origin-top transition-transform"
                style={{
                  transform: flapOpen ? 'rotateX(176deg)' : 'rotateX(0deg)',
                  transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  transitionProperty: 'transform, z-index',
                  zIndex: flapOpen ? 6 : 30,
                }}
              >
                <div
                  className="backface-hidden h-full w-full rounded-t-md"
                  style={{
                    background: 'linear-gradient(180deg, #2B251F 0%, #1C1814 100%)',
                    clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                    filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))',
                  }}
                />
                {/* Gold foil V trim along the flap edge */}
                <svg
                  viewBox="0 0 100 56"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="backface-hidden pointer-events-none absolute inset-0 h-full w-full"
                >
                  <polyline
                    points="2,1 50,53 98,1"
                    fill="none"
                    stroke="rgba(232,202,138,0.52)"
                    strokeWidth="0.65"
                  />
                </svg>
              </div>

              {/* Automatic Initials Embossed Gold Wax Seal */}
              <div
                className={`absolute left-1/2 top-[54%] z-40 flex h-[70px] w-[70px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_10px_24px_-6px_rgba(0,0,0,0.65),inset_0_2px_4px_rgba(255,245,215,0.45)] transition-all ${
                  stage === 'opening' ? 'animate-seal-dissolve' : 'group-hover:scale-105'
                }`}
                style={{
                  background: `radial-gradient(circle at 32% 28%, #EED69C 0%, ${accent} 58%, #6D5229 100%)`,
                }}
              >
                <div className="flex h-[56px] w-[56px] items-center justify-center rounded-full border border-[#FFF3D1]/45">
                  <span
                    className={`${
                      monogram.length >= 3 ? 'text-[17px]' : 'text-[21px]'
                    } font-semibold tracking-[0.06em] text-[#FFFBF0] drop-shadow-xs`}
                    style={{ fontFamily: fontCss }}
                  >
                    <InvitationText text={monogram} invitationLocale={locale} dirMode="auto" />
                  </span>
                </div>
              </div>
            </div>
          </button>

          {/* Names & Tap Prompt below envelope */}
          <h2
            className={`mt-8 font-normal leading-tight ${
              isScriptFont(data.fontFamily) ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'
            }`}
            style={{ fontFamily: fontCss, color: ink }}
          >
            <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
          </h2>

          <p className="mt-2 text-xs" style={{ color: subtleInk }} dir={textDir}>
            <InvitationText text={sealInitialsPrefix} invitationLocale={locale} dirMode="locale" />
            <strong style={{ color: readableAccent }}>
              <InvitationText text={monogram} invitationLocale={locale} dirMode="auto" />
            </strong>
            {sealInitialsSuffix && (
              <InvitationText text={sealInitialsSuffix} invitationLocale={locale} dirMode="locale" />
            )}
          </p>

          <button
            type="button"
            onClick={() => handleOpen(false)}
            className="mt-6 rounded-full border px-7 py-2.5 text-xs font-medium tracking-[0.14em] transition-all hover:opacity-90 active:scale-[0.98]"
            style={{
              backgroundColor: darkBg ? '#EED69C' : '#171513',
              borderColor: darkBg ? '#EED69C' : '#171513',
              color: darkBg ? '#171513' : '#FAF7F2',
            }}
          >
            <InvitationText text={tplCopy.openCta} invitationLocale={locale} dirMode="locale" />
          </button>
        </div>
      )}

      {/* Stage 3: Opened Stationery Card with Uploaded Photo & Monogram Crest */}
      {stage === 'card' && (
        <div className="preview-scroll relative z-20 flex-1 overflow-y-auto">
          <div
            className={`mx-auto flex min-h-full max-w-[360px] flex-col items-center justify-center text-center animate-card-reveal sm:max-w-[400px] ${
              isCompact
                ? 'px-6 pt-12 pb-14'
                : 'px-6 pt-[calc(3.2rem+env(safe-area-inset-top))] pb-[calc(3.5rem+env(safe-area-inset-bottom))]'
            }`}
          >
            <div
              className="relative w-full overflow-hidden rounded-2xl border px-5 py-5 shadow-[0_24px_60px_-28px_rgba(23,21,19,0.28)] sm:px-8 sm:py-6"
              style={{
                backgroundColor: darkBg ? '#1E1A16' : '#FFFDF9',
                borderColor: darkBg ? 'rgba(238,213,157,0.32)' : '#E5DEC9',
              }}
            >
              {/* Inner fine double border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-xl border"
                style={{
                  borderColor: darkBg ? 'rgba(238,213,157,0.18)' : `${accent}36`,
                }}
              />

              {/* Monogram Crest */}
              <div
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border text-xs font-medium tracking-[0.06em] sm:h-11 sm:w-11 sm:text-sm"
                style={{
                  borderColor: `${accent}88`,
                  color: readableAccent,
                  fontFamily: fontCss,
                }}
              >
                <InvitationText text={monogram} invitationLocale={locale} dirMode="auto" />
              </div>

              <p
                className="mt-2 text-[9.5px] font-semibold tracking-[0.22em] uppercase sm:text-[10px]"
                style={{ color: readableAccent }}
              >
                <InvitationText text={heading} invitationLocale={locale} dirMode="locale" />
              </p>

              <h2
                className={`mt-1 font-normal leading-tight ${
                  isScriptFont(data.fontFamily)
                    ? 'text-[38px] sm:text-5xl'
                    : 'text-[28px] sm:text-4xl'
                }`}
                style={{ fontFamily: fontCss, color: ink }}
              >
                <InvitationText text={data.names} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </h2>

              {/* Uploaded Photo Portrait Frame (fits cleanly in single screen) */}
              <div
                className="mx-auto mt-3 w-full max-w-[min(200px,50vw)] overflow-hidden rounded-xl border p-1 shadow-sm sm:mt-4 sm:max-w-[238px] sm:p-1.5"
                style={{
                  borderColor: darkBg ? 'rgba(238,213,157,0.3)' : '#E6DFD2',
                  backgroundColor: darkBg ? '#14110E' : '#FFFFFF',
                }}
              >
                <div className="relative aspect-[4/4.5] max-h-[30dvh] w-full overflow-hidden rounded-lg bg-[#ECE7DF] sm:aspect-[3/3.6] sm:max-h-[36dvh]">
                  <img
                    src={finalPhoto}
                    alt={data.names.trim() || copy.common.invitationTitleFallback}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-[center_24%]"
                  />
                </div>
              </div>

              <p
                className="mx-auto mt-3 max-w-[256px] text-[12px] leading-snug sm:mt-4 sm:max-w-[280px] sm:text-[13px] sm:leading-relaxed"
                style={{ color: subtleInk }}
              >
                <InvitationText text={data.subtitle} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>

              {/* Hairline Date Band */}
              <div
                className="mx-auto mt-3 grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-2.5 text-[11px] tabular-nums sm:mt-4 sm:py-3 sm:text-xs"
                style={{
                  borderColor: darkBg ? 'rgba(238,213,157,0.28)' : `${accent}40`,
                }}
              >
                <span className="min-w-0 break-words text-left font-medium leading-tight uppercase" style={{ color: subtleInk }}>
                  <InvitationText
                    text={displayDate.monthYear || displayDate.text}
                    invitationLocale={locale}
                    dirMode={dateDirMode}
                    isolateLtrTokens
                  />
                </span>
                <span
                  className="px-1 text-[26px] leading-none font-medium sm:text-3xl"
                  style={{ fontFamily: fontCss, color: readableAccent }}
                >
                  <InvitationLtrToken>{displayDate.day || '•'}</InvitationLtrToken>
                </span>
                <span className="min-w-0 break-words text-right font-semibold leading-tight" style={{ color: ink }}>
                  <InvitationText
                    text={displayTime.text}
                    invitationLocale={locale}
                    dirMode={timeDirMode}
                    isolateLtrTokens
                  />
                </span>
              </div>

              <p
                className="mt-2.5 break-words text-[11.5px] font-medium tracking-[0.04em] sm:mt-3 sm:text-xs"
                style={{ color: ink }}
              >
                <InvitationText text={data.venue} invitationLocale={locale} dirMode="auto" isolateLtrTokens />
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
