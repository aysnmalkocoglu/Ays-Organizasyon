import { useEffect, useRef, useState } from 'react';
import {
  ASSETS,
  getContrastText,
  getFontCss,
  getInvitationHeading,
  getReadableAccent,
  isDarkColor,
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

type Stage = 'stacked' | 'developing' | 'card';

export function PolaroidFrameTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: TemplateProps) {
  const [stage, setStage] = useState<Stage>('stacked');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleOpen = () => {
    clearTimers();
    setStage('developing');
    timersRef.current.push(
      window.setTimeout(() => setStage('card'), Math.round(1380 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      clearTimers();
      setStage('stacked');
      timersRef.current.push(
        window.setTimeout(() => setStage('developing'), Math.round(280 * speedScale)),
        window.setTimeout(() => setStage('card'), Math.round(1660 * speedScale))
      );
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('stacked');
  };

  const isCompact = deviceMode === 'mobile';
  const isBirthday = data.eventType === 'Doğum Günü';
  const bg = data.backgroundColor || '#FAF6EE';
  const accent = data.themeColor || (isBirthday ? '#A5875A' : '#4B5D3E');
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const buttonText = getContrastText(accent);
  const fontCss = getFontCss(data.fontFamily);
  const heading = getInvitationHeading(data.eventType);
  const heroImage = isBirthday ? ASSETS.gardenParty : ASSETS.polaroidCouple;

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#24211D',
        ['--anim-scale' as string]: String(speedScale),
      }}
    >
      <TemplateTopBar
        label={
          stage === 'stacked'
            ? 'Anı Polaroid'
            : stage === 'developing'
              ? 'Fotoğraf Netleşiyor'
              : 'Davet Kartı'
        }
        soundOn={soundOn}
        onToggleSound={onToggleSound}
        onReplay={handleReplay}
        isCompact={isCompact}
        isDark={dark}
        showReplay={stage !== 'stacked'}
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      <div className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`mx-auto flex min-h-full max-w-lg flex-col items-center justify-center text-center ${
            isCompact ? 'px-8 pt-20 pb-10' : 'px-12 pt-16 pb-10'
          }`}
        >
          {/* Layered Polaroid Stack */}
          <div className="relative w-full max-w-[276px] sm:max-w-[300px]">
            {/* Background tilted shadow card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[4px] border border-black/10 bg-[#FFFDF9] shadow-md transition-transform"
              style={{
                transform:
                  stage === 'stacked'
                    ? 'rotate(-6deg) translate(-10px, 6px)'
                    : 'rotate(-4deg) translate(-8px, 4px)',
                transitionDuration: `${Math.round(700 * speedScale)}ms`,
              }}
            />

            {/* Main Polaroid frame */}
            <div
              className="relative rounded-[4px] border border-black/10 bg-[#FFFDF9] p-3 pb-7 text-[#24211D] shadow-[0_24px_48px_-20px_rgba(32,28,22,0.34)] transition-transform"
              style={{
                transform: stage === 'card' ? 'rotate(0deg)' : 'rotate(1.5deg)',
                transitionDuration: `${Math.round(800 * speedScale)}ms`,
              }}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#1F1D1B]">
                <img
                  src={heroImage}
                  alt={isBirthday ? 'Işıklı bahçe doğum günü sofrası' : 'Boğaz terasında çift'}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover ${
                    stage === 'stacked'
                      ? 'opacity-20 blur-md grayscale'
                      : stage === 'developing'
                        ? 'animate-polaroid-develop'
                        : 'opacity-100'
                  }`}
                  style={{ objectPosition: isBirthday ? 'center' : 'center 30%' }}
                />

                {stage === 'stacked' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#2A2621]/72 px-4 text-white">
                    <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/80">
                      {data.eventType}
                    </p>
                    <p className="mt-1.5 text-2xl font-normal" style={{ fontFamily: fontCss }}>
                      {data.names}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-col items-center px-1">
                <p
                  className="text-2xl leading-tight font-normal"
                  style={{ fontFamily: fontCss }}
                >
                  {data.names}
                </p>
                <p className="mt-1 text-[11px] font-medium tracking-[0.12em] text-[#6B645B] tabular-nums uppercase">
                  {data.date} · {data.time}
                </p>
              </div>

              {/* Sliding cover flap when stacked */}
              {stage === 'stacked' && (
                <button
                  type="button"
                  onClick={handleOpen}
                  className="mt-4 w-full rounded-full px-5 py-2.5 text-xs font-semibold tracking-[0.16em] shadow-sm transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: accent, color: buttonText }}
                >
                  ANILARI AÇ
                </button>
              )}
            </div>
          </div>

          {/* Revealed Invitation Details */}
          <div
            className={`mx-auto mt-6 max-w-[265px] transition-all sm:max-w-[300px] ${
              stage === 'card'
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-4 opacity-0'
            }`}
            style={{ transitionDuration: `${Math.round(650 * speedScale)}ms` }}
          >
            <p
              className="text-[11px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: readableAccent }}
            >
              {heading}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed opacity-85">
              {data.subtitle}
            </p>
            <p
              className="mt-4 border-t pt-3 text-xs font-medium opacity-85"
              style={{ borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(29,28,26,0.12)' }}
            >
              {data.venue}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
