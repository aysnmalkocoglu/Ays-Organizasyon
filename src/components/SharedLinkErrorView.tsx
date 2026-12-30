import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SharedLinkLoadErrorCode } from '../utils/share';

interface SharedLinkErrorViewProps {
  errorCode: SharedLinkLoadErrorCode;
  canRetry?: boolean;
  onRetry?: () => void;
  onGoHome: () => void;
}

export function SharedLinkErrorView({
  errorCode,
  canRetry = true,
  onRetry,
  onGoHome,
}: SharedLinkErrorViewProps) {
  const { t } = useTranslation('errors');
  const { t: tCommon } = useTranslation('common');

  const title = t(`shareLink.codes.${errorCode}.title`);
  const description = t(`shareLink.codes.${errorCode}.description`);

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#FAF8F4] px-5 py-12 text-[#1A1613]">
      <div className="w-full max-w-md rounded-2xl border border-[#E5DFD4] bg-white px-6 py-8 text-center shadow-[0_24px_60px_-28px_rgba(23,21,19,0.22)] sm:px-8">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#E6D6BC] bg-[#FAF4E8] text-[#8E6A2C]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
          {t('shareLink.eyebrow')}
        </p>

        <h1 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#171513] sm:text-[26px]">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#5E574D]">{description}</p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {canRetry && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('shareLink.retry')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] hover:bg-[#FAF8F4]"
          >
            <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('shareLink.backHome')}</span>
          </button>
        </div>

        <p className="mt-6 font-serif text-sm tracking-[0.04em] text-[#8B8276]">
          <bdi dir="ltr">{tCommon('brand')}</bdi>
        </p>
      </div>
    </div>
  );
}
