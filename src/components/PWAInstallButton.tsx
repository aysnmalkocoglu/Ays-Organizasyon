import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePWAInstall } from '../hooks/usePWAInstall';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { t } = useTranslation('common');
  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!showIOSGuide) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerButtonRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;

    const currentCount = Number(document.body.dataset.aysivaScrollLockCount || '0');
    if (currentCount === 0) {
      document.body.dataset.aysivaScrollLockPrev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    document.body.dataset.aysivaScrollLockCount = String(currentCount + 1);

    (closeButtonRef.current ?? dialogRef.current)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setShowIOSGuide(false);
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        const isInside = Boolean(active && dialogRef.current.contains(active));

        if (e.shiftKey) {
          if (!isInside || active === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (!isInside || active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      const nextCount = Math.max(
        0,
        Number(document.body.dataset.aysivaScrollLockCount || '1') - 1
      );
      if (nextCount === 0) {
        document.body.style.overflow = document.body.dataset.aysivaScrollLockPrev ?? '';
        delete document.body.dataset.aysivaScrollLockCount;
        delete document.body.dataset.aysivaScrollLockPrev;
      } else {
        document.body.dataset.aysivaScrollLockCount = String(nextCount);
        document.body.style.overflow = 'hidden';
      }
    };
  }, [showIOSGuide]);

  // Already running as an installed standalone mobile app
  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#CFCBC1] bg-white px-3.5 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A] hover:bg-[#FAF9F6] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{t('pwa.install')}</span>
      </button>
    );
  }

  // iOS Safari guided installation sheet
  if (isIOS) {
    const iosGuideModal = showIOSGuide ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-4 backdrop-blur-xs sm:items-center"
        onClick={(e) => {
          e.stopPropagation();
          setShowIOSGuide(false);
        }}
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          className="w-full max-w-sm rounded-xl border border-[#E3DFD6] bg-white p-6 shadow-2xl outline-none animate-fade-in-soft"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <h3
              id="ios-install-title"
              className="font-serif text-2xl font-medium text-[#1D1C1A]"
            >
              {t('pwa.iosTitle')}
            </h3>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label={t('actions.close')}
              className="rounded-md p-1 text-[#6E695F] hover:bg-[#F4F3EF] hover:text-[#1D1C1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1C1A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#4F4B44]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                1
              </span>
              <span>
                {t('pwa.iosStep1Before')}{' '}
                <span className="inline-flex items-center gap-1 font-medium text-[#1D1C1A]">
                  <Share className="inline h-3.5 w-3.5" /> {t('pwa.iosStep1Action')}
                </span>{' '}
                {t('pwa.iosStep1After')}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                2
              </span>
              <span>
                {t('pwa.iosStep2Before')}{' '}
                <strong className="text-[#1D1C1A]">{t('pwa.iosStep2Action')}</strong>{' '}
                {t('pwa.iosStep2After')}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                3
              </span>
              <span>
                {t('pwa.iosStep3Before')}{' '}
                <strong className="text-[#1D1C1A]">{t('pwa.iosStep3Action')}</strong>{' '}
                {t('pwa.iosStep3After')}
              </span>
            </li>
          </ol>

          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-6 w-full min-h-[42px] rounded-md bg-[#1D1C1A] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#35332E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1C1A]"
          >
            {t('actions.understood')}
          </button>
        </div>
      </div>
    ) : null;

    return (
      <>
        <button
          ref={triggerButtonRef}
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#CFCBC1] bg-white px-3.5 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A] hover:bg-[#FAF9F6] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t('pwa.addToHomeScreen')}</span>
        </button>

        {iosGuideModal &&
          (typeof document !== 'undefined'
            ? createPortal(iosGuideModal, document.body)
            : iosGuideModal)}
      </>
    );
  }

  return null;
}
