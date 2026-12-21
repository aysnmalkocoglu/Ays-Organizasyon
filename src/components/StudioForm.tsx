import { useState } from 'react';
import { Loader2, Music, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  ADDON_OPTIONS,
  BACKGROUND_SWATCHES,
  EVENT_TYPES,
  FONT_OPTIONS,
  MUSIC_TRACKS,
  THEME_SWATCHES,
  type InvitationData,
  type MusicTrackId,
  type TemplateDefinition,
} from '../types/invitation';

interface StudioFormProps {
  template: TemplateDefinition;
  data: InvitationData;
  isGenerating: boolean;
  aiError: string | null;
  soundOn: boolean;
  onChange: (patch: Partial<InvitationData>) => void;
  onSelectMusicTrack: (trackId: MusicTrackId) => void;
  onToggleSound: () => void;
  onGenerateCopy: () => void;
  onResetDefaults: () => void;
}

export function StudioForm({
  template,
  data,
  isGenerating,
  aiError,
  soundOn,
  onChange,
  onSelectMusicTrack,
  onToggleSound,
  onGenerateCopy,
  onResetDefaults,
}: StudioFormProps) {
  const [rippleKey, setRippleKey] = useState(0);
  const [lastClickedHex, setLastClickedHex] = useState<string | null>(null);
  const activeTrackId = data.musicTrack ?? 'music-box';
  const romanticTracks = MUSIC_TRACKS.filter((t) => t.mood === 'romantic');
  const funTracks = MUSIC_TRACKS.filter((t) => t.mood === 'fun');

  const canToggleWeddingSideIntro =
    template.renderer !== 'split-choice' &&
    (data.eventType === 'Düğün' || data.eventType === 'Nikah');

  const handleSelectSwatch = (hex: string) => {
    setLastClickedHex(hex);
    setRippleKey((k) => k + 1);
    onChange({ themeColor: hex });
  };

  return (
    <aside
      id="kisisellestir"
      aria-label="Davetiye kişiselleştirme paneli"
      className="flex flex-col rounded-lg border border-[#DFDDD6] bg-white p-4 sm:p-6"
    >
      {/* Form Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#ECEAE3] pb-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#757067]">
            Kişiselleştir
          </p>
          <h2 className="mt-0.5 truncate font-serif text-2xl font-medium text-[#1D1C1A]">
            {template.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#6B665D] transition-colors hover:bg-[#F4F3EF] hover:text-[#1D1C1A] whitespace-nowrap"
          title="Bu şablonun örnek bilgilerini geri yükle"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Sıfırla</span>
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {/* Etkinlik Türü */}
        <div>
          <label
            htmlFor="event-type"
            className="mb-1.5 block text-xs font-medium text-[#4A463F]"
          >
            Etkinlik Türü
          </label>
          <select
            id="event-type"
            value={data.eventType}
            onChange={(e) => onChange({ eventType: e.target.value })}
            className="w-full rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1D1C1A] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
          >
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Kız Tarafı / Erkek Tarafı Opening Toggle */}
        {canToggleWeddingSideIntro && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#E5E2DA] bg-[#FAF9F6] px-3 py-2.5 transition-colors hover:border-[#CFCBC1]">
            <div className="min-w-0">
              <span className="block text-xs font-medium text-[#1D1C1A]">
                Açılışta Kız / Erkek Tarafı seçimi
              </span>
              <span className="block text-[11px] text-[#6B665D]">
                Hareketli perde açılışıyla başlar
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(data.showSideChoiceIntro)}
              onChange={(e) => onChange({ showSideChoiceIntro: e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[#1D1C1A]"
            />
          </label>
        )}

        {/* İsimler */}
        <div>
          <label
            htmlFor="invitation-names"
            className="mb-1.5 block text-xs font-medium text-[#4A463F]"
          >
            İsimler
          </label>
          <input
            id="invitation-names"
            type="text"
            value={data.names}
            onChange={(e) => onChange({ names: e.target.value })}
            placeholder="Örn: Elif & Mert"
            className="w-full rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1D1C1A] placeholder:text-[#9A958B] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Ara Cümle + AI ile Metin Yenile */}
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="invitation-subtitle"
              className="text-xs font-medium text-[#4A463F]"
            >
              Ara Cümle (Davet Metni)
            </label>

            <button
              type="button"
              onClick={onGenerateCopy}
              disabled={isGenerating}
              className="inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-md border border-[#D2CEC5] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#1D1C1A] transition-all hover:border-[#1D1C1A] hover:bg-[#1D1C1A] hover:text-white disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Üretiliyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI ile Metin Yenile</span>
                </>
              )}
            </button>
          </div>

          <textarea
            id="invitation-subtitle"
            rows={3}
            value={data.subtitle}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder="Kısa ve samimi davet mesajınız..."
            className="w-full resize-none rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm leading-relaxed text-[#1D1C1A] placeholder:text-[#9A958B] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
          />

          {aiError && (
            <p
              role="alert"
              className="mt-2 rounded-md border border-[#E7C2C2] bg-[#FDF5F5] px-3 py-2 text-xs text-[#8E2B2B]"
            >
              {aiError}
            </p>
          )}
        </div>

        {/* Tarih & Saat */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="invitation-date"
              className="mb-1.5 block text-xs font-medium text-[#4A463F]"
            >
              Tarih
            </label>
            <input
              id="invitation-date"
              type="text"
              value={data.date}
              onChange={(e) => onChange({ date: e.target.value })}
              placeholder="Örn: 12 Haziran 2027"
              className="w-full rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1D1C1A] tabular-nums placeholder:text-[#9A958B] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="invitation-time"
              className="mb-1.5 block text-xs font-medium text-[#4A463F]"
            >
              Saat
            </label>
            <input
              id="invitation-time"
              type="text"
              value={data.time}
              onChange={(e) => onChange({ time: e.target.value })}
              placeholder="Örn: Cumartesi 19.00"
              className="w-full rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1D1C1A] tabular-nums placeholder:text-[#9A958B] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Mekân */}
        <div>
          <label
            htmlFor="invitation-venue"
            className="mb-1.5 block text-xs font-medium text-[#4A463F]"
          >
            Mekân
          </label>
          <input
            id="invitation-venue"
            type="text"
            value={data.venue}
            onChange={(e) => onChange({ venue: e.target.value })}
            placeholder="Örn: Yalı Bahçesi - İstanbul"
            className="w-full rounded-md border border-[#D8D5CD] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#1D1C1A] placeholder:text-[#9A958B] transition-colors focus:border-[#1D1C1A] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Animated Theme Color Swatches */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A463F]">Tema Rengi</span>
            <span className="text-xs text-[#757067] tabular-nums uppercase">
              {THEME_SWATCHES.find((s) => s.hex.toLowerCase() === data.themeColor.toLowerCase())?.label ?? data.themeColor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {THEME_SWATCHES.map((swatch) => {
              const isSelected =
                data.themeColor.toLowerCase() === swatch.hex.toLowerCase();
              const isPulsing = isSelected && lastClickedHex === swatch.hex;

              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => handleSelectSwatch(swatch.hex)}
                  aria-label={swatch.label}
                  title={swatch.label}
                  className={`group relative h-8 w-8 overflow-visible rounded-full transition-all duration-300 hover:scale-115 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1C1A] ${
                    isSelected ? 'scale-110' : ''
                  }`}
                >
                  {isPulsing && (
                    <span
                      key={rippleKey}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full animate-color-ripple"
                      style={{ border: `2px solid ${swatch.hex}` }}
                    />
                  )}
                  <span
                    className={`relative flex h-full w-full overflow-hidden rounded-full border transition-shadow duration-300 ${
                      isSelected
                        ? 'border-[#1D1C1A] ring-2 ring-[#1D1C1A]/20 ring-offset-2 shadow-md'
                        : 'border-black/15 group-hover:shadow-md'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent ${
                        isSelected
                          ? 'animate-shimmer opacity-100'
                          : 'opacity-0 group-hover:animate-shimmer group-hover:opacity-100'
                      }`}
                    />
                  </span>
                </button>
              );
            })}

            <label
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-dashed border-[#ACA69B] bg-[#FAF9F6] text-xs font-medium text-[#4A463F] transition-all duration-200 hover:scale-110 hover:border-[#1D1C1A]"
              title="Özel tema rengi seç"
            >
              <span>+</span>
              <input
                type="color"
                value={data.themeColor}
                onChange={(e) => handleSelectSwatch(e.target.value)}
                className="sr-only"
                aria-label="Özel tema rengi seç"
              />
            </label>
          </div>
        </div>

        {/* Arka Plan Rengi */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A463F]">Arka Plan Rengi</span>
            <span className="text-xs text-[#757067]">
              {BACKGROUND_SWATCHES.find((s) => s.hex.toLowerCase() === (data.backgroundColor ?? '').toLowerCase())?.label ?? data.backgroundColor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {BACKGROUND_SWATCHES.map((swatch) => {
              const isSelected =
                (data.backgroundColor ?? '').toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onChange({ backgroundColor: swatch.hex })}
                  aria-label={`Arka plan: ${swatch.label}`}
                  title={swatch.label}
                  className={`h-8 w-8 rounded-md border transition-all duration-200 hover:scale-110 ${
                    isSelected
                      ? 'scale-105 border-[#1D1C1A] ring-2 ring-[#1D1C1A]/20 ring-offset-1 shadow-sm'
                      : 'border-[#CFCBC1]'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}

            <label
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-dashed border-[#ACA69B] bg-[#FAF9F6] text-xs font-medium text-[#4A463F] transition-all hover:border-[#1D1C1A]"
              title="Özel arka plan rengi seç"
            >
              <span>+</span>
              <input
                type="color"
                value={data.backgroundColor}
                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                className="sr-only"
                aria-label="Özel arka plan rengi seç"
              />
            </label>
          </div>
        </div>

        {/* Yazı Fontu */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <span className="mb-2.5 block text-xs font-medium text-[#4A463F]">
            Yazı Fontu
          </span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {FONT_OPTIONS.map((font) => {
              const active = data.fontFamily === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onChange({ fontFamily: font.id })}
                  className={`flex flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors ${
                    active
                      ? 'border-[#1D1C1A] bg-[#1D1C1A] text-white'
                      : 'border-[#DDD9D0] bg-[#FAF9F6] text-[#1D1C1A] hover:border-[#A8A297]'
                  }`}
                >
                  <span
                    className={`${font.id === 'great-vibes' ? 'text-lg' : 'text-sm'} leading-tight`}
                    style={{ fontFamily: font.cssFamily }}
                  >
                    Aa
                  </span>
                  <span className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-[#6E695F]'}`}>
                    {font.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Animasyon Eklentisi */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <span className="mb-2.5 block text-xs font-medium text-[#4A463F]">
            Animasyon Eklentisi
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ADDON_OPTIONS.map((addon) => {
              const active = data.animationAddon === addon.id;
              return (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => onChange({ animationAddon: addon.id })}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#1D1C1A] bg-[#1D1C1A] text-white'
                      : 'border-[#DDD9D0] bg-[#FAF9F6] text-[#4E4A43] hover:border-[#A8A297] hover:text-[#1D1C1A]'
                  }`}
                >
                  {addon.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Müzik Seçimi: Romantik & Eğlenceli */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A463F]">
              <Music className="h-3.5 w-3.5 text-[#6E695F]" />
              <span>Davetiye Müziği</span>
            </span>

            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                soundOn
                  ? 'border-[#1D1C1A] bg-[#1D1C1A] text-white'
                  : 'border-[#D2CEC5] bg-[#FAF9F6] text-[#1D1C1A] hover:border-[#1D1C1A]'
              }`}
            >
              {soundOn ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Durdur</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Dinle</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-[#757067]">Romantik</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {romanticTracks.map((track) => {
                  const active = activeTrackId === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectMusicTrack(track.id)}
                      className={`flex flex-col items-start rounded-md border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#1D1C1A] bg-[#1D1C1A] text-white'
                          : 'border-[#DDD9D0] bg-[#FAF9F6] text-[#1D1C1A] hover:border-[#A8A297]'
                      }`}
                    >
                      <span className="truncate w-full text-[11px] font-medium leading-tight">
                        {track.label}
                      </span>
                      <span
                        className={`mt-0.5 truncate w-full text-[10px] ${
                          active ? 'text-white/75' : 'text-[#757067]'
                        }`}
                      >
                        {track.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-medium text-[#757067]">Eğlenceli</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {funTracks.map((track) => {
                  const active = activeTrackId === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectMusicTrack(track.id)}
                      className={`flex flex-col items-start rounded-md border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#1D1C1A] bg-[#1D1C1A] text-white'
                          : 'border-[#DDD9D0] bg-[#FAF9F6] text-[#1D1C1A] hover:border-[#A8A297]'
                      }`}
                    >
                      <span className="truncate w-full text-[11px] font-medium leading-tight">
                        {track.label}
                      </span>
                      <span
                        className={`mt-0.5 truncate w-full text-[10px] ${
                          active ? 'text-white/75' : 'text-[#757067]'
                        }`}
                      >
                        {track.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 border-t border-[#ECEAE3] pt-3.5 text-xs leading-relaxed text-[#7A756C]">
        Tüm değişiklikler davet kartında canlı güncellenir ve tarayıcınızda saklanır.
      </p>
    </aside>
  );
}
