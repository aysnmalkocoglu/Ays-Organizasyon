import { useTranslation } from 'react-i18next';
import { AuthShell } from './AuthShell';

interface AuthResetPasswordPlaceholderPageProps {
  onBackToLogin: () => void;
  onBackToCatalog: () => void;
}

export function AuthResetPasswordPlaceholderPage({
  onBackToLogin,
  onBackToCatalog,
}: AuthResetPasswordPlaceholderPageProps) {
  const { t } = useTranslation('auth');

  return (
    <AuthShell
      title={t('resetPassword.title')}
      subtitle={t('resetPassword.description')}
      onBackToCatalog={onBackToCatalog}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row">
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
          {t('nav.backToCatalog')}
        </button>
      </div>
    </AuthShell>
  );
}
