import { ArrowDown, ArrowUpRight, Check, Play, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getLocalizedCategoryLabel,
  getLocalizedTemplateMeta,
} from '../i18n/catalogLabels';
import {
  getCatalogPreviewInvitationData,
  getInvitationDir,
  getLocalizedInvitationEventType,
} from '../i18n/invitation';
import type { UiLocale } from '../routing/locales';
import {
  EVENT_CATEGORIES,
  FONT_OPTIONS,
  formatCardSummary,
  TEMPLATES,
  type EventCategory,
  type InvitationData,
  type TemplateDefinition,
  type TemplateId,
} from '../types/invitation';
import { CountdownTimer } from './CountdownTimer';
import { InvitationCanvasBoundary, InvitationText } from './InvitationCanvasBoundary';

interface TemplateCatalogStripProps {
  activeCategory: EventCategory;
  activeTemplateId: TemplateId;
  selectedTemplateId: TemplateId | null;
  drafts: Record<TemplateId, InvitationData>;
  uiLocale?: UiLocale;
  committedDraftIds?: ReadonlySet<TemplateId>;
  onSelectCategory: (cat: EventCategory) => void;
  onSelectTemplate: (id: TemplateId) => void;
}

export function TemplateCatalogStrip({
  activeCategory,
  activeTemplateId,
  selectedTemplateId,
  drafts,
  uiLocale = 'tr',
  committedDraftIds,
  onSelectCategory,
  onSelectTemplate,
}: TemplateCatalogStripProps) {
  const { t } = useTranslation('catalog');
  const filteredTemplates = TEMPLATES.filter((t) =>
    t.categories.includes(activeCategory)
  );

  const resolveCatalogPreviewData = (tpl: TemplateDefinition): InvitationData => {
    if (committedDraftIds && !committedDraftIds.has(tpl.id)) {
      return getCatalogPreviewInvitationData(tpl, uiLocale);
    }
    return drafts[tpl.id] ?? getCatalogPreviewInvitationData(tpl, uiLocale);
  };

  const heroTemplate =
    filteredTemplates.find((t) => t.id === activeTemplateId) ??
    filteredTemplates[0] ??
    TEMPLATES[0];
  const heroTemplateMeta = getLocalizedTemplateMeta(t, heroTemplate);
  const heroData = resolveCatalogPreviewData(heroTemplate);
  const heroEventTypeLabel = getLocalizedInvitationEventType(
    heroData.eventType,
    heroData.invitationLocale
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full">
      {/* Davetello-Inspired Luxury Editorial Hero with Floating Live Phone Showcase */}
      <section
        aria-label={t('hero.ariaLabel')}
        className="relative overflow-hidden border-b border-[#EAE3D8] bg-gradient-to-b from-[#FAF8F4] via-[#F7F3EC] to-[#F3EDE3]"
      >
        {/* Soft warm champagne radial aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-[-10%] h-[520px] w-[520px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(197,165,106,0.28) 0%, rgba(122,59,70,0.08) 55%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-[-8%] h-[420px] w-[420px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(212,188,142,0.26) 0%, transparent 70%)',
          }}
        />

        <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-16">
          {/* Left Column: Editorial Headline + CTAs */}
          <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-start">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-[#8E7342] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#B69354]" />
              <span>{t('hero.eyebrow')}</span>
            </p>

            {/* Guaranteed single-line headline matching user's requirement */}
            <h1 className="mt-3 w-full overflow-hidden whitespace-nowrap font-serif text-[clamp(1.36rem,5.2vw,3.35rem)] font-medium leading-[1.08] tracking-[-0.015em] text-[#1A1613]">
              {t('hero.headline')}
            </h1>

            <div
              aria-hidden="true"
              className="mt-4 h-px w-16 bg-gradient-to-r rtl:bg-gradient-to-l from-[#B99A64] via-[#D4B987] to-transparent lg:from-[#B99A64] lg:to-transparent"
            />

            <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-[#5E564C] sm:text-[15px]">
              {t('hero.description')}
            </p>

            <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row lg:justify-start">
              <button
                type="button"
                onClick={() => scrollToSection('katalog')}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1A1613] px-7 text-xs font-semibold tracking-[0.06em] text-[#FAF7F2] shadow-[0_14px_30px_-14px_rgba(26,22,19,0.55)] transition-all hover:bg-[#332C26] active:scale-[0.98] sm:w-auto"
              >
                <span>{t('hero.primaryCta')}</span>
                <ArrowDown className="h-3.5 w-3.5 text-[#DFC48D]" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('nasil-calisir')}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#CFC4B1] bg-white/80 px-6 text-xs font-medium tracking-[0.04em] text-[#1A1613] backdrop-blur-xs transition-colors hover:border-[#8E7342] hover:bg-white sm:w-auto"
              >
                <span>{t('hero.secondaryCta')}</span>
              </button>
            </div>

            {/* Quiet typographic highlights — zero cluttered badges */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#E4DDD1] pt-5 text-[11.5px] font-medium text-[#6C6357] lg:justify-start">
              <span className="tabular-nums">
                {t('hero.highlights.designs', { count: TEMPLATES.length })}
              </span>
              <span aria-hidden="true" className="text-[#C9BFAF]">
                ·
              </span>
              <span className="tabular-nums">
                {t('hero.highlights.fonts', { count: FONT_OPTIONS.length })}
              </span>
              <span aria-hidden="true" className="text-[#C9BFAF]">
                ·
              </span>
              <span>{t('hero.highlights.countdownAndMaps')}</span>
            </div>
          </div>

          {/* Right Column: Davetello-Signature Floating Vertical Phone Preview */}
          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={() => onSelectTemplate(heroTemplate.id)}
              aria-label={t('hero.phoneAriaLabel', { name: heroTemplateMeta.name })}
              className="group relative w-full max-w-[270px] rounded-[40px] border-[8px] border-[#1B1815] bg-[#14110E] p-0 shadow-[0_38px_80px_-22px_rgba(26,22,19,0.45),0_0_0_1px_rgba(197,165,106,0.28)] transition-transform duration-500 ease-out hover:-translate-y-1.5 sm:max-w-[292px]"
            >
              {/* Subtle top speaker notch */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-4 w-20 -translate-x-1/2 rounded-full bg-[#1B1815]"
              />

              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[32px]">
                <img
                  src={heroData.customPhoto || heroTemplate.thumbnail}
                  alt={heroTemplateMeta.name}
                  referrerPolicy="no-referrer"
                  className="animate-ken-burns h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  style={{
                    objectPosition: heroData.customPhoto
                      ? 'center 25%'
                      : heroTemplate.thumbnailPosition ?? 'center',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/48 via-black/18 to-black/78"
                />

                {/* Overlay Invitation Preview Typography */}
                <div className="relative z-10 flex h-full flex-col items-center justify-between px-6 pt-12 pb-6 text-center text-[#FAF5EB]">
                  <div>
                    <p className="text-[9px] font-semibold tracking-[0.26em] text-[#F0D69D] uppercase">
                      {t('hero.invitationBadge', { eventType: heroEventTypeLabel })}
                    </p>
                    <InvitationCanvasBoundary
                      invitationLocale={heroData.invitationLocale}
                      fontFamily={heroData.fontFamily}
                      textSample={heroData.names}
                    >
                      <p
                        className="mt-2 font-serif text-[32px] font-normal leading-tight drop-shadow-md"
                        style={{ textShadow: '0 2px 18px rgba(0,0,0,0.55)' }}
                      >
                        <InvitationText
                          text={heroData.names}
                          invitationLocale={heroData.invitationLocale}
                        />
                      </p>
                    </InvitationCanvasBoundary>
                  </div>

                  <div className="flex flex-col items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D69D]/60 bg-black/45 px-4 py-2 text-[11px] font-medium tracking-[0.12em] text-[#FFF8E8] backdrop-blur-md transition-colors group-hover:bg-[#EED59D] group-hover:text-[#161310]">
                      <Play className="h-3 w-3 fill-current" />
                      <span>{t('hero.experienceOpening')}</span>
                    </span>

                    {heroData.showCountdown !== false && (
                      <InvitationCanvasBoundary
                        className="inline-flex"
                        invitationLocale={heroData.invitationLocale}
                        fontFamily={heroData.fontFamily}
                      >
                        <CountdownTimer
                          date={heroData.date}
                          time={heroData.time}
                          invitationLocale={heroData.invitationLocale}
                          eventDateIso={heroData.eventDateIso}
                          eventTime24={heroData.eventTime24}
                          eventTimeZone={heroData.eventTimeZone}
                          draftSchemaVersion={heroData.draftSchemaVersion}
                          accentColor={heroData.themeColor}
                          isDark={true}
                          className="scale-[0.86] origin-center"
                        />
                      </InvitationCanvasBoundary>
                    )}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Catalog Gallery Section */}
      <section
        id="katalog"
        aria-label={t('gallery.sectionAriaLabel')}
        className="mx-auto max-w-[1360px] px-4 pt-12 pb-6 sm:px-6 sm:pt-16 lg:px-10"
      >
        <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
            {t('gallery.eyebrow')}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-[#1A1613] sm:text-[40px]">
            {t('gallery.heading', { category: getLocalizedCategoryLabel(t, activeCategory) })}
          </h2>
          <p className="mt-1.5 text-xs text-[#7A7165] tabular-nums sm:text-[13px]">
            {t('gallery.templateCount', { count: filteredTemplates.length })}
          </p>

          {/* Desktop Category Tabs — mobile uses the left 3-line menu drawer */}
          <div
            role="tablist"
            aria-label={t('gallery.tabsAriaLabel')}
            className="mt-6 hidden items-center gap-7 border-b border-[#E6DFD4] px-2 md:inline-flex"
          >
            {EVENT_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              const count = TEMPLATES.filter((t) =>
                t.categories.includes(cat.id)
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`relative pb-3 text-[13px] font-medium tracking-[0.02em] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#1A1613]'
                      : 'text-[#756D62] hover:text-[#1A1613]'
                  }`}
                >
                  <span>{getLocalizedCategoryLabel(t, cat.id)}</span>
                  <span className="ms-1.5 text-[11px] font-normal text-[#9B9285] tabular-nums">
                    {count}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[2px] bg-[#9E7D45]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Davetello-Style Vertical Portrait Gallery Grid */}
        <div
          key={activeCategory}
          className={`grid gap-6 sm:gap-7 animate-fade-in-soft ${
            filteredTemplates.length <= 2
              ? 'mx-auto max-w-2xl grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {filteredTemplates.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            const isChosen = tpl.id === selectedTemplateId;
            const tplData = resolveCatalogPreviewData(tpl);
            const tplMeta = getLocalizedTemplateMeta(t, tpl);
            const summary = formatCardSummary(tplData);
            const tplDir = getInvitationDir(tplData.invitationLocale);

            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`group flex flex-col overflow-hidden rounded-[22px] border bg-white text-start transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1613] ${
                  isChosen
                    ? 'border-[#9E7D45]/80 shadow-[0_20px_44px_-24px_rgba(26,22,19,0.3)]'
                    : 'border-[#EAE3D8] shadow-[0_12px_30px_-24px_rgba(26,22,19,0.2)] hover:-translate-y-1.5 hover:border-[#C7B89E] hover:shadow-[0_26px_50px_-24px_rgba(26,22,19,0.32)]'
                }`}
              >
                {/* Tall Portrait Invitation Frame (Davetello vertical feel) */}
                <div className="relative aspect-[3/3.9] w-full overflow-hidden bg-[#ECE6DC]">
                  <img
                    src={tpl.thumbnail}
                    alt={tplMeta.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    style={{
                      objectPosition: tpl.thumbnailPosition ?? 'center',
                    }}
                  />
                  {/* Soft Editorial Bottom Scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/62 via-black/22 to-transparent"
                  />

                  {/* Subtle floating title inside bottom of card photo on hover/rest */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
                    <InvitationCanvasBoundary
                      as="span"
                      invitationLocale={tplData.invitationLocale}
                      fontFamily={tplData.fontFamily}
                      textSample={tplData.names}
                      className="min-w-0 truncate font-serif text-[20px] font-medium leading-tight drop-shadow-sm"
                    >
                      <InvitationText
                        text={tplData.names}
                        invitationLocale={tplData.invitationLocale}
                      />
                    </InvitationCanvasBoundary>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-xs transition-all duration-300 group-hover:border-[#EED59D] group-hover:bg-[#EED59D] group-hover:text-[#161310]">
                      <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
                    </span>
                  </div>

                  {isChosen && (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#1A1613]/85 px-2.5 py-1 text-[11px] font-medium tracking-[0.02em] text-[#F2DFB8] backdrop-blur-md">
                      <Check className="h-3 w-3" />
                      {t('gallery.selectedBadge')}
                    </span>
                  )}
                </div>

                {/* Minimal Card Footer */}
                <div className="flex flex-1 flex-col justify-between px-5 py-4">
                  <div>
                    <p className="text-[10.5px] font-semibold tracking-[0.1em] text-[#8E7342] uppercase">
                      {tplMeta.categoryLabel}
                    </p>
                    <h3 className="mt-1 font-serif text-[22px] font-medium leading-snug text-[#1A1613] transition-colors group-hover:text-[#7E6234]">
                      {tplMeta.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#665E53]">
                      {tplMeta.description}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[#F1ECE3] pt-3 text-xs">
                    <span className="min-w-0 truncate text-[11px] font-medium text-[#5A5247] tabular-nums">
                      <bdi dir={tplDir}>{summary}</bdi>
                    </span>
                    <span
                      className={`shrink-0 text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'text-[#8E7342]'
                          : 'text-[#1A1613] group-hover:text-[#8E7342]'
                      }`}
                    >
                      {t('gallery.openDesign')}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
