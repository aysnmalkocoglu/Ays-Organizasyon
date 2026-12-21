import { Check } from 'lucide-react';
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
  const categoryMeta = EVENT_CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <section
      id="katalog"
      aria-label="Etkinlik kategorisine göre dijital davetiye kataloğu"
      className="mx-auto max-w-[1360px] px-3 pt-5 pb-4 sm:px-6 lg:px-8"
    >
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1
            className="font-serif text-3xl font-normal tracking-tight text-[#1D1C1A] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Animasyonlu Dijital Davetiyeler
          </h1>
          <p className="mt-1 text-sm text-[#615D55]">
            {categoryMeta?.subtitle ?? 'Etkinlik türünüzü seçin, hareketli açılış şablonlarını inceleyin.'}
          </p>
        </div>

        {/* Category Filter Tabs with exact real card counts */}
        <div
          role="tablist"
          aria-label="Etkinlik kategorileri"
          className="inline-flex w-full flex-wrap items-center gap-1 rounded-lg border border-[#DFDDD6] bg-white p-1 md:w-auto"
        >
          {EVENT_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory;
            const count = TEMPLATES.filter((t) => t.categories.includes(cat.id)).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(cat.id)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 sm:flex-none sm:px-3.5 ${
                  active
                    ? 'bg-[#1D1C1A] text-white shadow-sm'
                    : 'text-[#5E5A52] hover:bg-[#F4F3EF] hover:text-[#1D1C1A]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/75' : 'text-[#8F897E]'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        key={activeCategory}
        className={`grid gap-4 animate-fade-in-soft ${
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
              className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1C1A] ${
                isActive
                  ? 'border-[#1D1C1A] bg-white shadow-[0_12px_30px_-18px_rgba(29,28,26,0.3)]'
                  : 'border-[#DFDDD6] bg-[#FAF9F6] hover:-translate-y-0.5 hover:border-[#B8B3A8] hover:bg-white'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFE9]">
                <img
                  src={tpl.thumbnail}
                  alt={tpl.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  style={{
                    objectPosition: tpl.thumbnailPosition ?? 'center',
                  }}
                />
                {isChosen && (
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded bg-[#1D1C1A]/90 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                    <Check className="h-3 w-3" />
                    Seçili
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-[11px] font-medium text-[#757067]">
                    {tpl.categoryLabel}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-medium text-[#1D1C1A]">
                    {tpl.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#625E56]">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-3 flex flex-col gap-1 border-t border-[#ECEAE3] pt-2.5 text-xs">
                  <span className="truncate font-medium text-[#4B4740] tabular-nums">
                    {summary}
                  </span>
                  <span className={isActive ? 'font-medium text-[#1D1C1A]' : 'text-[#7B766D]'}>
                    {isActive ? 'Önizlemede açık' : 'Şablonu incele'}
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
