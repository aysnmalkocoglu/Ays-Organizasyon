import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth, type AuthActionErrorCode } from '../../auth/AuthContext';
import { validateEmailAddress } from '../../auth/validation';
import { AuthShell } from './AuthShell';

interface AuthLoginPageProps {
  onGoToSignup: () => void;
  onGoToAccount: () => void;
  onBackToCatalog: () => void;
}

export function AuthLoginPage({
  onGoToSignup,
  onGoToAccount,
  onBackToCatalog,
}: AuthLoginPageProps) {
  const { t } = useTranslation('auth');
  const { status, readiness, signInWithEmail, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [errorCode, setErrorCode] = useState<AuthActionErrorCode | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorCode(null);

    if (!readiness.ready) {
      setErrorCode('config-unavailable');
      return;
    }

    if (!validateEmailAddress(email)) {
      setErrorCode('invalid-email');
      return;
    }

    if (!password) {
      setErrorCode('invalid-credentials');
      return;
    }

    setSubmitting(true);
    const result = await signInWithEmail(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setErrorCode(result.errorCode);
      return;
    }

    onGoToAccount();
  };

  const handleGoogleSignIn = async () => {
    setErrorCode(null);
    if (!readiness.ready) {
      setErrorCode('config-unavailable');
      return;
    }

    setGooglePending(true);
    const result = await signInWithGoogle();
    if (!result.ok) {
      setGooglePending(false);
      setErrorCode(result.errorCode);
    }
  };

  if (status === 'authenticated') {
    return (
      <AuthShell
        title={t('login.alreadySignedInTitle')}
        subtitle={t('login.alreadySignedInBody')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#CBE0D2] bg-[#EEF7F1] text-[#2F7D4E]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onGoToAccount}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
            >
              {t('login.goToAccount')}
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513]"
            >
              {t('nav.backToCatalog')}
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      onBackToCatalog={onBackToCatalog}
    >
      {!readiness.ready && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#D8B98A]/80 bg-[#FDF7EC] px-3.5 py-3 text-xs text-[#6E4F1D]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E24]" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t('configUnavailable.title')}</p>
            <p className="mt-1 leading-relaxed">{t('configUnavailable.description')}</p>
          </div>
        </div>
      )}

      {errorCode && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[#E5C6C9] bg-[#FDF3F4] px-3.5 py-2.5 text-xs leading-relaxed text-[#8B2B33]"
        >
          {t(`errors.${errorCode}`)}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="auth-login-email"
            className="mb-1.5 block text-xs font-medium text-[#3A352E]"
          >
            {t('common.emailLabel')}
          </label>
          <input
            id="auth-login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            dir="ltr"
            required
            disabled={!readiness.ready || submitting || googlePending}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('common.emailPlaceholder')}
            className="w-full rounded-xl border border-[#DDD7CD] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#171513] outline-none transition-colors placeholder:text-[#9D9589] focus:border-[#8E7342] focus:bg-white disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="auth-login-password"
            className="mb-1.5 block text-xs font-medium text-[#3A352E]"
          >
            {t('common.passwordLabel')}
          </label>
          <div className="relative">
            <input
              id="auth-login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              disabled={!readiness.ready || submitting || googlePending}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('common.passwordPlaceholder')}
              className="w-full rounded-xl border border-[#DDD7CD] bg-[#FCFBF8] py-2.5 ps-3.5 pe-11 text-sm text-[#171513] outline-none transition-colors placeholder:text-[#9D9589] focus:border-[#8E7342] focus:bg-white disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
              className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-[#787065] transition-colors hover:text-[#171513]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={!readiness.ready || submitting || googlePending}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29] disabled:opacity-55"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? t('common.processing') : t('login.submit')}</span>
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E8E2D8]" />
        <span className="text-[11px] font-medium text-[#8B8276]">{t('common.orDivider')}</span>
        <div className="h-px flex-1 bg-[#E8E2D8]" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={!readiness.ready || submitting || googlePending}
        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-sm font-medium text-[#171513] transition-colors hover:border-[#171513] hover:bg-[#FAF8F4] disabled:opacity-55"
      >
        {googlePending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.1A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.3 14.29A7.2 7.2 0 0 1 4.92 12c0-.79.14-1.56.38-2.29v-3.1H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.39l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.1c.94-2.83 3.58-4.94 6.7-4.94Z"
            />
          </svg>
        )}
        <span>
          {googlePending ? t('common.redirectingGoogle') : t('common.continueWithGoogle')}
        </span>
      </button>

      <p className="mt-6 text-center text-xs text-[#6B665D]">
        {t('login.noAccountPrompt')}{' '}
        <button
          type="button"
          onClick={onGoToSignup}
          className="font-semibold text-[#171513] underline underline-offset-4 transition-opacity hover:opacity-75"
        >
          {t('login.goToSignup')}
        </button>
      </p>
    </AuthShell>
  );
}
