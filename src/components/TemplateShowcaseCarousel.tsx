import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getLocalizedTemplateMeta } from '../i18n/catalogLabels';
import { LOCALE_META, type UiLocale } from '../routing/locales';
import { TEMPLATES, type TemplateId } from '../types/invitation';

export function getCircularCarouselOffset(
  idx: number,
  activeIndex: number,
  total: number
): number {
  let diff = idx - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function computeCarouselCardGeometry(
  offset: number,
  isRtl: boolean
): {
  translateX: number;
  translateY: number;
  translateZ: number;
  rotateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
} {
  const abs = Math.abs(offset);
  const dirSign = isRtl ? -1 : 1;
  const stepX = abs === 1 ? 152 : abs === 2 ? 140 : 126;
  const translateX = abs === 0 ? 0 : offset * stepX * dirSign;
  const translateY = abs === 0 ? -6 : abs === 1 ? 6 : abs === 2 ? 18 : 30;
  const translateZ = -abs * 45;
  const signedOffset = offset * dirSign;
  const rotateY =
    signedOffset === 0
      ? 0
      : signedOffset > 0
        ? -Math.min(22, abs * 9)
        : Math.min(22, abs * 9);
  const scale = abs === 0 ? 1 : abs === 1 ? 0.85 : abs === 2 ? 0.72 : 0.6;
  const opacity = abs === 0 ? 1 : abs === 1 ? 0.96 : abs === 2 ? 0.86 : 0.68;
  const zIndex = 10 - abs;
  return { translateX, translateY, translateZ, rotateY, scale, opacity, zIndex };
}

interface TemplateShowcaseCarouselProps {
  onSelectTemplate: (templateId: TemplateId) => void;
}

const SHOWCASE_IDS: TemplateId[] = [
  'cream-butterfly',
  'bosphorus-cinema-wedding',
  'eucalyptus-envelope',
  'custom-monogram-envelope',
  'silk-ribbon-letter',
  'villa-candlelight-wedding',
  'custom-cinema-shimmer',
];

const ORB_SPECS = [
  { left: '8%', top: '22%', size: 8, delay: '0s', duration: '7s' },
  { left: '19%', top: '76%', size: 6, delay: '1.2s', duration: '8.5s' },
  { left: '31%', top: '14%', size: 10, delay: '0.6s', duration: '9s' },
  { left: '47%', top: '84%', size: 7, delay: '2.1s', duration: '7.8s' },
  { left: '62%', top: '16%', size: 9, delay: '1.6s', duration: '8.2s' },
  { left: '74%', top: '70%', size: 6, delay: '0.4s', duration: '7.4s' },
  { left: '86%', top: '24%', size: 10, delay: '2.6s', duration: '9.4s' },
  { left: '92%', top: '62%', size: 7, delay: '1.1s', duration: '8s' },
];

export function TemplateShowcaseCarousel({
  onSelectTemplate,
}: TemplateShowcaseCarouselProps) {
  const { t, i18n } = useTranslation('catalog');
  const isRtl = (LOCALE_META[i18n.language as UiLocale]?.dir ?? 'ltr') === 'rtl';
  const dirSign = isRtl ? -1 : 1;

  const showcaseTemplates = useMemo(() => {
    const map = new Map(TEMPLATES.map((t) => [t.id, t]));
    return SHOWCASE_IDS.map((id) => map.get(id)).filter(
      (t): t is (typeof TEMPLATES)[number] => Boolean(t)
    );
  }, []);

  const total = showcaseTemplates.length;
  const [activeIndex, setActiveIndex] = useState(Math.floor(total / 2));
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (isPaused || total <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 3600);
    return () => window.clearInterval(id);
  }, [isPaused, total]);

  const stepPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const stepNext = () => setActiveIndex((prev) => (prev + 1) % total);

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    setIsPaused(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    setIsPaused(false);
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    const endX = e.changedTouches[0]?.clientX;
    if (startX === null || endX === undefined) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 40) return;
    if (deltaX * dirSign < 0) stepNext();
    else stepPrev();
  };

  const handleCarouselKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (isRtl) stepPrev();
      else stepNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (isRtl) stepNext();
      else stepPrev();
    }
  };

  const activeTemplate = showcaseTemplates[activeIndex] ?? showcaseTemplates[0];
  const activeTemplateMeta = activeTemplate
    ? getLocalizedTemplateMeta(t, activeTemplate)
    : null;

  return (
    <section
      aria-labelledby="tasarim-vitrini-baslik"
      className="relative overflow-hidden border-t border-[#E6DDD0] bg-[linear-gradient(180deg,#FAF8F4_0%,#F3EAE0_36%,#ECE0D1_72%,#EFE8DD_100%)] py-14 sm:py-20"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Soft warm atmospheric glow behind center cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[340px] -translate-y-1/2 bg-[radial-gradient(ellipse_62%_55%_at_50%_50%,rgba(197,165,106,0.22),rgba(232,208,190,0.18)_45%,transparent_76%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-[#E8D7C0]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-1/4 h-72 w-72 rounded-full bg-[#DEC9B2]/40 blur-3xl"
      />

      {/* Floating luminous pearl/champagne orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {ORB_SPECS.map((orb, i) => (
          <span
            key={i}
            className="animate-showcase-orb absolute rounded-full bg-white/80 shadow-[0_0_16px_rgba(255,248,230,0.95)]"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              animationDelay: orb.delay,
              animationDuration: orb.duration,
            }}
          />
        ))}
      </div>

      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-xl text-center">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('showcase.eyebrow')}</span>
          </p>
          <h2
            id="tasarim-vitrini-baslik"
            className="mt-2 font-serif text-3xl font-medium leading-tight text-[#1A1613] sm:text-[40px]"
          >
            {t('showcase.title')}
          </h2>
          <p className="mt-2.5 text-xs leading-relaxed text-[#675D51] sm:text-[13.5px]">
            {t('showcase.description')}
          </p>
        </div>

        {/* 3D Perspective Fan Stage */}
        <div
          onKeyDown={handleCarouselKeyDown}
          className="relative mx-auto mt-10 flex h-[340px] w-full max-w-[1260px] items-center justify-center sm:mt-12 sm:h-[400px] lg:h-[440px]"
        >
          {/* Subtle Floating Feature Badge Start (Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute start-2 top-1/2 z-20 hidden -translate-y-1/2 rounded-2xl border border-[#E6DAC8] bg-white/88 px-3.5 py-3 shadow-[0_18px_40px_-24px_rgba(26,22,19,0.28)] backdrop-blur-md xl:block animate-showcase-float-slow"
          >
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8E7342] uppercase">
              {t('showcase.badgeLeft.eyebrow')}
            </p>
            <div className="mt-2 space-y-1.5 text-[11px] text-[#3A342D]">
              <div className="flex items-center justify-between gap-4">
                <span>{t('showcase.badgeLeft.photo')}</span>
                <span className="rounded-full bg-[#EFE6D8] px-2 py-0.5 text-[9px] font-semibold text-[#7A5E2E]">
                  {t('showcase.badgeLeft.photoStatus')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>{t('showcase.badgeLeft.music')}</span>
                <span className="rounded-full bg-[#E6EFE7] px-2 py-0.5 text-[9px] font-semibold text-[#2E5E3E]">
                  {t('showcase.badgeLeft.musicStatus')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>{t('showcase.badgeLeft.monogram')}</span>
                <span className="rounded-full bg-[#EFE6D8] px-2 py-0.5 text-[9px] font-semibold text-[#7A5E2E]">
                  {t('showcase.badgeLeft.monogramStatus')}
                </span>
              </div>
            </div>
          </div>

          {/* Subtle Floating Countdown Preview End (Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute end-2 top-1/2 z-20 hidden w-[166px] -translate-y-1/2 rounded-2xl border border-[#3B332A]/60 bg-[#231E19]/92 px-3.5 py-4 text-[#FAF5EB] shadow-[0_22px_46px_-22px_rgba(23,21,19,0.5)] backdrop-blur-md xl:block animate-showcase-float-delayed"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#DFC48D]">
              <Clock className="h-3.5 w-3.5" />
              <span>{t('showcase.badgeRight.title')}</span>
            </div>
            <p className="mt-2 text-[10.5px] leading-snug text-[#D8CFC1]">
              {t('showcase.badgeRight.description')}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-white/12 pt-3 text-center">
              <div>
                <span className="block font-serif text-base font-medium leading-none text-[#FAF5EB]">
                  42
                </span>
                <span className="mt-1 block text-[8.5px] tracking-[0.1em] text-[#B8AB99]">
                  {t('showcase.badgeRight.days')}
                </span>
              </div>
              <div>
                <span className="block font-serif text-base font-medium leading-none text-[#FAF5EB]">
                  14
                </span>
                <span className="mt-1 block text-[8.5px] tracking-[0.1em] text-[#B8AB99]">
                  {t('showcase.badgeRight.hours')}
                </span>
              </div>
              <div>
                <span className="block font-serif text-base font-medium leading-none text-[#FAF5EB]">
                  28
                </span>
                <span className="mt-1 block text-[8.5px] tracking-[0.1em] text-[#B8AB99]">
                  {t('showcase.badgeRight.minutes')}
                </span>
              </div>
            </div>
          </div>

          {/* Curved 3D Cards */}
          <div className="relative flex h-full w-full items-center justify-center perspective-1200">
            {showcaseTemplates.map((tpl, idx) => {
              const offset = getCircularCarouselOffset(idx, activeIndex, total);
              const abs = Math.abs(offset);
              const isVisible = abs <= 3;
              if (!isVisible) return null;

              const isCenter = offset === 0;
              const tplMeta = getLocalizedTemplateMeta(t, tpl);
              const {
                translateX,
                translateY,
                translateZ,
                rotateY,
                scale,
                opacity,
                zIndex,
              } = computeCarouselCardGeometry(offset, isRtl);

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      onSelectTemplate(tpl.id);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={
                    isCenter
                      ? t('showcase.editCardAria', { name: tplMeta.name })
                      : t('showcase.focusCardAria', { name: tplMeta.name })
                  }
                  className={`group absolute flex w-[184px] flex-col overflow-hidden rounded-[22px] border text-start transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8E7342] sm:w-[218px] lg:w-[240px] ${
                    isCenter
                      ? 'border-[#C9B38A] bg-white shadow-[0_32px_68px_-24px_rgba(38,28,16,0.42)]'
                      : 'border-white/75 bg-white/90 shadow-[0_24px_48px_-26px_rgba(38,28,16,0.32)] hover:border-[#C9B38A]'
                  } ${abs >= 3 ? 'hidden md:flex' : abs >= 2 ? 'hidden sm:flex' : 'flex'}`}
                  style={{
                    transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    transformOrigin: 'center center',
                  }}
                >
                  <div className="relative aspect-[3/4.2] w-full overflow-hidden bg-[#ECE3D6]">
                    <img
                      src={tpl.thumbnail}
                      alt={tplMeta.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      style={{
                        objectPosition: tpl.thumbnailPosition ?? 'center center',
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1A140F]/82 via-[#1A140F]/30 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#FAF5EB]">
                      <p className="text-[10px] font-medium tracking-[0.12em] text-[#E6CF9E] uppercase">
                        {tplMeta.categoryLabel}
                      </p>
                      <p className="mt-0.5 truncate font-serif text-[18px] font-medium leading-tight">
                        {tplMeta.name}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Controls + Active Template CTA */}
        <div className="mt-6 flex flex-col items-center gap-4 sm:mt-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={stepPrev}
              aria-label={t('showcase.previous')}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4C8B6] bg-[#FAF8F4]/90 text-[#1A1613] shadow-xs transition-colors hover:border-[#8E7342] hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>

            <div className="flex items-center gap-1.5">
              {showcaseTemplates.map((tpl, idx) => {
                const active = idx === activeIndex;
                const dotMeta = getLocalizedTemplateMeta(t, tpl);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={t('showcase.showSlideAria', { name: dotMeta.name })}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-6 bg-[#8E7342]'
                        : 'w-1.5 bg-[#C9BCA9] hover:bg-[#8E7342]/60'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={stepNext}
              aria-label={t('showcase.next')}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4C8B6] bg-[#FAF8F4]/90 text-[#1A1613] shadow-xs transition-colors hover:border-[#8E7342] hover:bg-white"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>

          {activeTemplate && activeTemplateMeta && (
            <button
              type="button"
              onClick={() => onSelectTemplate(activeTemplate.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#171513] px-5 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#2F2A24]"
            >
              <span>{t('showcase.editCta', { name: activeTemplateMeta.name })}</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#DFC48D] rtl:rotate-180" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
