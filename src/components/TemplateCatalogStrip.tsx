import { ArrowUpRight, Check } from 'lucide-react';
import {
  EVENT_CATEGORIES,
  formatCardSummary,
  TEMPLATES,
  type EventCategory,
  type InvitationData,
  type TemplateId,
} from '../types/invitation';

interface TemplateCatalogStripProps {
  activeCategory: EventCategory;
  activeTemplateId: TemplateId;
  selectedTemplateId: TemplateId | null;
  drafts: Record<TemplateId, InvitationData>;
  onSelectCategory: (cat: EventCategory) => void;
  onSelectTemplate: (id: TemplateId) => void;
}

export function TemplateCatalogStrip({
  activeCategory,
  activeTemplateId,
  selectedTemplateId,
  drafts,
  onSelectCategory,
  onSelectTemplate,
}: TemplateCatalogStripProps) {
  const filteredTemplates = TEMPLATES.filter((t) =>
    t.categories.includes(activeCategory)
  );

  return (
    <section
      id="katalog"
      aria-label="Etkinlik kategorisine göre dijital davetiye kataloğu"
      className="mx-auto max-w-[1360px] px-4 pt-7 pb-16 sm:px-6 sm:pt-10 lg:px-10"
    >
      {/* Editorial Hero Header — clean single-line display headline */}
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <p className="mb-2.5 text-[11px] font-medium tracking-[0.18em] text-[#8E7342]">
          {activeCategory} Koleksiyonu
          <span className="mx-2 text-[#C8BEB0]" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums text-[#7A7267]">
            {filteredTemplates.length} Tasarım
          </span>
        </p>

        <h1 className="w-full overflow-hidden whitespace-nowrap font-serif text-[clamp(1.38rem,5.4vw,2.95rem)] font-medium leading-[1.12] tracking-[-0.015em] text-[#171513]">
          Animasyonlu Dijital Davetiyeler
        </h1>

        <div
          aria-hidden="true"
          className="mt-4 h-px w-14 bg-gradient-to-r from-transparent via-[#B99A64] to-transparent"
        />

        {/* Desktop-only subtle category strip for instant switching; mobile uses the left 3-line menu drawer */}
        <div
          role="tablist"
          aria-label="Etkinlik kategorileri"
          className="mt-6 hidden items-center gap-7 border-b border-[#E4DFD7] px-2 md:inline-flex"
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
                    ? 'text-[#171513]'
                    : 'text-[#756D62] hover:text-[#171513]'
                }`}
              >
                <span>{cat.label}</span>
                <span className="ml-1.5 text-[11px] font-normal text-[#9B9285] tabular-nums">
                  {count}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-[#9E7E47]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Boutique Gallery Grid */}
      <div
        key={activeCategory}
        className={`grid gap-5 sm:gap-6 animate-fade-in-soft ${
          filteredTemplates.length <= 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }`}
      >
        {filteredTemplates.map((tpl) => {
          const isActive = tpl.id === activeTemplateId;
          const isChosen = tpl.id === selectedTemplateId;
          const summary = formatCardSummary(drafts[tpl.id] ?? tpl.defaults);

          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl.id)}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171513] ${
                isChosen
                  ? 'border-[#9E7E47]/70 shadow-[0_18px_40px_-24px_rgba(23,21,19,0.28)]'
                  : 'border-[#E6E1D9] shadow-[0_10px_28px_-22px_rgba(23,21,19,0.22)] hover:-translate-y-1 hover:border-[#C9BEA9] hover:shadow-[0_22px_44px_-24px_rgba(23,21,19,0.3)]'
              }`}
            >
              {/* Tall Editorial Photography Frame */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECE7DF]">
                <img
                  src={tpl.thumbnail}
                  alt={tpl.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  style={{
                    objectPosition: tpl.thumbnailPosition ?? 'center',
                  }}
                />
                {/* Subtle bottom scrim for luxury depth */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 via-black/10 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-90"
                />
                {isChosen && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#171513]/85 px-2.5 py-1 text-[11px] font-medium tracking-[0.02em] text-[#F2DFB8] backdrop-blur-md">
                    <Check className="h-3 w-3" />
                    Seçili
                  </span>
                )}
              </div>

              {/* Clean Card Typography — zero pill clutter */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.03em] text-[#8A7348]">
                    {tpl.categoryLabel}
                  </p>
                  <h2 className="mt-1.5 font-serif text-[23px] font-medium leading-snug text-[#171513] transition-colors group-hover:text-[#7E6234]">
                    {tpl.name}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-[#655E54]">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F0ECE5] pt-3.5 text-xs">
                  <span className="min-w-0 truncate text-[11.5px] font-medium text-[#524B42] tabular-nums">
                    {summary}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#8E7342]'
                        : 'text-[#171513] group-hover:text-[#8E7342]'
                    }`}
                  >
                    <span>Düzenle</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
