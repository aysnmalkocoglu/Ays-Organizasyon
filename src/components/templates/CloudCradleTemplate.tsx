import { useEffect, useRef, useState } from 'react';
import {
  ASSETS,
  getContrastText,
  getFontCss,
  getInvitationHeading,
  getReadableAccent,
  isDarkColor,
  parseDisplayDate,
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

type Stage = 'clouded' | 'parting' | 'card';

export function CloudCradleTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('clouded');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('parting');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1150 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('clouded');
      timersRef.current.push(
        window.setTimeout(() => setStage('parting'), Math.round(300 * speedScale)),
        window.setTimeout(() => setStage('card'), Math.round(1450 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('clouded');
  };

  const isCompact = deviceMode === 'mobile';
  const bg = data.backgroundColor || '#EEF5FA';
  const dark = isDarkColor(bg);
  const accent = data.themeColor || '#4E82AE';
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = getFontCss(data.fontFamily);
  const heading = getInvitationHeading(data.eventType);
  const { day, rest: monthYear } = parseDisplayDate(data.date);
  const parting = stage === 'parting';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#263038',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'clouded'
            ? 'Bulut Masalı'
            : stage === 'parting'
              ? 'Bulutlar Aralanıyor'
              : 'Kutlama Kartı'
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'clouded'}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      {/* Revealed Nursery Card */}
      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-between text-center transition-all ${
            isCompact ? 'px-9 pt-20 pb-8' : 'px-12 pt-16 pb-8'
          }`}
          style={{
            opacity: stage === 'card' ? 1 : 0.35,
            transform: stage === 'card' ? 'scale(1)' : 'scale(0.95)',
            transitionDuration: `${Math.round(800 * speedScale)}ms`,
          }}
        >
          <div className="relative z-10 mx-auto flex w-full max-w-[265px] flex-col items-center sm:max-w-[320px]">
            <p
              className="text-[11px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: readableAccent }}
            >
              {heading}
            </p>
            <h2
              className={`mt-2 font-normal leading-tight ${
                data.fontFamily === 'great-vibes' ? 'text-5xl' : 'text-4xl sm:text-5xl'
              }`}
              style={{ fontFamily: fontCss }}
            >
              {data.names}
            </h2>
            <p className="mx-auto mt-3 max-w-xs text-xs leading-relaxed opacity-80 sm:text-sm">
              {data.subtitle}
            </p>

            <div
              className="mt-5 grid w-full max-w-xs grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-y py-3.5 text-xs tabular-nums"
              style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(38,48,56,0.12)' }}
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

          <div className="relative z-10 mt-4 w-full max-w-[330px]">
            <img
              src={ASSETS.cloudBaby}
              alt="Bulutlar ve hilal suluboya illüstrasyonu"
              referrerPolicy="no-referrer"
              className={`h-auto w-full rounded-xl object-contain ${
                dark ? 'bg-[#FAF8F4]/95 p-2 shadow-md' : 'shadow-sm'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Parting Cloud Curtains */}
      {stage !== 'card' && (
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center overflow-hidden ${
            parting ? 'pointer-events-none' : 'cursor-pointer'
          }`}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpen();
          }}
          aria-label="Bulutları arala ve davetiyeyi aç"
        >
          {/* Left cloud bank */}
          <div
            className="absolute inset-y-0 left-0 w-[60%] transition-transform"
            style={{
              transform: parting ? 'translateX(-110%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1150 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              background: 'linear-gradient(90deg, #E3EFF8 0%, #F4F9FD 75%, #FFFFFF 100%)',
              boxShadow: '18px 0 42px rgba(96, 128, 158, 0.16)',
            }}
          />

          {/* Right cloud bank */}
          <div
            className="absolute inset-y-0 right-0 w-[60%] transition-transform"
            style={{
              transform: parting ? 'translateX(110%)' : 'translateX(0)',
              transitionDuration: `${Math.round(1150 * speedScale)}ms`,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              background: 'linear-gradient(270deg, #E3EFF8 0%, #F4F9FD 75%, #FFFFFF 100%)',
              boxShadow: '-18px 0 42px rgba(96, 128, 158, 0.16)',
            }}
          />

          {/* Central star button */}
          <div
            className={`relative z-10 flex max-w-[260px] flex-col items-center px-6 text-center text-[#283542] transition-opacity duration-300 ${
              parting ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <svg viewBox="0 0 80 80" className="h-20 w-20 animate-gentle-float drop-shadow-sm">
              <path
                d="M40 8 L47 29 L69 32 L52 46 L57 68 L40 56 L23 68 L28 46 L11 32 L33 29 Z"
                fill="#E8C985"
                stroke="#CFA759"
                strokeWidth="1.5"
              />
            </svg>
            <p className="mt-4 text-[10px] font-semibold tracking-[0.2em] text-[#5B7287] uppercase">
              {data.eventType}
            </p>
            <h2 className="mt-2 text-3xl font-normal" style={{ fontFamily: fontCss }}>
              {data.names}
            </h2>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpen();
              }}
              className="mt-5 rounded-full px-6 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-sm transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: accent, color: buttonText }}
            >
              BULUTLARI ARALA
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
