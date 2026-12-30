import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthContext';
import {
  classifyCallbackParamsError,
  exchangePkceCodeOnce,
  parseAuthCallbackParams,
  scrubAuthCallbackUrl,
  type AuthCallbackErrorCode,
} from '../../auth/pkceExchange';
import { getSupabaseClient } from '../../lib/supabase';
import { AuthShell } from './AuthShell';

interface AuthCallbackPageProps {
  onSuccessRedirect: () => void;
  onBackToLogin: () => void;
  onBackToCatalog: () => void;
}

export function AuthCallbackPage({
  onSuccessRedirect,
  onBackToLogin,
  onBackToCatalog,
}: AuthCallbackPageProps) {
  const { t } = useTranslation('auth');
  const { readiness, refreshAuth } = useAuth();
  const [phase, setPhase] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorCode, setErrorCode] = useState<AuthCallbackErrorCode | null>(null);
  const initialParamsRef = useRef<ReturnType<typeof parseAuthCallbackParams> | null>(null);

  if (initialParamsRef.current === null) {
    initialParamsRef.current = parseAuthCallbackParams();
  }

  useEffect(() => {
    let active = true;
    const params = initialParamsRef.current ?? parseAuthCallbackParams();

    // Immediately remove auth code and OAuth error parameters from the browser address bar.
    scrubAuthCallbackUrl();

    if (!readiness.ready) {
      setErrorCode('config-unavailable');
      setPhase('error');
      return;
    }

    const paramError = classifyCallbackParamsError(params);
    if (paramError) {
      setErrorCode(paramError);
      setPhase('error');
      return;
    }

    const client = getSupabaseClient();
    if (!client || !params.code) {
      setErrorCode('config-unavailable');
      setPhase('error');
      return;
    }

    exchangePkceCodeOnce(client, params.code)
      .then(async (outcome) => {
        if (!active) return;
        if (!outcome.ok) {
          setErrorCode(outcome.errorCode);
          setPhase('error');
          return;
        }

        await refreshAuth();
        if (!active) return;
        setPhase('success');
        onSuccessRedirect();
      })
      .catch(() => {
        if (!active) return;
        setErrorCode('exchange-failed');
        setPhase('error');
      });

    return () => {
      active = false;
    };
  }, [onSuccessRedirect, readiness.ready, refreshAuth]);

  if (phase === 'verifying') {
    return (
      <AuthShell
        title={t('callback.verifyingTitle')}
        subtitle={t('callback.verifyingBody')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-[#8E7342]" aria-hidden="true" />
        </div>
      </AuthShell>
    );
  }

  if (phase === 'success') {
    return (
      <AuthShell
        title={t('callback.successTitle')}
        subtitle={t('callback.successBody')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#CBE0D2] bg-[#EEF7F1] text-[#2F7D4E]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      </AuthShell>
    );
  }

  const resolvedCode: AuthCallbackErrorCode = errorCode ?? 'exchange-failed';

  return (
    <AuthShell
      title={t(`callback.errors.${resolvedCode}.title`)}
      subtitle={t(`callback.errors.${resolvedCode}.description`)}
      onBackToCatalog={onBackToCatalog}
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#E5D7BF] bg-[#FAF4E8] text-[#8E6A2C]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onBackToLogin}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
          >
            {t('callback.backToLogin')}
          </button>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513]"
          >
            {t('common.goHome')}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
