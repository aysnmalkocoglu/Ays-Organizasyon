import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth, type AuthActionErrorCode } from '../../auth/AuthContext';
import {
  passwordsMatch,
  validateEmailAddress,
  validatePasswordRules,
} from '../../auth/validation';
import { AuthShell } from './AuthShell';

interface AuthSignupPageProps {
  onGoToLogin: () => void;
  onBackToCatalog: () => void;
}

export function AuthSignupPage({ onGoToLogin, onBackToCatalog }: AuthSignupPageProps) {
  const { t } = useTranslation('auth');
  const { readiness, signUpWithEmail } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localErrorKey, setLocalErrorKey] = useState<string | null>(null);
  const [actionErrorCode, setActionErrorCode] = useState<AuthActionErrorCode | null>(null);
  const [confirmationRequested, setConfirmationRequested] = useState(false);

  const passwordRules = useMemo(() => validatePasswordRules(password), [password]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalErrorKey(null);
    setActionErrorCode(null);

    if (!readiness.ready) {
      setActionErrorCode('config-unavailable');
      return;
    }

    if (!validateEmailAddress(email)) {
      setLocalErrorKey('validation.invalidEmail');
      return;
    }

    if (!passwordRules.valid) {
      setLocalErrorKey('validation.weakPassword');
      return;
    }

    if (!passwordsMatch(password, confirmPassword)) {
      setLocalErrorKey('validation.passwordsMismatch');
      return;
    }

    setSubmitting(true);
    const result = await signUpWithEmail(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setActionErrorCode(result.errorCode);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    setConfirmationRequested(true);
  };

  if (confirmationRequested) {
    return (
      <AuthShell
        title={t('signup.confirmationTitle')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5D7BF] bg-[#FAF4E8] text-[#8E6A2C]">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#3A352E]">
            {t('signup.confirmationBody')}
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-[#6B665D]">
            {t('signup.confirmationHint')}
          </p>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onGoToLogin}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
            >
              {t('signup.goToLoginAction')}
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
      title={t('signup.title')}
      subtitle={t('signup.subtitle')}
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

      {(localErrorKey || actionErrorCode) && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[#E5C6C9] bg-[#FDF3F4] px-3.5 py-2.5 text-xs leading-relaxed text-[#8B2B33]"
        >
          {localErrorKey ? t(localErrorKey) : t(`errors.${actionErrorCode}`)}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="auth-signup-email"
            className="mb-1.5 block text-xs font-medium text-[#3A352E]"
          >
            {t('common.emailLabel')}
          </label>
          <input
            id="auth-signup-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            dir="ltr"
            required
            disabled={!readiness.ready || submitting}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('common.emailPlaceholder')}
            className="w-full rounded-xl border border-[#DDD7CD] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#171513] outline-none transition-colors placeholder:text-[#9D9589] focus:border-[#8E7342] focus:bg-white disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="auth-signup-password"
            className="mb-1.5 block text-xs font-medium text-[#3A352E]"
          >
            {t('common.passwordLabel')}
          </label>
          <div className="relative">
            <input
              id="auth-signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              disabled={!readiness.ready || submitting}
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

          <div className="mt-2.5 rounded-xl border border-[#ECE6DC] bg-[#FCFBF8] px-3 py-2.5">
            <p className="text-[11px] font-medium text-[#5E574D]">
              {t('passwordRules.heading')}
            </p>
            <ul className="mt-1.5 space-y-1 text-[11px]">
              <PasswordRuleItem
                satisfied={passwordRules.hasMinLength}
                label={t('passwordRules.minLength')}
              />
              <PasswordRuleItem
                satisfied={passwordRules.hasLetter}
                label={t('passwordRules.hasLetter')}
              />
              <PasswordRuleItem
                satisfied={passwordRules.hasDigit}
                label={t('passwordRules.hasDigit')}
              />
            </ul>
          </div>
        </div>

        <div>
          <label
            htmlFor="auth-signup-confirm-password"
            className="mb-1.5 block text-xs font-medium text-[#3A352E]"
          >
            {t('common.confirmPasswordLabel')}
          </label>
          <div className="relative">
            <input
              id="auth-signup-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              disabled={!readiness.ready || submitting}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t('common.confirmPasswordPlaceholder')}
              className="w-full rounded-xl border border-[#DDD7CD] bg-[#FCFBF8] py-2.5 ps-3.5 pe-11 text-sm text-[#171513] outline-none transition-colors placeholder:text-[#9D9589] focus:border-[#8E7342] focus:bg-white disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? t('common.hidePassword') : t('common.showPassword')
              }
              className="absolute inset-y-0 end-0 flex w-10 items-center justify-center text-[#787065] transition-colors hover:text-[#171513]"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={!readiness.ready || submitting}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29] disabled:opacity-55"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? t('common.processing') : t('signup.submit')}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#6B665D]">
        {t('signup.hasAccountPrompt')}{' '}
        <button
          type="button"
          onClick={onGoToLogin}
          className="font-semibold text-[#171513] underline underline-offset-4 transition-opacity hover:opacity-75"
        >
          {t('signup.goToLogin')}
        </button>
      </p>
    </AuthShell>
  );
}

function PasswordRuleItem({ satisfied, label }: { satisfied: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-1.5 ${
        satisfied ? 'font-medium text-[#2F7D4E]' : 'text-[#787065]'
      }`}
    >
      <span
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
          satisfied
            ? 'border-[#2F7D4E] bg-[#EEF7F1] text-[#2F7D4E]'
            : 'border-[#CFC8BC] bg-white'
        }`}
      >
        {satisfied && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
      </span>
      <span>{label}</span>
    </li>
  );
}
