import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import i18n from '../i18n/index';

interface AppErrorBoundaryProps {
  children: ReactNode;
  onGoHome?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  retryCount: number;
}

function getSafeCopy() {
  const fallback = {
    eyebrow: 'Beklenmeyen Hata',
    title: 'Bir sorun oluştu',
    description:
      'Sayfa görüntülenirken beklenmeyen bir hata oluştu. İşlemi yeniden deneyebilir veya ana sayfaya dönebilirsiniz.',
    retry: 'Tekrar Dene',
    backHome: 'Ana Sayfaya Dön',
    brand: 'Aysiva.com',
  };

  try {
    return {
      eyebrow: i18n.t('errors:boundary.eyebrow', { defaultValue: fallback.eyebrow }),
      title: i18n.t('errors:boundary.title', { defaultValue: fallback.title }),
      description: i18n.t('errors:boundary.description', { defaultValue: fallback.description }),
      retry: i18n.t('errors:boundary.retry', { defaultValue: fallback.retry }),
      backHome: i18n.t('errors:boundary.backHome', { defaultValue: fallback.backHome }),
      brand: i18n.t('common:brand', { defaultValue: fallback.brand }),
    };
  } catch {
    return fallback;
  }
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
    retryCount: 0,
  };

  static getDerivedStateFromError(): Partial<AppErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Intentionally avoid exposing stack traces or internal details to end users.
    if (import.meta.env.DEV) {
      console.error('[AppErrorBoundary] Unhandled render error captured.');
    }
  }

  handleRetry = (): void => {
    this.setState((prev) => ({
      hasError: false,
      retryCount: prev.retryCount + 1,
    }));
  };

  handleGoHome = (): void => {
    if (this.props.onGoHome) {
      this.setState({ hasError: false }, () => {
        this.props.onGoHome?.();
      });
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return <div key={this.state.retryCount} className="contents">{this.props.children}</div>;
    }

    const copy = getSafeCopy();

    return (
      <div
        role="alert"
        className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#FAF8F4] px-5 py-12 text-[#1A1613]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E5DFD4] bg-white px-6 py-8 text-center shadow-[0_24px_60px_-28px_rgba(23,21,19,0.22)] sm:px-8">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#E6D6BC] bg-[#FAF4E8] text-[#8E6A2C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
            {copy.eyebrow}
          </p>

          <h1 className="mt-2 font-serif text-2xl font-medium leading-snug text-[#171513] sm:text-[26px]">
            {copy.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#5E574D]">{copy.description}</p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>

            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] hover:bg-[#FAF8F4]"
            >
              <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.backHome}</span>
            </button>
          </div>

          <p className="mt-6 font-serif text-sm tracking-[0.04em] text-[#8B8276]">
            <bdi dir="ltr">{copy.brand}</bdi>
          </p>
        </div>
      </div>
    );
  }
}
