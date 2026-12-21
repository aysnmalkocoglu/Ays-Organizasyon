import { useEffect } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import {
  EVENT_CATEGORIES,
  TEMPLATES,
  type EventCategory,
} from '../types/invitation';
import { PWAInstallButton } from './PWAInstallButton';

interface CategoryDrawerProps {
  open: boolean;
  activeCategory: EventCategory;
  onClose: () => void;
  onSelectCategory: (cat: EventCategory) => void;
}

export function CategoryDrawer({
  open,
  activeCategory,
  onClose,
  onSelectCategory,
}: CategoryDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kategori menüsü"
      className="fixed inset-0 z-50 flex"
    >
      {/* Frosted dark backdrop */}
      <button
        type="button"
        aria-label="Menüyü kapat"
        onClick={onClose}
        className="absolute inset-0 bg-[#12100E]/55 backdrop-blur-[3px] animate-drawer-backdrop"
      />

      {/* Luxury slide-over drawer */}
      <aside className="relative z-10 flex h-full w-[min(86vw,360px)] flex-col bg-[#141210] text-[#F7F4EE] shadow-[24px_0_60px_-12px_rgba(0,0,0,0.45)] animate-drawer-slide-in">
        {/* Subtle champagne ambient highlight at top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background:
              'radial-gradient(ellipse at 18% 0%, rgba(197,165,106,0.16) 0%, transparent 72%)',
          }}
        />

        {/* Drawer Header */}
        <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-6 pt-[env(safe-area-inset-top)]">
          <span className="font-serif text-[23px] font-medium tracking-[0.04em] text-[#FAF7F2]">
            Davetname
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü kapat"
            className="flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#C9C1B4] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A56A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Navigation */}
        <nav
          aria-label="Davetiye kategorileri"
          className="relative flex-1 overflow-y-auto px-6 py-7"
        >
          <p className="mb-4 text-[11px] font-medium tracking-[0.14em] text-[#A89E8E]">
            Koleksiyonlar
          </p>

          <ul className="divide-y divide-white/10">
            {EVENT_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              const count = TEMPLATES.filter((t) =>
                t.categories.includes(cat.id)
              ).length;

              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onClose();
                    }}
                    className={`group flex min-h-[64px] w-full items-center justify-between gap-4 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A56A] ${
                      active
                        ? 'text-[#FAF7F2]'
                        : 'text-[#C8C0B4] hover:text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`block font-serif text-[26px] leading-tight tracking-[0.01em] transition-colors ${
                          active
                            ? 'font-medium text-[#E8CFA0]'
                            : 'font-normal group-hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </span>
                      <span className="mt-1 block text-xs text-[#9C9385] tabular-nums">
                        {count} tasarım
                      </span>
                    </div>

                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                        active
                          ? 'border-[#C5A56A]/60 bg-[#C5A56A]/15 text-[#E8CFA0]'
                          : 'border-white/15 text-[#9C9385] group-hover:border-white/35 group-hover:translate-x-0.5 group-hover:text-white'
                      }`}
                    >
                      {active ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Quiet Drawer Footer */}
        <div className="relative shrink-0 border-t border-white/10 px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col gap-3">
            <PWAInstallButton />
            <p className="text-xs leading-relaxed text-[#8E8679]">
              Dilediğiniz koleksiyonu seçerek animasyonlu davetiyeleri keşfedin.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
