import { useState } from 'react';
import { AlertTriangle, Loader2, LogOut, RefreshCw, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthContext';
import { AuthShell } from './AuthShell';

interface AccountPageProps {
  onGoToLogin: () => void;
  onGoToSignup: () => void;
  onBackToCatalog: () => void;
}

export function AccountPage({
  onGoToLogin,
  onGoToSignup,
  onBackToCatalog,
}: AccountPageProps) {
  const { t, i18n } = useTranslation('auth');
  const { status, user, profile, errorCode, signOut, refreshAuth } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    onBackToCatalog();
  };

  if (status === 'loading') {
    return (
      <AuthShell
        title={t('account.title')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center py-8">
          <Loader2 className="h-7 w-7 animate-spin text-[#8E7342]" aria-hidden="true" />
        </div>
      </AuthShell>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <AuthShell
        title={t('account.signedOutTitle')}
        subtitle={t('account.signedOutBody')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onGoToLogin}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
          >
            {t('nav.login')}
          </button>
          <button
            type="button"
            onClick={onGoToSignup}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513]"
          >
            {t('nav.signup')}
          </button>
        </div>
      </AuthShell>
    );
  }

  if (status === 'error' || !profile || !user) {
    const resolvedErr = errorCode ?? 'profile-load-failed';
    return (
      <AuthShell
        title={t('account.errorTitle')}
        onBackToCatalog={onBackToCatalog}
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#E5D7BF] bg-[#FAF4E8] text-[#8E6A2C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[#5E574D]">
            {t(`account.errors.${resolvedErr}`)}
          </p>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => void refreshAuth()}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{signingOut ? t('account.signingOut') : t('account.signOut')}</span>
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  const provider =
    typeof user.app_metadata?.provider === 'string' && user.app_metadata.provider === 'google'
      ? t('account.providerGoogle')
      : t('account.providerEmail');

  const formattedCreatedAt = profile.createdAt
    ? (() => {
        const dt = new Date(profile.createdAt);
        if (Number.isNaN(dt.getTime())) return null;
        try {
          return new Intl.DateTimeFormat(i18n.language || 'tr', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }).format(dt);
        } catch {
          return dt.toISOString().slice(0, 10);
        }
      })()
    : null;

  const displayEmail = profile.email ?? user.email ?? t('account.notSpecified');

  return (
    <AuthShell
      title={t('account.title')}
      subtitle={t('account.subtitle')}
      onBackToCatalog={onBackToCatalog}
    >
      <div className="flex flex-col items-center">
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={profile.fullName ?? displayEmail}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-full border border-[#E5DFD4] object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD4] bg-[#FAF6EE] text-[#8E7342]">
            <UserIcon className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </div>

      <dl className="mt-5 divide-y divide-[#ECE6DC] rounded-xl border border-[#ECE6DC] bg-[#FCFBF8] text-xs">
        <ProfileRow label={t('account.emailLabel')} value={displayEmail} ltr />
        {profile.fullName && <ProfileRow label={t('account.nameLabel')} value={profile.fullName} />}
        {profile.locale && <ProfileRow label={t('account.localeLabel')} value={profile.locale} />}
        <ProfileRow label={t('account.providerLabel')} value={provider} />
        {formattedCreatedAt && (
          <ProfileRow label={t('account.memberSinceLabel')} value={formattedCreatedAt} />
        )}
      </dl>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-[#787065]">
        {t('account.profileEditNote')}
      </p>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#D9D2C7] bg-white px-5 py-2.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513]"
        >
          {t('nav.backToCatalog')}
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29] disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{signingOut ? t('account.signingOut') : t('account.signOut')}</span>
        </button>
      </div>
    </AuthShell>
  );
}

function ProfileRow({
  label,
  value,
  ltr = false,
}: {
  label: string;
  value: string;
  ltr?: boolean;
}) {
  return (
    <div className="flex flex-col justify-between gap-1 px-4 py-3 sm:flex-row sm:items-center">
      <dt className="text-[#6B665D]">{label}</dt>
      <dd className="font-medium text-[#171513]" dir={ltr ? 'ltr' : undefined}>
        {value}
      </dd>
    </div>
  );
}
