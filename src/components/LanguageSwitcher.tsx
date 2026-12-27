import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LOCALE_META, SUPPORTED_LOCALES, type UiLocale } from '../routing/locales';
import { useLocaleContext } from '../routing/LocaleContext';

export function FlagIcon({ locale, className = '' }: { locale: UiLocale; className?: string }) {
  const baseClass = `block h-[14px] w-[20px] shrink-0 overflow-hidden rounded-[2.5px] ring-1 ring-black/12 ${className}`;

  switch (locale) {
    case 'tr':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="14" fill="#E30A17" />
          <circle cx="8.2" cy="7" r="3.6" fill="#FFFFFF" />
          <circle cx="9.2" cy="7" r="2.85" fill="#E30A17" />
          <polygon
            points="13.2,5.3 13.7,6.55 15.05,6.62 14,7.48 14.35,8.78 13.2,8.02 12.05,8.78 12.4,7.48 11.35,6.62 12.7,6.55"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'en':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="14" fill="#012169" />
          <path d="M0,0 L20,14 M20,0 L0,14" stroke="#FFFFFF" strokeWidth="2.8" />
          <path d="M0,0 L20,14 M20,0 L0,14" stroke="#C8102E" strokeWidth="1.3" />
          <path d="M10,0 V14 M0,7 H20" stroke="#FFFFFF" strokeWidth="4.2" />
          <path d="M10,0 V14 M0,7 H20" stroke="#C8102E" strokeWidth="2.4" />
        </svg>
      );
    case 'de':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="4.67" y="0" fill="#1A1A1A" />
          <rect width="20" height="4.67" y="4.67" fill="#DD0000" />
          <rect width="20" height="4.66" y="9.34" fill="#FFCE00" />
        </svg>
      );
    case 'es':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="3.5" y="0" fill="#AA151B" />
          <rect width="20" height="7" y="3.5" fill="#F1BF00" />
          <rect width="20" height="3.5" y="10.5" fill="#AA151B" />
          <rect x="4.5" y="5.1" width="2.2" height="3.8" rx="0.5" fill="#AA151B" opacity="0.7" />
        </svg>
      );
    case 'it':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="6.67" height="14" x="0" fill="#009246" />
          <rect width="6.66" height="14" x="6.67" fill="#FFFFFF" />
          <rect width="6.67" height="14" x="13.33" fill="#CE2B37" />
        </svg>
      );
    case 'ar':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="14" fill="#006C35" />
          <path
            d="M4.2,5.3 H15.8 M5.4,4.2 V6.2 M7.6,4.2 V6.2 M10,4.2 V6.2 M12.4,4.2 V6.2 M14.6,4.2 V6.2"
            stroke="#FFFFFF"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
          <line x1="5.2" y1="9.6" x2="14.2" y2="9.6" stroke="#FFFFFF" strokeWidth="1.05" strokeLinecap="round" />
          <rect x="13.4" y="8.65" width="1.1" height="1.9" rx="0.25" fill="#FFFFFF" />
        </svg>
      );
    case 'ru':
      return (
        <svg viewBox="0 0 20 14" aria-hidden="true" className={baseClass}>
          <rect width="20" height="4.67" y="0" fill="#FFFFFF" />
          <rect width="20" height="4.67" y="4.67" fill="#0039A6" />
          <rect width="20" height="4.66" y="9.34" fill="#D52B1E" />
        </svg>
      );
  }
}

export function LanguageSwitcher() {
  const { uiLocale, switchUiLocale } = useLocaleContext();
  const { t } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, SUPPORTED_LOCALES.indexOf(uiLocale))
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = Math.max(0, SUPPORTED_LOCALES.indexOf(uiLocale));
      setFocusedIndex(idx);
      window.requestAnimationFrame(() => {
        itemRefs.current[idx]?.focus();
      });
    }
  }, [open, uiLocale]);

  const handleSelect = (locale: UiLocale) => {
    setOpen(false);
    switchUiLocale(locale);
    buttonRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = SUPPORTED_LOCALES.length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (focusedIndex + 1) % count;
      setFocusedIndex(next);
      itemRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (focusedIndex - 1 + count) % count;
      setFocusedIndex(prev);
      itemRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setFocusedIndex(0);
      itemRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = count - 1;
      setFocusedIndex(last);
      itemRefs.current[last]?.focus();
    }
  };

  const activeMeta = LOCALE_META[uiLocale];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('header.languageSwitcherLabel', { language: activeMeta.label })}
        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DDD4C5] bg-white/90 px-2 text-[10.5px] font-semibold tracking-[0.05em] text-[#171513] shadow-[0_2px_8px_-4px_rgba(23,21,19,0.2)] transition-colors hover:border-[#8E7342] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E7342] sm:h-[38px] sm:gap-2 sm:px-3 sm:text-[11.5px] sm:tracking-[0.06em]"
      >
        <FlagIcon locale={uiLocale} />
        <span dir="ltr" className="leading-none uppercase">{uiLocale}</span>
        <ChevronDown
          aria-hidden="true"
          className={`hidden h-3.5 w-3.5 text-[#7B6E5E] transition-transform duration-150 sm:block ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-label={t('header.languageOptionsLabel')}
          onKeyDown={handleMenuKeyDown}
          className="absolute end-0 top-[calc(100%+8px)] z-50 w-44 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#DFD5C5] bg-[#FAF8F4]/98 p-1.5 shadow-[0_20px_48px_-16px_rgba(23,21,19,0.28)] backdrop-blur-xl"
        >
          {SUPPORTED_LOCALES.map((locale, index) => {
            const meta = LOCALE_META[locale];
            const isSelected = locale === uiLocale;
            return (
              <button
                key={locale}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(locale)}
                className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#8E7342] ${
                  isSelected
                    ? 'bg-[#EFE8DC] font-semibold text-[#171513]'
                    : 'font-medium text-[#4A4137] hover:bg-[#F3EDE3] hover:text-[#171513]'
                }`}
              >
                <FlagIcon locale={locale} />
                <bdi className="flex-1 truncate leading-tight">{meta.label}</bdi>
                {isSelected && (
                  <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#8E7342]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
