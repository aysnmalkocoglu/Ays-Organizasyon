import type { CSSProperties, ReactNode } from 'react';
import type { TransitionDirection, TransitionEffectId } from '../types/invitation';

interface TransitionStageProps {
  effect?: TransitionEffectId;
  direction?: TransitionDirection;
  intensity?: number; // 20 - 100
  speedScale: number;
  reverse?: boolean;
  replayKey: string | number;
  children: ReactNode;
}

export function getTransitionClass(
  effect: TransitionEffectId,
  direction: TransitionDirection
): string {
  if (effect === 'cut') return '';
  if (effect === 'swipe') return `tr-anim-swipe-${direction}`;
  return `tr-anim-${effect}`;
}

export function getDirectionVectors(
  direction: TransitionDirection,
  reverse: boolean
): { dx: number; dy: number; rot: number } {
  const sign = reverse ? -1 : 1;
  switch (direction) {
    case 'left':
      return { dx: -1 * sign, dy: 0, rot: -1 * sign };
    case 'right':
      return { dx: 1 * sign, dy: 0, rot: 1 * sign };
    case 'up':
      return { dx: 0, dy: -1 * sign, rot: -1 * sign };
    case 'down':
      return { dx: 0, dy: 1 * sign, rot: 1 * sign };
  }
}

export function TransitionStage({
  effect = 'smooth-dissolve',
  direction = 'right',
  intensity = 70,
  speedScale,
  reverse = false,
  replayKey,
  children,
}: TransitionStageProps) {
  const clampedIntensity = Math.max(20, Math.min(100, intensity)) / 100;
  const durationSeconds = Number(
    Math.max(0.25, Math.min(4.2, 0.72 * speedScale)).toFixed(2)
  );
  const { dx, dy, rot } = getDirectionVectors(direction, reverse);

  const cssVars: CSSProperties = {
    ['--tr-dur' as string]: `${durationSeconds}s`,
    ['--tr-int' as string]: String(clampedIntensity),
    ['--tr-dx' as string]: String(dx),
    ['--tr-dy' as string]: String(dy),
    ['--tr-rot' as string]: String(rot),
  };

  const animClass = getTransitionClass(effect, direction);

  return (
    <div className="relative h-full w-full overflow-hidden" style={cssVars}>
      <div
        key={`${effect}-${direction}-${reverse ? 'rev' : 'fwd'}-${replayKey}`}
        className={`relative h-full w-full ${animClass}`}
      >
        {children}
      </div>

      {/* Atmospheric cinematic transition overlays */}
      {effect === 'dip-black' && (
        <div
          key={`dip-b-${replayKey}`}
          aria-hidden="true"
          className="tr-overlay-dip pointer-events-none absolute inset-0 z-[45] bg-[#0B0A09]"
        />
      )}
      {effect === 'dip-white' && (
        <div
          key={`dip-w-${replayKey}`}
          aria-hidden="true"
          className="tr-overlay-dip pointer-events-none absolute inset-0 z-[45] bg-[#FAF7F2]"
        />
      )}
      {effect === 'light-leak' && (
        <div
          key={`leak-${replayKey}`}
          aria-hidden="true"
          className="tr-overlay-light-leak pointer-events-none absolute inset-0 z-[45]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(255,220,148,0.82) 0%, rgba(218,142,68,0.45) 42%, transparent 72%)',
          }}
        />
      )}
      {effect === 'lens-flare' && (
        <div
          key={`flare-${replayKey}`}
          aria-hidden="true"
          className="tr-overlay-lens-flare pointer-events-none absolute inset-y-0 left-0 z-[45] w-2/3"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,244,210,0.22) 35%, rgba(255,250,234,0.85) 50%, rgba(235,198,120,0.3) 65%, transparent 100%)',
          }}
        />
      )}
      {effect === 'film-burn' && (
        <div
          key={`burn-${replayKey}`}
          aria-hidden="true"
          className="tr-overlay-film-burn pointer-events-none absolute inset-0 z-[45]"
          style={{
            background:
              'radial-gradient(circle at 20% 25%, rgba(236,120,42,0.78) 0%, rgba(196,68,28,0.42) 38%, rgba(255,226,158,0.28) 65%, transparent 88%)',
          }}
        />
      )}
    </div>
  );
}
