import { Music, RotateCcw, VolumeX } from 'lucide-react';
import { useIsGuestView } from '../../context/GuestViewContext';

interface TemplateTopBarProps {
  label: string;
  soundOn: boolean;
  onToggleSound: () => void;
  onReplay: () => void;
  isCompact: boolean;
  isDark?: boolean;
  showReplay?: boolean;
}

export function TemplateTopBar({
  label,
  soundOn,
  onToggleSound,
  onReplay,
  isCompact,
  isDark = false,
  showReplay = true,
}: TemplateTopBarProps) {
  const isGuestView = useIsGuestView();

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-2 px-3 ${
        isCompact ? 'pt-9 pb-2' : 'pt-[calc(0.75rem+env(safe-area-inset-top))] pb-2'
      }`}
    >
      {isGuestView ? (
        <div className="w-16 shrink-0" aria-hidden="true" />
      ) : (
        <span
          className={`truncate rounded-full px-2.5 py-1 text-[10px] font-medium backdrop-blur-md ${
            isDark
              ? 'bg-white/15 text-white/90'
              : 'bg-black/35 text-white'
          }`}
        >
          {label}
        </span>
      )}

      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundOn ? 'Müzik kapat' : 'Müzik aç'}
          title={soundOn ? 'Müzik kapat' : 'Müzik aç'}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 bg-black/40 px-2.5 text-white backdrop-blur-md transition-colors hover:bg-black/60"
        >
          {soundOn ? (
            <>
              <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                <span className="h-2.5 w-[2px] rounded-full bg-white animate-music-eq" />
                <span
                  className="h-3 w-[2px] rounded-full bg-white animate-music-eq"
                  style={{ animationDelay: '0.2s' }}
                />
                <span
                  className="h-2 w-[2px] rounded-full bg-white animate-music-eq"
                  style={{ animationDelay: '0.4s' }}
                />
              </span>
              <Music className="h-3 w-3" />
            </>
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
        </button>

        {showReplay && (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 bg-black/40 px-2.5 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/60 whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Tekrar izle</span>
          </button>
        )}
      </div>
    </div>
  );
}
