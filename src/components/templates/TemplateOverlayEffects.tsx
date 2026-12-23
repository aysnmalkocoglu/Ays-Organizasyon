import type { AnimationAddonId } from '../../types/invitation';

interface TemplateOverlayEffectsProps {
  addon: AnimationAddonId;
  accent: string;
}

export function TemplateOverlayEffects({ addon, accent }: TemplateOverlayEffectsProps) {
  if (addon === 'none') return null;

  if (addon === 'sparkles') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        {[
          { top: '14%', left: '16%', delay: '0s', size: 'h-1.5 w-1.5' },
          { top: '20%', right: '18%', delay: '0.5s', size: 'h-2 w-2' },
          { top: '38%', left: '10%', delay: '1.1s', size: 'h-1.5 w-1.5' },
          { top: '52%', right: '12%', delay: '0.3s', size: 'h-2 w-2' },
          { top: '70%', left: '22%', delay: '0.9s', size: 'h-1.5 w-1.5' },
          { top: '80%', right: '26%', delay: '1.4s', size: 'h-2 w-2' },
        ].map((dot, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full animate-sparkle ${dot.size}`}
            style={{
              top: dot.top,
              left: dot.left,
              right: dot.right,
              backgroundColor: accent,
              boxShadow: `0 0 8px ${accent}`,
              animationDelay: dot.delay,
            }}
          />
        ))}
      </div>
    );
  }

  if (addon === 'petals') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        {[
          { left: '14%', delay: '0s', cls: 'animate-petal-1', bg: '#F7E7EB' },
          { left: '34%', delay: '0.9s', cls: 'animate-petal-2', bg: '#F6EFE3' },
          { left: '58%', delay: '0.4s', cls: 'animate-petal-1', bg: '#F2DDE3' },
          { left: '78%', delay: '1.3s', cls: 'animate-petal-2', bg: '#FAF4EC' },
          { left: '46%', delay: '2.1s', cls: 'animate-petal-1', bg: '#F7E7EB' },
        ].map((petal, idx) => (
          <span
            key={idx}
            className={`absolute top-0 h-3.5 w-2.5 rounded-[50%_50%_50%_20%] shadow-xs ${petal.cls}`}
            style={{
              left: petal.left,
              backgroundColor: petal.bg,
              animationDelay: petal.delay,
            }}
          />
        ))}
      </div>
    );
  }

  if (addon === 'butterflies') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        {[
          { left: '14%', bottom: '18%', delay: '0s', size: 'h-7 w-8' },
          { left: '72%', bottom: '12%', delay: '1.8s', size: 'h-6 w-7' },
          { left: '44%', bottom: '8%', delay: '3.2s', size: 'h-7 w-8' },
          { left: '28%', bottom: '28%', delay: '4.4s', size: 'h-5 w-6' },
        ].map((b, idx) => (
          <svg
            key={idx}
            viewBox="0 0 40 32"
            fill="none"
            className={`absolute ${b.size} opacity-80 animate-mini-butterfly overflow-visible`}
            style={{ left: b.left, bottom: b.bottom, animationDelay: b.delay, color: accent }}
          >
            <g className="animate-wing-flap-left" style={{ transformOrigin: '20px 16px' }}>
              <path
                d="M19.5 15.5 C13 3 2 3 4 13.5 C5 18.5 12.5 19.5 19.5 16 Z M19 16.5 C13 20 8.5 26 12.5 28 C16 29 18 23.5 19.5 16.5 Z"
                fill="currentColor"
                fillOpacity="0.62"
                stroke="currentColor"
                strokeWidth="0.8"
                strokeOpacity="0.85"
              />
            </g>
            <g className="animate-wing-flap-right" style={{ transformOrigin: '20px 16px' }}>
              <path
                d="M20.5 15.5 C27 3 38 3 36 13.5 C35 18.5 27.5 19.5 20.5 16 Z M21 16.5 C27 20 31.5 26 27.5 28 C24 29 22 23.5 20.5 16.5 Z"
                fill="currentColor"
                fillOpacity="0.62"
                stroke="currentColor"
                strokeWidth="0.8"
                strokeOpacity="0.85"
              />
            </g>
            <ellipse cx="20" cy="17" rx="1.1" ry="5" fill="currentColor" />
          </svg>
        ))}
      </div>
    );
  }

  // Confetti addon
  const colors = [accent, '#E8B87D', '#E69CAE', '#8CC0DE', '#9EC4A6'];
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, idx) => (
        <span
          key={idx}
          className="absolute top-0 h-2.5 w-1.5 rounded-[1px] animate-confetti"
          style={{
            left: `${8 + (idx * 7.8) % 86}%`,
            backgroundColor: colors[idx % colors.length],
            animationDelay: `${(idx * 0.34).toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
}
