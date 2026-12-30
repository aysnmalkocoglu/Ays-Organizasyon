import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthPageSecurity } from '../../auth/useAuthPageSecurity';
import { LanguageSwitcher } from '../LanguageSwitcher';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  onBackToCatalog: () => void;
  children: ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  onBackToCatalog,
  children,
}: AuthShellProps) {
  useAuthPageSecurity();
  const { t } = useTranslation('auth');
  const { t: tCommon } = useTranslation('common');

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#FAF8F4] text-[#1A1613]">
      <header className="sticky top-0 z-30 border-b border-[#EAE3D8]/90 bg-[#FAF8F4]/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-[1100px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-6">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DDD7CD] bg-white px-3 py-1.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span className="hidden sm:inline">{t('nav.backToCatalog')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToCatalog}
            className="justify-self-center font-serif text-[25px] font-medium leading-none tracking-[0.04em] text-[#171513] transition-opacity hover:opacity-75 whitespace-nowrap sm:text-[27px]"
          >
            <bdi dir="ltr">{tCommon('brand')}</bdi>
          </button>

          <div className="flex items-center justify-end">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E5DFD4] bg-white p-6 shadow-[0_24px_60px_-28px_rgba(23,21,19,0.2)] sm:p-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
              {t('common.eyebrow')}
            </p>
            <h1 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#171513] sm:text-[28px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-xs leading-relaxed text-[#5E574D] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>

          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
