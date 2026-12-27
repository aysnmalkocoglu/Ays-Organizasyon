import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  INVITATION_LOCALES,
  resolveInvitationLocale,
  type InvitationLocale,
} from '../i18n/invitation';
import { LOCALE_META } from '../routing/locales';
import { FlagIcon } from './LanguageSwitcher';

interface InvitationLanguageSelectorProps {
  value?: InvitationLocale;
  onChange: (locale: InvitationLocale) => void;
}

/**
 * Independent invitation language selector placed at the top of StudioForm.
 * Visually aligned with the header LanguageSwitcher while strictly mutating
 * only `InvitationData.invitationLocale` (never UI locale, URL, or market).
 */
export function InvitationLanguageSelector({
  value,
  onChange,
}: InvitationLanguageSelectorProps) {
  const { t } = useTranslation('studio');
  const activeLocale = resolveInvitationLocale(value);
  const activeMeta = LOCALE_META[activeLocale];

  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, INVITATION_LOCALES.indexOf(activeLocale))
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelId = useId();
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
      const idx = Math.max(0, INVITATION_LOCALES.indexOf(activeLocale));
      setFocusedIndex(idx);
      window.requestAnimationFrame(() => {
        itemRefs.current[idx]?.focus();
      });
    }
  }, [open, activeLocale]);

  const handleSelect = (locale: InvitationLocale) => {
    setOpen(false);
    onChange(locale);
    buttonRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = INVITATION_LOCALES.length;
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

  return (
    <div ref={containerRef} className="relative">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          id={labelId}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A463F]"
        >
          <Globe aria-hidden="true" className="h-3.5 w-3.5 text-[#8E7342]" />
          <span>{t('form.invitationLanguageLabel')}</span>
        </span>
        <span className="text-[11px] text-[#7D7466]">
          {t('form.invitationLanguageHint')}
        </span>
      </div>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-labelledby={labelId}
        className="flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#171513] transition-colors hover:border-[#8E7342] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E7342]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <FlagIcon locale={activeLocale} />
          <bdi className="truncate font-medium">{activeMeta.label}</bdi>
          <span
            dir="ltr"
            className="rounded-full bg-[#EFE8DC] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6E5C3E]"
          >
            {activeLocale}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#7B6E5E] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-labelledby={labelId}
          onKeyDown={handleMenuKeyDown}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-[#DFD5C5] bg-[#FAF8F4]/98 p-1.5 shadow-[0_20px_48px_-16px_rgba(23,21,19,0.28)] backdrop-blur-xl"
        >
          {INVITATION_LOCALES.map((locale, index) => {
            const meta = LOCALE_META[locale];
            const isSelected = locale === activeLocale;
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
