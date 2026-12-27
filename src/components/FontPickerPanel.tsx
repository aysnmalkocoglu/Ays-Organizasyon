import { Fragment, useEffect, useMemo, useState } from 'react';
import { Check, Search, Sparkles, Type, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getLocalizedFontCategoryLabel,
  getLocalizedFontLabel,
  getLocalizedFontPresetMeta,
} from '../i18n/studioLabels';
import {
  FONT_CATEGORIES,
  FONT_OPTIONS,
  FONT_STYLE_PRESETS,
  type FontCategoryId,
  type FontOption,
  type InvitationData,
  type InvitationFontId,
} from '../types/invitation';

interface FontPickerPanelProps {
  open: boolean;
  data: InvitationData;
  onClose: () => void;
  onSelectFont: (fontId: InvitationFontId) => void;
  onApplyPreset?: (patch: Partial<InvitationData>) => void;
}

export function FontPickerPanel({
  open,
  data,
  onClose,
  onSelectFont,
  onApplyPreset,
}: FontPickerPanelProps) {
  const { t } = useTranslation('studio');
  const { t: tCommon } = useTranslation('common');
  const [activeTab, setActiveTab] = useState<'fonts' | 'styles'>('fonts');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FontCategoryId>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeFont = useMemo(
    () => FONT_OPTIONS.find((f) => f.id === data.fontFamily) ?? FONT_OPTIONS[0],
    [data.fontFamily]
  );

  const filteredFonts = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return FONT_OPTIONS.filter((font) => {
      if (selectedCategory !== 'all' && font.category !== selectedCategory) return false;
      if (!q) return true;
      const catObj = FONT_CATEGORIES.find((c) => c.id === font.category);
      const categoryLabel = catObj
        ? getLocalizedFontCategoryLabel(t, catObj).toLocaleLowerCase('tr-TR')
        : '';
      const localizedLabel = getLocalizedFontLabel(t, font).toLocaleLowerCase('tr-TR');
      return (
        font.familyName.toLocaleLowerCase('tr-TR').includes(q) ||
        localizedLabel.includes(q) ||
        font.label.toLocaleLowerCase('tr-TR').includes(q) ||
        categoryLabel.includes(q)
      );
    });
  }, [searchQuery, selectedCategory, t]);

  const recommendedFonts = useMemo(
    () => filteredFonts.filter((f) => f.recommended && f.id !== activeFont.id),
    [filteredFonts, activeFont.id]
  );

  const otherFonts = useMemo(
    () => filteredFonts.filter((f) => !f.recommended && f.id !== activeFont.id),
    [filteredFonts, activeFont.id]
  );

  if (!open) return null;

  const renderFontRow = (font: FontOption, isActive: boolean) => (
    <button
      key={font.id}
      type="button"
      onClick={() => onSelectFont(font.id)}
      className={`group flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition-all ${
        isActive
          ? 'bg-[#F3ECE0] text-[#171513] ring-1 ring-[#C5A56A]/60 shadow-xs'
          : 'text-[#1E1B17] hover:bg-[#F7F3EC]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span
            className={`truncate leading-tight ${
              font.isScript ? 'text-[22px]' : 'text-[17px]'
            }`}
            style={{ fontFamily: font.cssFamily }}
          >
            <bdi dir="ltr">{font.familyName}</bdi>
          </span>
          <span
            dir="ltr"
            className="shrink-0 text-[13px] text-[#9A9081]"
            style={{ fontFamily: font.cssFamily }}
          >
            AaBbCc
          </span>
        </div>
        <span className="mt-0.5 block text-[11px] text-[#7D7466]">
          {getLocalizedFontLabel(t, font)}
        </span>
      </div>

      {isActive && (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#171513] text-[#F2D9A6]">
          <Check className="h-3.5 w-3.5" />
        </span>
      )}
    </button>
  );

  const sampleNames = data.names.trim() || 'Elif & Mert';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={t('fonts.dialogAria')}
      className="pointer-events-none fixed inset-0 z-[70] flex justify-end"
    >
      {/* Dim backdrop on mobile; transparent on desktop so live canvas stays clear */}
      <button
        type="button"
        aria-label={t('fonts.closePanelAria')}
        onClick={onClose}
        className="pointer-events-auto absolute inset-0 bg-black/45 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none animate-drawer-backdrop"
      />

      {/* Canva-inspired Slide-Over Font Picker */}
      <aside className="pointer-events-auto relative z-10 flex h-full w-[min(94vw,380px)] flex-col border-s border-[#E2DCD2] bg-white text-[#171513] shadow-[-20px_0_50px_-16px_rgba(23,21,19,0.28)] rtl:shadow-[20px_0_50px_-16px_rgba(23,21,19,0.28)] animate-drawer-slide-in-right">
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#EFEBE3] px-5 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 text-[#8E7342]" />
            <h2 className="font-serif text-[22px] font-medium text-[#171513]">
              {t('fonts.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tCommon('actions.close')}
            className="flex h-10 w-10 -me-1.5 items-center justify-center rounded-full text-[#5D564C] transition-colors hover:bg-[#F3EFE9] hover:text-[#171513]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Canva-style Tabs: Yazı Tipi | Metin Stilleri */}
        <div className="grid shrink-0 grid-cols-2 border-b border-[#EFEBE3] px-3">
          <button
            type="button"
            onClick={() => setActiveTab('fonts')}
            className={`relative py-3 text-xs font-semibold transition-colors ${
              activeTab === 'fonts'
                ? 'text-[#171513]'
                : 'text-[#7D7466] hover:text-[#171513]'
            }`}
          >
            {t('fonts.tabs.fonts')}
            {activeTab === 'fonts' && (
              <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#8E7342]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('styles')}
            className={`relative py-3 text-xs font-semibold transition-colors ${
              activeTab === 'styles'
                ? 'text-[#171513]'
                : 'text-[#7D7466] hover:text-[#171513]'
            }`}
          >
            {t('fonts.tabs.styles')}
            {activeTab === 'styles' && (
              <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#8E7342]" />
            )}
          </button>
        </div>

        {activeTab === 'fonts' ? (
          <>
            {/* Search + Category Chips */}
            <div className="shrink-0 space-y-3 border-b border-[#F2EDE4] px-4 py-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#918778]" />
                <input
                  type="search"
                  dir="auto"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('fonts.searchPlaceholder')}
                  className="h-11 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF8F5] ps-10 pe-3 text-xs text-[#171513] placeholder:text-[#9A9081] transition-colors focus:border-[#8E7342] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {FONT_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-xl border px-3.5 py-2 text-[12px] transition-all whitespace-nowrap ${
                        active
                          ? 'border-[#171513] bg-[#171513] font-medium text-[#FAF7F2] shadow-xs'
                          : 'border-[#E2DBD0] bg-white text-[#3F3931] hover:border-[#B5AA99]'
                      }`}
                      style={
                        cat.sampleFont
                          ? { fontFamily: cat.sampleFont, fontSize: cat.id === 'script' ? '15px' : '12px' }
                          : undefined
                      }
                    >
                      {getLocalizedFontCategoryLabel(t, cat)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Live Font List */}
            <div className="preview-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4">
              {/* Live preview banner with the user's actual invitation names */}
              <div className="rounded-2xl border border-[#EAE4DA] bg-[#FAF7F1] px-4 py-3 text-center">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E7342]">
                  {(() => {
                    const token = '__AYSIVA_FONT_FAMILY__';
                    const segments = t('fonts.livePreview', { family: token }).split(token);
                    return segments.map((segment, index) => (
                      <Fragment key={index}>
                        {segment}
                        {index < segments.length - 1 && (
                          <bdi dir="ltr">{activeFont.familyName}</bdi>
                        )}
                      </Fragment>
                    ));
                  })()}
                </p>
                <p
                  dir="ltr"
                  className={`mt-1 truncate text-[#171513] ${
                    activeFont.isScript ? 'text-[34px] leading-tight' : 'text-[26px] leading-snug'
                  }`}
                  style={{ fontFamily: activeFont.cssFamily }}
                >
                  {sampleNames}
                </p>
              </div>

              {/* Active / Document font */}
              <div>
                <p className="mb-2 px-1 text-[11px] font-semibold tracking-[0.06em] text-[#6E665B]">
                  {t('fonts.activeHeading')}
                </p>
                {renderFontRow(activeFont, true)}
              </div>

              {/* Recommended fonts */}
              {recommendedFonts.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-semibold tracking-[0.06em] text-[#6E665B]">
                    <Sparkles className="h-3.5 w-3.5 text-[#8E7342]" />
                    <span>{t('fonts.recommendedHeading')}</span>
                  </p>
                  <div className="space-y-1">
                    {recommendedFonts.map((font) => renderFontRow(font, false))}
                  </div>
                </div>
              )}

              {/* All other matching fonts */}
              {otherFonts.length > 0 && (
                <div>
                  <p className="mb-2 px-1 text-[11px] font-semibold tracking-[0.06em] text-[#6E665B]">
                    {t('fonts.allHeading')}
                  </p>
                  <div className="space-y-1">
                    {otherFonts.map((font) => renderFontRow(font, false))}
                  </div>
                </div>
              )}

              {filteredFonts.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#DDD5C7] px-4 py-8 text-center">
                  <p className="text-xs font-medium text-[#5D564C]">
                    {t('fonts.emptyTitle')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-2.5 text-xs font-semibold text-[#8E7342] hover:underline"
                  >
                    {t('fonts.showAll')}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Curated One-Tap Text Styles Tab */
          <div className="preview-scroll flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
            <p className="px-1 text-xs text-[#6E665B]">
              {t('fonts.stylesHint')}
            </p>
            {FONT_STYLE_PRESETS.map((preset) => {
              const fontObj = FONT_OPTIONS.find((f) => f.id === preset.fontId) ?? FONT_OPTIONS[0];
              const presetMeta = getLocalizedFontPresetMeta(t, preset);
              const isActive =
                data.fontFamily === preset.fontId &&
                (!preset.themeColor ||
                  data.themeColor.toLowerCase() === preset.themeColor.toLowerCase());
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (onApplyPreset && preset.themeColor) {
                      onApplyPreset({
                        fontFamily: preset.fontId,
                        themeColor: preset.themeColor,
                      });
                    } else {
                      onSelectFont(preset.fontId);
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-start transition-all ${
                    isActive
                      ? 'border-[#171513] bg-[#FAF7F1] ring-1 ring-[#C5A56A]/60 shadow-xs'
                      : 'border-[#E6E0D6] bg-white hover:border-[#C2B6A1] hover:bg-[#FCFBF8]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-[#171513] ${
                        fontObj.isScript ? 'text-[30px] leading-tight' : 'text-[22px] leading-snug'
                      }`}
                      style={{
                        fontFamily: fontObj.cssFamily,
                        color: preset.themeColor || '#171513',
                      }}
                    >
                      <bdi dir="ltr">{sampleNames}</bdi>
                    </span>
                    <span className="mt-1 block text-xs font-semibold text-[#171513]">
                      {presetMeta.label}
                    </span>
                    <span className="block text-[11px] text-[#7D7466]">{presetMeta.subtitle}</span>
                  </div>

                  {preset.themeColor && (
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 shrink-0 rounded-full border border-black/10 shadow-xs"
                      style={{ backgroundColor: preset.themeColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-[#EFEBE3] bg-[#FAF8F5] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#171513] px-5 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#312C27]"
          >
            {t('fonts.done')}
          </button>
        </div>
      </aside>
    </div>
  );
}
