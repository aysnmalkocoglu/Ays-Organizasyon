import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  ASSETS,
  extractMonogram,
  getFontCss,
  getInvitationHeading,
  getReadableAccent,
  isDarkColor,
  splitNamesPair,
  type DeviceMode,
  type InvitationData,
} from '../../types/invitation';
import { TemplateOverlayEffects } from './TemplateOverlayEffects';
import { TemplateTopBar } from './TemplateTopBar';

interface CreamButterflyTemplateProps {
  data: InvitationData;
  deviceMode: DeviceMode;
  speedScale: number;
  playTrigger: number;
  soundOn: boolean;
  onToggleSound: () => void;
}

type Stage = 'sealed' | 'glowing' | 'unfolding' | 'revealed';

export function CreamButterflyTemplate({
  data,
  deviceMode,
  speedScale,
  playTrigger,
  soundOn,
  onToggleSound,
}: CreamButterflyTemplateProps) {
  const [stage, setStage] = useState<Stage>('sealed');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const triggerOpen = () => {
    clearTimers();
    setStage('glowing');
    timersRef.current.push(
      window.setTimeout(() => setStage('unfolding'), Math.round(580 * speedScale)),
      window.setTimeout(() => setStage('revealed'), Math.round(1780 * speedScale))
    );
  };

  useEffect(() => {
    if (playTrigger > 0) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      triggerOpen();
    }
    return () => clearTimers();
  }, [playTrigger]);

  const handleReplay = () => {
    clearTimers();
    setStage('sealed');
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollDown = () => {
    detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const monogram = extractMonogram(data.names);
  const [firstName, secondName] = splitNamesPair(data.names);
  const heading = getInvitationHeading(data.eventType);
  const isCompact = deviceMode === 'mobile';
  const accent = data.themeColor || '#A5875A';
  const bg = data.backgroundColor || '#FAF6EE';
  const dark = isDarkColor(bg);
  const readableAccent = getReadableAccent(accent, bg);
  const sealAccent = getReadableAccent(accent, '#EFE4D2');
  const fontCss = getFontCss(data.fontFamily);
  const isFlapsOpen = stage === 'unfolding' || stage === 'revealed';

  const stageLabel =
    stage === 'sealed'
      ? 'Mühürlü Zarf'
      : stage === 'revealed'
        ? 'Bilgi Kartı'
        : 'Kelebek Geçişi';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden paper-texture transition-colors duration-500"
      style={{
        backgroundColor: bg,
        color: dark ? '#F5F2EC' : '#2C241B',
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
      />

      <TemplateOverlayEffects addon={data.animationAddon} accent={readableAccent} />

      <div
        ref={scrollContainerRef}
        className="preview-scroll relative flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div className="relative min-h-full w-full">
          {/* Revealed Inner Letter Card */}
          <div
            className={`relative mx-auto flex min-h-[630px] flex-col items-center justify-between text-center transition-colors duration-500 ${
              isCompact ? 'px-7 pt-20 pb-12' : 'px-12 py-16'
            }`}
            style={{ backgroundColor: bg }}
          >
            {/* Inner embossed frame */}
            <div
              className="pointer-events-none absolute inset-6 rounded-[2px] border opacity-35"
              style={{ borderColor: readableAccent }}
            />
            <div
              className="pointer-events-none absolute inset-8 rounded-[2px] border opacity-20"
              style={{ borderColor: readableAccent }}
            />

            <div
              className={`relative z-10 flex w-full max-w-sm flex-1 flex-col items-center justify-center transition-all ${
                stage === 'revealed'
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-4 opacity-0'
              }`}
              style={{ transitionDuration: `${Math.round(700 * speedScale)}ms` }}
            >
              <p
                className="text-xl italic tracking-wide sm:text-2xl"
                style={{ fontFamily: fontCss, color: readableAccent }}
              >
                {heading}
              </p>

              <div
                className="my-4 h-px w-10 opacity-50"
                style={{ backgroundColor: readableAccent }}
              />

              <h2
                className={`${
                  data.fontFamily === 'great-vibes' ? 'text-6xl' : 'text-5xl'
                } leading-[1.06] font-normal`}
                style={{ fontFamily: fontCss }}
              >
                {firstName}
              </h2>
              {secondName && (
                <>
                  <span
                    className="my-1 text-2xl italic"
                    style={{ fontFamily: fontCss, color: readableAccent }}
                  >
                    &amp;
                  </span>
                  <h2
                    className={`${
                      data.fontFamily === 'great-vibes' ? 'text-6xl' : 'text-5xl'
                    } leading-[1.06] font-normal`}
                    style={{ fontFamily: fontCss }}
                  >
                    {secondName}
                  </h2>
                </>
              )}

              <div
                className="my-5 h-px w-10 opacity-50"
                style={{ backgroundColor: readableAccent }}
              />

              <p className="text-xs font-semibold tracking-[0.2em] uppercase tabular-nums">
                {data.date}
              </p>
              <p className="mt-1.5 text-sm opacity-80 tabular-nums">
                {data.time}
              </p>
              <p className="mt-1 text-sm opacity-85">{data.venue}</p>

              <p className="mx-auto mt-5 max-w-[270px] text-xs leading-relaxed opacity-75">
                {data.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={handleScrollDown}
              className={`relative z-10 mt-6 inline-flex flex-col items-center gap-1 text-xs font-medium tracking-wide opacity-75 transition-opacity hover:opacity-100 ${
                stage === 'revealed' ? 'opacity-75' : 'opacity-0'
              }`}
            >
              <span>Aşağı kaydırın</span>
              <ChevronDown className="h-4 w-4 animate-gentle-float" style={{ color: readableAccent }} />
            </button>
          </div>

          {/* Second Scroll Section */}
          {stage === 'revealed' && (
            <div
              ref={detailsRef}
              className="border-t px-8 py-12 text-center"
              style={{
                borderColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(29,28,26,0.1)',
                backgroundColor: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
              }}
            >
              <p
                className="text-[11px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: readableAccent }}
              >
                Katılım Notu
              </p>
              <h3 className="mt-2 text-3xl" style={{ fontFamily: fontCss }}>
                {data.names}
              </h3>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed opacity-80">
                {data.subtitle}
              </p>
              <div className="mx-auto mt-6 grid max-w-xs grid-cols-2 gap-4 border-y border-current/15 py-4 text-xs">
                <div>
                  <p className="opacity-65">Tarih</p>
                  <p className="mt-1 font-semibold tabular-nums">{data.date}</p>
                </div>
                <div>
                  <p className="opacity-65">Saat</p>
                  <p className="mt-1 font-semibold tabular-nums">{data.time}</p>
                </div>
              </div>
              <p className="mt-4 text-xs font-medium opacity-85">{data.venue}</p>
            </div>
          )}

          {/* Gliding Watercolor Butterfly */}
          {(stage === 'unfolding' || stage === 'revealed') && (
            <div className="pointer-events-none absolute left-1/2 top-[290px] z-20 -translate-x-1/2 -translate-y-1/2">
              <div className="animate-butterfly-glide">
                <div className="h-28 w-28 animate-butterfly-flutter">
                  <img
                    src={ASSETS.creamButterfly}
                    alt="Uçan kelebek illüstrasyonu"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full rounded-full object-contain ${
                      dark ? 'bg-[#FAF6EE]/90 p-2 shadow-sm' : 'mix-blend-multiply'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4-Flap Embossed Linen Envelope Overlay */}
          {stage !== 'revealed' && (
            <div
              onClick={triggerOpen}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') triggerOpen();
              }}
              aria-label="Mühürlü krem zarfı aç"
              className={`absolute inset-0 z-30 overflow-hidden perspective-1200 ${
                isFlapsOpen ? 'pointer-events-none' : 'cursor-pointer'
              }`}
            >
              <div
                className="backface-hidden absolute inset-x-0 top-0 h-[55%] origin-top transition-all"
                style={{
                  transform: isFlapsOpen ? 'rotateX(165deg)' : 'rotateX(0deg)',
                  opacity: isFlapsOpen ? 0 : 1,
                  transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <svg viewBox="0 0 400 320" className="h-full w-full drop-shadow-md" preserveAspectRatio="none">
                  <polygon points="0,0 400,0 200,310" fill="#F0E6D8" stroke="#DACBB5" strokeWidth="2" />
                </svg>
              </div>
              <div
                className="backface-hidden absolute inset-x-0 bottom-0 h-[55%] origin-bottom transition-all"
                style={{
                  transform: isFlapsOpen ? 'rotateX(-165deg)' : 'rotateX(0deg)',
                  opacity: isFlapsOpen ? 0 : 1,
                  transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <svg viewBox="0 0 400 320" className="h-full w-full drop-shadow-md" preserveAspectRatio="none">
                  <polygon points="0,320 400,320 200,10" fill="#ECE1D1" stroke="#D4C4AC" strokeWidth="2" />
                </svg>
              </div>
              <div
                className="backface-hidden absolute inset-y-0 left-0 w-[56%] origin-left transition-all"
                style={{
                  transform: isFlapsOpen ? 'rotateY(-165deg)' : 'rotateY(0deg)',
                  opacity: isFlapsOpen ? 0 : 1,
                  transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <svg viewBox="0 0 240 600" className="h-full w-full drop-shadow-lg" preserveAspectRatio="none">
                  <polygon points="0,0 232,300 0,600" fill="#F4ECE0" stroke="#DBCBB4" strokeWidth="2" />
                </svg>
              </div>
              <div
                className="backface-hidden absolute inset-y-0 right-0 w-[56%] origin-right transition-all"
                style={{
                  transform: isFlapsOpen ? 'rotateY(165deg)' : 'rotateY(0deg)',
                  opacity: isFlapsOpen ? 0 : 1,
                  transitionDuration: `${Math.round(1050 * speedScale)}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <svg viewBox="0 0 240 600" className="h-full w-full drop-shadow-lg" preserveAspectRatio="none">
                  <polygon points="240,0 8,300 240,600" fill="#F2E9DB" stroke="#DBCBB4" strokeWidth="2" />
                </svg>
              </div>

              {/* Wax Seal */}
              <div
                className={`absolute left-1/2 top-1/2 z-30 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#EFE5D6] text-xl font-medium tracking-wider shadow-[0_14px_30px_-10px_rgba(74,56,36,0.45)] transition-transform hover:scale-105 ${
                  stage !== 'sealed' ? 'animate-seal-dissolve' : ''
                }`}
                style={{
                  fontFamily: fontCss,
                  background: `radial-gradient(circle at 35% 30%, #FFFDF9 0%, #EFE4D2 58%, color-mix(in srgb, ${accent} 32%, #DAC9B2) 100%)`,
                  color: sealAccent,
                }}
              >
                <div className="flex h-[74px] w-[74px] items-center justify-center rounded-full border border-dashed border-[#C7B399]/70">
                  {monogram}
                </div>
              </div>

              {stage === 'sealed' && (
                <p className="absolute inset-x-0 bottom-8 z-30 text-center font-serif text-base italic text-[#6D5C48] animate-gentle-float">
                  Açmak için mühre dokunun
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
