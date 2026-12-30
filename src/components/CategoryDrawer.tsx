import { useEffect } from 'react';
import { ArrowRight, Check, LogIn, LogOut, User, UserPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { getLocalizedCategoryLabel } from '../i18n/catalogLabels';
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
  onGoToLogin?: () => void;
  onGoToSignup?: () => void;
  onGoToAccount?: () => void;
  onSignOut?: () => void;
}

export function CategoryDrawer({
  open,
  activeCategory,
  onClose,
  onSelectCategory,
  onGoToLogin,
  onGoToSignup,
  onGoToAccount,
  onSignOut,
}: CategoryDrawerProps) {
  const { t } = useTranslation('common');
  const { t: tCatalog } = useTranslation('catalog');
  const { t: tAuth } = useTranslation('auth');
  const { status, user, profile } = useAuth();
  useEffect(() => {
    if (!open) return;
    const currentCount = Number(document.body.dataset.aysivaScrollLockCount || '0');
    if (currentCount === 0) {
      document.body.dataset.aysivaScrollLockPrev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    document.body.dataset.aysivaScrollLockCount = String(currentCount + 1);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tCatalog('drawer.dialogAriaLabel')}
      className="fixed inset-0 z-50 flex"
    >
      {/* Frosted dark backdrop */}
      <button
        type="button"
        aria-label={t('header.closeMenu')}
        onClick={onClose}
        className="absolute inset-0 bg-[#12100E]/55 backdrop-blur-[3px] animate-drawer-backdrop"
      />

      {/* Luxury slide-over drawer */}
      <aside className="relative z-10 flex h-full w-[min(86vw,360px)] flex-col bg-[#141210] text-[#F7F4EE] shadow-[24px_0_60px_-12px_rgba(0,0,0,0.45)] rtl:shadow-[-24px_0_60px_-12px_rgba(0,0,0,0.45)] animate-drawer-slide-in">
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
            {t('brand')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('header.closeMenu')}
            className="flex h-11 w-11 -me-2 items-center justify-center rounded-full text-[#C9C1B4] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A56A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Navigation */}
        <nav
          aria-label={tCatalog('drawer.navAriaLabel')}
          className="relative flex-1 overflow-y-auto px-6 py-7"
        >
          <p className="mb-4 text-[11px] font-medium tracking-[0.14em] text-[#A89E8E]">
            {tCatalog('drawer.title')}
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
                    className={`group flex min-h-[64px] w-full items-center justify-between gap-4 py-4 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A56A] ${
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
                        {getLocalizedCategoryLabel(tCatalog, cat.id)}
                      </span>
                      <span className="mt-1 block text-xs text-[#9C9385] tabular-nums">
                        {tCatalog('drawer.designCount', { count })}
                      </span>
                    </div>

                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                        active
                          ? 'border-[#C5A56A]/60 bg-[#C5A56A]/15 text-[#E8CFA0]'
                          : 'border-white/15 text-[#9C9385] group-hover:border-white/35 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 group-hover:text-white'
                      }`}
                    >
                      {active ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" />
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
            {status === 'authenticated' ? (
              <div className="flex flex-col gap-2">
                {onGoToAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      onGoToAccount();
                      onClose();
                    }}
                    className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-full border border-[#C5A56A]/40 bg-[#C5A56A]/10 px-4 py-2 text-xs font-medium text-[#F7F4EE] transition-colors hover:border-[#C5A56A] hover:bg-[#C5A56A]/20"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <User className="h-3.5 w-3.5 shrink-0 text-[#E8CFA0]" aria-hidden="true" />
                      <span className="truncate">
                        {profile?.fullName || profile?.email || user?.email || tAuth('nav.account')}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#E8CFA0] rtl:rotate-180" aria-hidden="true" />
                  </button>
                )}
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      onClose();
                    }}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#D6CEC2] transition-colors hover:border-white/30 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{tAuth('nav.signOut')}</span>
                  </button>
                )}
              </div>
            ) : (
              (onGoToLogin || onGoToSignup) && (
                <div className="grid grid-cols-2 gap-2">
                  {onGoToLogin && (
                    <button
                      type="button"
                      onClick={() => {
                        onGoToLogin();
                        onClose();
                      }}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-[#FAF7F2] transition-colors hover:border-white/40 hover:bg-white/10"
                    >
                      <LogIn className="h-3.5 w-3.5 shrink-0 text-[#E8CFA0]" aria-hidden="true" />
                      <span className="truncate">{tAuth('nav.login')}</span>
                    </button>
                  )}
                  {onGoToSignup && (
                    <button
                      type="button"
                      onClick={() => {
                        onGoToSignup();
                        onClose();
                      }}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#C5A56A] px-3 py-2 text-xs font-medium text-[#141210] transition-colors hover:bg-[#D4B67D]"
                    >
                      <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tAuth('nav.signup')}</span>
                    </button>
                  )}
                </div>
              )
            )}
            <PWAInstallButton />
            <p className="text-xs leading-relaxed text-[#8E8679]">
              {tCatalog('drawer.footerNote')}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
