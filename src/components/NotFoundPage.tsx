import { ArrowLeft, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DEFAULT_LOCALE, type UiLocale } from '../routing/locales';
import { buildLocalePath } from '../routing/paths';
import { renderBidiText } from '../utils/bidi';

export type InvalidResourceInfo =
  | { kind: 'category'; slug: string }
  | { kind: 'template'; id: string }
  | { kind: 'template-generic' };

interface NotFoundPageProps {
  locale?: UiLocale | null;
  invalidLocaleCode?: string | null;
  invalidResource?: InvalidResourceInfo | null;
  invalidResourceLabel?: string | null;
}

export function NotFoundPage({
  locale,
  invalidLocaleCode,
  invalidResource,
  invalidResourceLabel,
}: NotFoundPageProps) {
  const { t } = useTranslation('common');
  const targetLocale = locale ?? DEFAULT_LOCALE;
  const homePath = buildLocalePath(targetLocale);

  const resolvedResourceLabel = invalidResource
    ? invalidResource.kind === 'category'
      ? t('notFound.invalidCategoryLabel', { slug: invalidResource.slug })
      : invalidResource.kind === 'template'
        ? t('notFound.invalidTemplateLabel', { id: invalidResource.id })
        : t('notFound.requestedTemplateLabel')
    : invalidResourceLabel;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#FAF8F4] text-[#1A1613]">
      <header className="sticky top-0 z-40 border-b border-[#EAE3D8]/90 bg-[#FAF8F4]/92 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-center px-4 sm:px-6 lg:px-10">
          <Link
            to={homePath}
            className="font-serif text-[26px] font-medium leading-none tracking-[0.04em] text-[#171513] transition-opacity hover:opacity-75 whitespace-nowrap sm:text-[28px]"
          >
            <bdi dir="ltr">{t('brand')}</bdi>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#DFD3C0] bg-[#F3EDE3] text-[#8E7342]">
          <Compass className="h-7 w-7 stroke-[1.5]" />
        </div>

        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8E7342] uppercase">
          {t('notFound.eyebrow')}
        </p>

        <h1 className="mt-3 font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-4xl">
          {t('notFound.title')}
        </h1>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#5E5448]">
          {renderBidiText(
            invalidLocaleCode
              ? t('notFound.invalidLocale', { code: invalidLocaleCode })
              : resolvedResourceLabel
                ? t('notFound.invalidResource', { label: resolvedResourceLabel })
                : t('notFound.description')
          )}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={homePath}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#171513] px-6 py-2.5 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#2E2822]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" />
            <span>{renderBidiText(t('notFound.backButton', { path: homePath }))}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
