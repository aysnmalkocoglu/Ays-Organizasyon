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
          { left: '16%', bottom: '18%', delay: '0s' },
          { left: '68%', bottom: '12%', delay: '1.8s' },
          { left: '42%', bottom: '8%', delay: '3.2s' },
        ].map((b, idx) => (
          <svg
            key={idx}
            viewBox="0 0 36 28"
            className="absolute h-6 w-7 opacity-75 animate-mini-butterfly"
            style={{ left: b.left, bottom: b.bottom, animationDelay: b.delay, color: accent }}
          >
            <path
              d="M18 14 C12 2 2 2 4 12 C5 17 12 18 18 14 Z M18 14 C24 2 34 2 32 12 C31 17 24 18 18 14 Z M18 14 C12 18 8 24 12 26 C15 27 17 22 18 14 Z M18 14 C24 18 28 24 24 26 C21 27 19 22 18 14 Z"
              fill="currentColor"
              opacity="0.7"
            />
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
