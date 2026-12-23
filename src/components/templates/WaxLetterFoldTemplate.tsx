import { useEffect, useRef, useState } from 'react';
import {
  ASSETS,
  extractMonogram,
  getContrastText,
  getFontCss,
  getInvitationHeading,
  getReadableAccent,
  isDarkColor,
  parseDisplayDate,
  splitNamesPair,
  type DeviceMode,
  type InvitationData,
} from '../../types/invitation';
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

  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#FAF6EE';
  const accent = data.themeColor || '#A5875A';
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = getFontCss(data.fontFamily);
  const heading = getInvitationHeading(data.eventType);
  const monogram = extractMonogram(data.names);
  const [firstName, secondName] = splitNamesPair(data.names);
  const { day, rest: monthYear } = parseDisplayDate(data.date);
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
            ? 'Kurdeleli Mektup'
            : stage === 'unfolding'
              ? 'Kurdele Çözülüyor'
              : 'Mektup Kartı'
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'folded'}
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
              {monogram}
            </span>

            <p
              className="mt-4 text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: readableAccent }}
            >
              {heading}
            </p>

            <h2
              className={`mt-2 font-normal leading-[1.08] ${
                data.fontFamily === 'great-vibes' ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
              }`}
              style={{ fontFamily: fontCss }}
            >
              {firstName}
              {secondName && (
                <>
                  <span
                    className="mx-2 text-2xl italic"
                    style={{ color: readableAccent }}
                  >
                    &amp;
                  </span>
                  <span className="block sm:inline">{secondName}</span>
                </>
              )}
            </h2>

            <p className="mx-auto mt-3 max-w-xs text-xs leading-relaxed opacity-80 sm:text-sm">
              {data.subtitle}
            </p>

            <div
              className="mt-5 grid w-full max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums"
              style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(29,28,26,0.12)' }}
            >
              <span className="text-left text-[11px] font-medium uppercase opacity-75">
                {monthYear || data.date}
              </span>
              <span
                className="text-3xl leading-none font-medium"
                style={{ fontFamily: fontCss, color: readableAccent }}
              >
                {day || '•'}
              </span>
              <span className="text-right font-semibold">{data.time}</span>
            </div>

            <p className="mt-2.5 text-xs font-medium opacity-85">{data.venue}</p>
          </div>

          <div className="relative z-10 mt-4 w-full max-w-[270px] overflow-hidden rounded-lg">
            <img
              src={ASSETS.olivePassport}
              alt="Zeytin dalı ve kurdele illüstrasyonu"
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
          aria-label="İpek kurdeleli mektubu aç"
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
                  {data.eventType}
                </p>
                <p className="mt-1 text-2xl" style={{ fontFamily: fontCss }}>
                  {data.names}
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
              {monogram}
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
                  KURDELEYİ ÇÖZ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
