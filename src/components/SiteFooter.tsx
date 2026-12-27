import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  Clock,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { EVENT_CATEGORIES, type EventCategory, type TemplateId } from '../types/invitation';
import { getLocalizedCategoryLabel } from '../i18n/catalogLabels';
import { TemplateShowcaseCarousel } from './TemplateShowcaseCarousel';
import { renderBidiText } from '../utils/bidi';

type InfoModalId = 'about' | 'privacy' | 'kvkk' | 'terms';

interface SiteFooterProps {
  onSelectCategory: (cat: EventCategory) => void;
  onSelectTemplate?: (templateId: TemplateId) => void;
}

const PHONE_DISPLAY = '+90 541 283 18 74';
const PHONE_HREF = 'tel:+905412831874';
const WHATSAPP_NUMBER = '905412831874';
const ADDRESS_DISPLAY = 'Edremit / Balıkesir';

const FEATURE_ITEMS = [
  { key: 'cinematic', icon: Sparkles },
  { key: 'countdown', icon: Clock },
  { key: 'maps', icon: MapPin },
  { key: 'studio', icon: Music },
  { key: 'sharing', icon: Share2 },
  { key: 'custom', icon: MessageCircle },
] as const;

const HOW_IT_WORKS_STEPS = [
  { step: '01', key: 'select' },
  { step: '02', key: 'customize' },
  { step: '03', key: 'share' },
] as const;

const FAQ_KEYS = [
  'prepare',
  'noApp',
  'onlineSales',
  'customPhoto',
  'customize',
  'directions',
] as const;

const MODAL_PARAGRAPH_KEYS = ['p1', 'p2', 'p3'] as const;

export function SiteFooter({ onSelectCategory, onSelectTemplate }: SiteFooterProps) {
  const { t } = useTranslation('footer');
  const { t: tCommon } = useTranslation('common');
  const { t: tCatalog } = useTranslation('catalog');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activeInfoModal, setActiveInfoModal] = useState<InfoModalId | null>(null);

  useEffect(() => {
    if (!activeInfoModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveInfoModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeInfoModal]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const whatsappUrl =
    `https://wa.me/${WHATSAPP_NUMBER}?text=` +
    encodeURIComponent(t('contact.whatsappMessage'));

  const modalData = activeInfoModal
    ? {
        title: t(`modals.${activeInfoModal}.title`),
        subtitle: t(`modals.${activeInfoModal}.subtitle`),
        paragraphs: MODAL_PARAGRAPH_KEYS.map((pKey) =>
          t(`modals.${activeInfoModal}.paragraphs.${pKey}`)
        ),
      }
    : null;

  return (
    <div className="mt-12 w-full sm:mt-16">
      {/* Section 0: Davetello-Style Öne Çıkan Özellikler Showcase */}
      <section
        id="ozellikler"
        aria-labelledby="ozellikler-baslik"
        className="border-t border-[#EAE3D8] bg-white"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
              {renderBidiText(t('features.eyebrow'))}
            </p>
            <h2
              id="ozellikler-baslik"
              className="mt-2 font-serif text-3xl font-medium leading-tight text-[#1A1613] sm:text-[40px]"
            >
              {t('features.title')}
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-[#675E53] sm:text-[13.5px]">
              {t('features.subtitle')}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {FEATURE_ITEMS.map(({ key, icon: Icon }) => (
              <div
                key={key}
                className="flex flex-col rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-6 transition-all duration-300 hover:border-[#D4C5AA] hover:bg-white hover:shadow-[0_16px_36px_-26px_rgba(26,22,19,0.22)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5DAC6] bg-white text-[#8E7342] shadow-xs">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-4 font-serif text-[22px] font-medium leading-snug text-[#1A1613]">
                  {t(`features.items.${key}.title`)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#635A4F] sm:text-[12.5px]">
                  {renderBidiText(t(`features.items.${key}.description`))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 1: Nasıl Çalışır? */}
      <section
        id="nasil-calisir"
        aria-labelledby="nasil-calisir-baslik"
        className="border-t border-[#E4DFD7] bg-[#FBF9F5]"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
              {t('howItWorks.eyebrow')}
            </p>
            <h2
              id="nasil-calisir-baslik"
              className="mt-2 font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[38px]"
            >
              {t('howItWorks.title')}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
            {HOW_IT_WORKS_STEPS.map(({ step, key }) => (
              <div
                key={step}
                className="flex flex-col rounded-2xl border border-[#E6E0D6] bg-white p-6 shadow-[0_14px_34px_-28px_rgba(23,21,19,0.22)] transition-transform duration-300 hover:-translate-y-0.5"
              >
                <span className="font-serif text-3xl font-medium leading-none text-[#B4945B]">
                  <bdi dir="ltr">{step}</bdi>
                </span>
                <h3 className="mt-4 font-serif text-2xl font-medium text-[#171513]">
                  {t(`howItWorks.steps.${key}.title`)}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#625A50] sm:text-[13px]">
                  {renderBidiText(t(`howItWorks.steps.${key}.description`))}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Sıkça Sorulan Sorular (SSS) */}
      <section
        id="sss"
        aria-labelledby="sss-baslik"
        className="border-t border-[#E4DFD7] bg-[#F5F1EB]"
      >
        <div className="mx-auto max-w-[920px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="text-center">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
              {t('faq.eyebrow')}
            </p>
            <h2
              id="sss-baslik"
              className="mt-2 font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[38px]"
            >
              {t('faq.title')}
            </h2>
          </div>

          <div className="mt-9 divide-y divide-[#E2DBD0] overflow-hidden rounded-2xl border border-[#E2DBD0] bg-white shadow-[0_14px_34px_-28px_rgba(23,21,19,0.18)]">
            {FAQ_KEYS.map((faqKey, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faqKey}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-[#FAF8F4] sm:px-6"
                  >
                    <span className="text-[13.5px] font-medium text-[#171513] sm:text-sm">
                      {t(`faq.items.${faqKey}.q`)}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#8E7342] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 text-xs leading-relaxed text-[#625A50] sm:px-6 sm:text-[13px] animate-fade-in-soft">
                      {t(`faq.items.${faqKey}.a`)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2.5: Animated 3D Template Showcase (matches warm ivory/champagne palette) */}
      {onSelectTemplate && (
        <TemplateShowcaseCarousel onSelectTemplate={onSelectTemplate} />
      )}

      {/* Section 3: Main Warm Editorial Footer (harmonized with site ivory/linen palette) */}
      <footer
        id="iletisim"
        className="border-t border-[#DCD1C0] bg-[linear-gradient(180deg,#EFE8DD_0%,#E8DED0_100%)] pb-[env(safe-area-inset-bottom)] text-[#1A1613]"
      >
        <div className="mx-auto max-w-[1360px] px-5 pt-14 pb-10 sm:px-6 sm:pt-16 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <div className="inline-flex items-center gap-2">
                <span className="font-serif text-[32px] font-medium leading-none tracking-[0.04em] text-[#171513]">
                  <bdi dir="ltr">{tCommon('brand')}</bdi>
                </span>
              </div>
              <div className="mt-3 h-px w-12 bg-[#8E7342]/75" />
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#5B5247] sm:text-[13px]">
                {t('brand.description')}
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#171513] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#2E2822]"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-[#DFC48D]" />
                <span>{t('contact.whatsappButton')}</span>
              </a>
            </div>

            {/* Categories Column */}
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
                {t('columns.collections')}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {EVENT_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                    >
                      {getLocalizedCategoryLabel(tCatalog, cat.id)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Links & Legal Column (No e-commerce/sales contracts) */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
                {t('columns.info')}
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('nasil-calisir')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {t('nav.howItWorks')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('sss')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {t('nav.faq')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('about')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {t('nav.about')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('kvkk')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {renderBidiText(t('nav.kvkk'))}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('privacy')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {t('nav.privacy')}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('terms')}
                    className="text-start text-xs text-[#4F463C] transition-colors hover:text-[#171513]"
                  >
                    {t('nav.terms')}
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact Column */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#8E7342] uppercase">
                {t('columns.contact')}
              </h3>
              <ul className="mt-4 space-y-3.5 text-xs text-[#4F463C]">
                <li>
                  <a
                    href={PHONE_HREF}
                    className="group flex items-start gap-2.5 transition-colors hover:text-[#171513]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D7C9B4] bg-[#FAF8F4] text-[#8E7342]">
                      <Phone className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      <span className="block font-medium text-[#171513] group-hover:text-[#8E7342] tabular-nums">
                        <bdi dir="ltr">{PHONE_DISPLAY}</bdi>
                      </span>
                      <span className="text-[11px] text-[#726759]">{t('contact.phoneLabel')}</span>
                    </span>
                  </a>
                </li>

                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-2.5 transition-colors hover:text-[#171513]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D7C9B4] bg-[#FAF8F4] text-[#8E7342]">
                      <MessageCircle className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      <span className="block font-medium text-[#171513] group-hover:text-[#8E7342] tabular-nums">
                        <bdi dir="ltr">{PHONE_DISPLAY}</bdi>
                      </span>
                      <span className="text-[11px] text-[#726759]">{t('contact.whatsappLabel')}</span>
                    </span>
                  </a>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D7C9B4] bg-[#FAF8F4] text-[#8E7342]">
                    <MapPin className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    <span className="block font-medium text-[#171513]">
                      <bdi dir="ltr">{ADDRESS_DISPLAY}</bdi>
                    </span>
                    <span className="text-[11px] text-[#726759]">{t('contact.country')}</span>
                  </span>
                </li>
              </ul>

              <p className="mt-4 inline-flex items-start gap-2 rounded-xl border border-[#D9CDBA] bg-[#FAF8F4]/85 px-3 py-2.5 text-[11px] leading-relaxed text-[#5D5348]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8E7342]" />
                <span>{t('contact.notice')}</span>
              </p>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#D6C9B7] pt-6 text-[11px] text-[#6C6154] sm:flex-row">
            <p className="text-center sm:text-start">
              {renderBidiText(
                t('contact.copyright', {
                  year: new Date().getFullYear(),
                  address: ADDRESS_DISPLAY,
                })
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setActiveInfoModal('about')}
                className="transition-colors hover:text-[#171513]"
              >
                {t('links.about')}
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('kvkk')}
                className="transition-colors hover:text-[#171513]"
              >
                {t('links.kvkk')}
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('privacy')}
                className="transition-colors hover:text-[#171513]"
              >
                {t('links.privacy')}
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('terms')}
                className="transition-colors hover:text-[#171513]"
              >
                {t('links.terms')}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Readable Info & Legal Sheet Modal */}
      {modalData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalData.title}
          className="fixed inset-0 z-[72] flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setActiveInfoModal(null)}
        >
          <div
            className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#E2DBD0] bg-[#FAF8F4] text-[#171513] shadow-2xl animate-fade-in-soft sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E1D7] px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-serif text-2xl font-medium leading-tight text-[#171513]">
                  {renderBidiText(modalData.title)}
                </h2>
                <p className="mt-0.5 text-xs text-[#7D7466]">{renderBidiText(modalData.subtitle)}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                aria-label={tCommon('actions.close')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFD8CC] bg-white text-[#171513] transition-colors hover:bg-[#F2EDE5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="preview-scroll flex-1 space-y-3.5 overflow-y-auto px-5 py-5 text-[13px] leading-relaxed text-[#433D35] sm:px-6">
              {modalData.paragraphs.map((text, idx) => (
                <p key={idx}>{renderBidiText(text)}</p>
              ))}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E7E1D7] pt-4 text-xs text-[#6B6358]">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#171513] px-4 font-medium text-[#FAF7F2] transition-colors hover:bg-[#312C27]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#DFC48D]" />
                  <bdi dir="ltr">{PHONE_DISPLAY}</bdi>
                </a>
                <span className="inline-flex items-center gap-1 px-2 text-[#6B6358]">
                  <MapPin className="h-3.5 w-3.5 text-[#8E7342]" />
                  <bdi dir="ltr">{ADDRESS_DISPLAY}</bdi>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
