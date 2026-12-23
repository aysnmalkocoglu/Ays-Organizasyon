import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  ImagePlus,
  Loader2,
  Music,
  Palette,
  Play,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  ADDON_OPTIONS,
  BACKGROUND_SWATCHES,
  EVENT_TYPES,
  FONT_OPTIONS,
  MUSIC_TRACKS,
  THEME_SWATCHES,
  extractMonogram,
  getFontCss,
  getInvitationHeading,
  isDarkColor,
  parseDisplayDate,
  type InvitationData,
  type MusicTrackId,
  type TemplateDefinition,
} from '../types/invitation';
import { TemplateOverlayEffects } from './templates/TemplateOverlayEffects';
import { CountdownTimer } from './CountdownTimer';
import { compressUploadedPhoto } from '../utils/photoUpload';
import type { CustomAudioSummary } from './StudioForm';
import type { MusicMood } from '../types/invitation';

type EditableField = 'names' | 'subtitle' | 'date' | 'time' | 'venue' | 'eventType';
type ActiveTool = 'none' | 'font' | 'color' | 'effect' | 'music' | 'eventType';

interface StoryEditorModalProps {
  open: boolean;
  template: TemplateDefinition;
  data: InvitationData;
  soundOn: boolean;
  customAudioInfo?: CustomAudioSummary | null;
  isGenerating: boolean;
  aiError: string | null;
  onClose: () => void;
  onChange: (patch: Partial<InvitationData>) => void;
  onSelectMusicTrack: (trackId: MusicTrackId) => void;
  onSelectCustomMusic?: () => void;
  onUploadCustomAudio?: (file: File) => Promise<void>;
  onRemoveCustomAudio?: () => Promise<void>;
  onToggleSound: () => void;
  onGenerateCopy: () => void;
  onOpenAnimationPanel: () => void;
  onOpenFontPicker: () => void;
  onOpenPreview: () => void;
  onOpenShare: () => void;
  onNotify: (msg: string) => void;
  suspendEscape?: boolean;
}

const FIELD_META: Record<
  Exclude<EditableField, 'eventType'>,
  { label: string; placeholder: string; multiline?: boolean; maxLength: number }
> = {
  names: {
    label: 'İsimler',
    placeholder: 'Elif & Mert',
    maxLength: 60,
  },
  subtitle: {
    label: 'Davet Mesajı',
    placeholder: 'Davet mesajınızı yazın...',
    multiline: true,
    maxLength: 200,
  },
  date: {
    label: 'Tarih',
    placeholder: '19 Haziran 2027',
    maxLength: 40,
  },
  time: {
    label: 'Gün & Saat',
    placeholder: 'Cumartesi 19.30',
    maxLength: 40,
  },
  venue: {
    label: 'Mekân & Adres',
    placeholder: 'Mekân adı - Şehir',
    maxLength: 100,
  },
};

export function StoryEditorModal({
  open,
  template,
  data,
  soundOn,
  customAudioInfo = null,
  isGenerating,
  aiError,
  onClose,
  onChange,
  onSelectMusicTrack,
  onSelectCustomMusic,
  onUploadCustomAudio,
  onRemoveCustomAudio,
  onToggleSound,
  onGenerateCopy,
  onOpenAnimationPanel,
  onOpenFontPicker,
  onOpenPreview,
  onOpenShare,
  onNotify,
  suspendEscape = false,
}: StoryEditorModalProps) {
  const [editingField, setEditingField] = useState<Exclude<EditableField, 'eventType'> | null>(
    null
  );
  const [draftValue, setDraftValue] = useState('');
  const [activeTool, setActiveTool] = useState<ActiveTool>('none');
  const [musicMood, setMusicMood] = useState<MusicMood | 'all'>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const handleStoryAudioChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadCustomAudio) return;
    setIsUploadingAudio(true);
    try {
      await onUploadCustomAudio(file);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Ses dosyası yüklenemedi.'
      );
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const canUploadPhoto = Boolean(
    template.supportsCustomPhoto && template.categories.includes('Kişiye Özel')
  );

  useEffect(() => {
    if (!open) {
      setEditingField(null);
      setActiveTool('none');
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !suspendEscape) {
        if (editingField) {
          setEditingField(null);
        } else if (activeTool !== 'none') {
          setActiveTool('none');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, editingField, activeTool, onClose, suspendEscape]);

  useEffect(() => {
    if (editingField) {
      const t = window.setTimeout(() => {
        textInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(t);
    }
  }, [editingField]);

  if (!open) return null;

  const fontCss = getFontCss(data.fontFamily);
  const darkBg = isDarkColor(data.backgroundColor || '#FAF6EE');
  const hasPhotoBackdrop = Boolean(data.customPhoto || template.thumbnail);
  const isMonogramTemplate = template.id === 'custom-monogram-envelope';
  const monogram = extractMonogram(data.names);
  const { day, rest } = parseDisplayDate(data.date);
  const heading = getInvitationHeading(data.eventType);

  // Choose crisp readable text on the Story canvas
  const useLightText = hasPhotoBackdrop || darkBg;
  const textColor = useLightText ? '#FAF6EE' : '#1E1A16';
  const subTextColor = useLightText ? 'rgba(250, 246, 238, 0.88)' : 'rgba(30, 26, 22, 0.78)';
  const accentColor = data.themeColor || '#C5A56A';

  const openFieldEditor = (field: Exclude<EditableField, 'eventType'>) => {
    setActiveTool('none');
    setDraftValue(data[field] ?? '');
    setEditingField(field);
  };

  const commitFieldEditor = () => {
    if (!editingField) return;
    onChange({ [editingField]: draftValue.trim() });
    setEditingField(null);
  };

  const toggleTool = (tool: ActiveTool) => {
    setEditingField(null);
    setActiveTool((curr) => (curr === tool ? 'none' : tool));
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    try {
      const dataUrl = await compressUploadedPhoto(file);
      onChange({ customPhoto: dataUrl });
      onNotify('Fotoğrafınız davetiyeye eklendi.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Fotoğraf yüklenemedi.');
    } finally {
      setIsUploading(false);
    }
  };

  const backdropSrc = data.customPhoto || template.thumbnail;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hikaye tarzı davetiye düzenleyici"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#0D0B09]"
    >
      {/* Blurred outer atmosphere on larger screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-0 scale-110 bg-cover bg-center opacity-25 blur-3xl"
        style={{ backgroundImage: `url(${backdropSrc})` }}
      />

      {/* Full-bleed 9:16 Vertical Story Canvas */}
      <div
        className="relative flex h-full w-full flex-col overflow-hidden sm:h-[min(92dvh,820px)] sm:w-[min(94vw,430px)] sm:rounded-[34px] sm:border sm:border-white/15 sm:shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)]"
        style={{ backgroundColor: data.backgroundColor || '#1C1814' }}
      >
        {/* Background Layer */}
        {hasPhotoBackdrop ? (
          <>
            <img
              src={backdropSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: data.customPhoto ? 'center center' : template.thumbnailPosition || 'center center' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,13,10,0.58) 0%, rgba(16,13,10,0.34) 38%, rgba(16,13,10,0.48) 68%, rgba(16,13,10,0.78) 100%)',
              }}
            />
            {/* Subtle theme tint wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20 mix-blend-soft-light"
              style={{ backgroundColor: accentColor }}
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 25%, ${accentColor}22 0%, transparent 60%)`,
            }}
          />
        )}

        {/* Live Addon Effects (Sparkles / Petals / Butterflies / Confetti) */}
        <TemplateOverlayEffects
          addon={data.animationAddon}
          accent={accentColor}
        />

        {/* Top Bar */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-4 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Düzenleyiciyi kapat"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/38 text-white backdrop-blur-md transition-colors hover:bg-black/60"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[11px] font-medium tracking-[0.14em] text-white/90 drop-shadow-sm">
              {template.shortLabel}
            </p>
            <p className="text-[10px] text-white/65">Dokun ve düzenle</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-white px-4 text-xs font-semibold text-[#171513] shadow-md transition-transform active:scale-95"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Bitti</span>
          </button>
        </div>

        {/* Interactive Tap-to-Edit Invitation Content (Generous Centered Margins) */}
        <div
          className="relative z-10 flex flex-1 flex-col items-center justify-center px-10 py-6 text-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTool('none');
          }}
        >
          <div className="flex w-full max-w-[290px] flex-col items-center gap-4">
            {/* Auto Monogram Crest for Monogram Envelope */}
            {isMonogramTemplate && (
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full border border-white/50 bg-black/25 backdrop-blur-xs"
                style={{ fontFamily: fontCss, color: '#F5E4BE' }}
              >
                <span className="text-lg font-medium tracking-[0.08em]">{monogram}</span>
              </div>
            )}

            {/* Event Type Heading (Tap to pick) */}
            <button
              type="button"
              onClick={() => toggleTool('eventType')}
              className="group relative rounded-lg border border-dashed border-white/35 px-3 py-1 transition-all hover:border-white/80 hover:bg-white/10 active:scale-[0.98]"
            >
              <span
                className="text-[10.5px] font-medium uppercase tracking-[0.22em]"
                style={{
                  color: subTextColor,
                  textShadow: useLightText ? '0 1px 10px rgba(0,0,0,0.55)' : undefined,
                }}
              >
                {heading}
              </span>
            </button>

            {/* Names (Hero Tap-to-Edit) */}
            <button
              type="button"
              onClick={() => openFieldEditor('names')}
              className="group relative w-full rounded-xl border border-dashed border-white/35 px-3 py-2 transition-all hover:border-white/85 hover:bg-white/10 active:scale-[0.98]"
            >
              <span
                className="block break-words text-[38px] font-medium leading-[1.08] tracking-[0.01em] sm:text-[42px]"
                style={{
                  fontFamily: fontCss,
                  color: textColor,
                  textShadow: useLightText ? '0 2px 18px rgba(0,0,0,0.55)' : undefined,
                }}
              >
                {data.names || 'İsimleri Yazın'}
              </span>
            </button>

            {/* Delicate Hairline */}
            <div
              className="h-px w-12 rounded-full opacity-75"
              style={{ backgroundColor: accentColor }}
            />

            {/* Subtitle Message (Tap to edit + AI option inside) */}
            <button
              type="button"
              onClick={() => openFieldEditor('subtitle')}
              className="group relative w-full max-w-[260px] rounded-xl border border-dashed border-white/30 px-3 py-2 transition-all hover:border-white/80 hover:bg-white/10 active:scale-[0.98]"
            >
              <span
                className="block break-words text-[13.5px] leading-relaxed"
                style={{
                  fontFamily: fontCss,
                  color: subTextColor,
                  textShadow: useLightText ? '0 1px 12px rgba(0,0,0,0.65)' : undefined,
                }}
              >
                {data.subtitle || 'Davet mesajınızı dokunarak ekleyin...'}
              </span>
            </button>

            {/* Date & Time Row */}
            <div className="mt-1 flex w-full items-center justify-center gap-2 border-y border-white/25 py-3">
              <button
                type="button"
                onClick={() => openFieldEditor('date')}
                className="flex min-w-0 flex-1 flex-col items-center rounded-lg border border-dashed border-white/25 px-2 py-1 transition-all hover:border-white/80 hover:bg-white/10"
              >
                {day ? (
                  <>
                    <span
                      className="text-[24px] font-medium leading-none tabular-nums"
                      style={{
                        fontFamily: fontCss,
                        color: textColor,
                        textShadow: useLightText ? '0 1px 12px rgba(0,0,0,0.6)' : undefined,
                      }}
                    >
                      {day}
                    </span>
                    <span
                      className="mt-0.5 text-[10px] uppercase tracking-[0.14em]"
                      style={{ color: subTextColor }}
                    >
                      {rest}
                    </span>
                  </>
                ) : (
                  <span className="text-xs" style={{ color: textColor }}>
                    {data.date || 'Tarih Ekle'}
                  </span>
                )}
              </button>

              <div className="h-8 w-px shrink-0 bg-white/30" />

              <button
                type="button"
                onClick={() => openFieldEditor('time')}
                className="flex min-w-0 flex-1 items-center justify-center rounded-lg border border-dashed border-white/25 px-2 py-2 transition-all hover:border-white/80 hover:bg-white/10"
              >
                <span
                  className="break-words text-xs font-medium tracking-[0.06em]"
                  style={{
                    color: textColor,
                    textShadow: useLightText ? '0 1px 10px rgba(0,0,0,0.6)' : undefined,
                  }}
                >
                  {data.time || 'Saat Ekle'}
                </span>
              </button>
            </div>

            {/* Venue */}
            <button
              type="button"
              onClick={() => openFieldEditor('venue')}
              className="w-full max-w-[260px] rounded-lg border border-dashed border-white/30 px-3 py-1.5 transition-all hover:border-white/80 hover:bg-white/10"
            >
              <span
                className="block break-words text-[12.5px] font-medium tracking-[0.04em]"
                style={{
                  color: textColor,
                  textShadow: useLightText ? '0 1px 12px rgba(0,0,0,0.68)' : undefined,
                }}
              >
                {data.venue || 'Mekân ve Adres Ekle'}
              </span>
            </button>

            {/* Tappable Live Countdown Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = data.showCountdown === false;
                onChange({ showCountdown: next });
                onNotify(next ? 'Geri sayım açıldı.' : 'Geri sayım gizlendi.');
              }}
              className="mt-1 rounded-full transition-transform active:scale-95"
              title={data.showCountdown === false ? 'Geri sayımı göster' : 'Geri sayımı gizle'}
            >
              {data.showCountdown !== false ? (
                <CountdownTimer
                  date={data.date}
                  time={data.time}
                  accentColor={accentColor}
                  isDark={useLightText}
                />
              ) : (
                <span className="inline-flex items-center rounded-full border border-dashed border-white/35 px-3 py-1 text-[10.5px] font-medium text-white/75 hover:border-white/70 hover:text-white">
                  + Geri Sayım Ekle
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Right Floating IG Story Tool Rail */}
        <div className="pointer-events-auto absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleTool('font')}
            aria-label="Yazı tipi seç"
            title="Yazı Tipi"
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-95 ${
              activeTool === 'font'
                ? 'border-white bg-white text-[#171513] shadow-lg'
                : 'border-white/20 bg-black/40 text-white hover:bg-black/60'
            }`}
          >
            <Type className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => toggleTool('color')}
            aria-label="Renk seç"
            title="Renkler"
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-95 ${
              activeTool === 'color'
                ? 'border-white bg-white text-[#171513] shadow-lg'
                : 'border-white/20 bg-black/40 text-white hover:bg-black/60'
            }`}
          >
            <Palette className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => toggleTool('effect')}
            aria-label="Efekt seç"
            title="Efektler"
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-95 ${
              activeTool === 'effect'
                ? 'border-white bg-white text-[#171513] shadow-lg'
                : 'border-white/20 bg-black/40 text-white hover:bg-black/60'
            }`}
          >
            <Sparkles className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => toggleTool('music')}
            aria-label="Müzik seç"
            title="Müzik"
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-95 ${
              activeTool === 'music'
                ? 'border-white bg-white text-[#171513] shadow-lg'
                : 'border-white/20 bg-black/40 text-white hover:bg-black/60'
            }`}
          >
            <Music className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTool('none');
              onOpenAnimationPanel();
            }}
            aria-label="Geçiş animasyonları"
            title="Animasyon"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/40 text-[#EED5A3] backdrop-blur-md transition-all hover:bg-black/60 active:scale-95"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </button>

          {/* Photo upload strictly restricted to Kişiye Özel templates */}
          {canUploadPhoto && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                aria-label="Fotoğraf yükle"
                title="Fotoğraf Yükle"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#C5A56A]/85 text-[#171513] shadow-md backdrop-blur-md transition-all hover:bg-[#DFC48D] active:scale-95"
              >
                {isUploading ? (
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                ) : (
                  <ImagePlus className="h-[18px] w-[18px]" />
                )}
              </button>

              {data.customPhoto && (
                <button
                  type="button"
                  onClick={() => {
                    onChange({ customPhoto: undefined });
                    onNotify('Fotoğraf kaldırıldı.');
                  }}
                  aria-label="Fotoğrafı kaldır"
                  title="Fotoğrafı Kaldır"
                  className="flex h-9 w-9 self-center items-center justify-center rounded-full border border-white/20 bg-black/55 text-rose-200 backdrop-blur-md transition-all hover:bg-rose-900/70 active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Bottom Interactive Tool Tray (Appears when a tool chip is tapped) */}
        {activeTool !== 'none' && (
          <div className="relative z-20 mx-3 mb-2 rounded-2xl border border-white/15 bg-black/72 px-3.5 py-3 text-white backdrop-blur-xl animate-fade-in-soft">
            {activeTool === 'eventType' && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {EVENT_TYPES.map((type) => {
                  const active = data.eventType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        onChange({ eventType: type });
                        setActiveTool('none');
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-white text-[#171513]'
                          : 'bg-white/12 text-white/90 hover:bg-white/22'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            )}

            {activeTool === 'font' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-white/80">Yazı Tipi</span>
                  <button
                    type="button"
                    onClick={onOpenFontPicker}
                    className="rounded-full bg-[#DFC48D]/25 px-3 py-1 text-[11px] font-medium text-[#F5E4BE] transition-colors hover:bg-[#DFC48D]/40"
                  >
                    Tümünü Gör ({FONT_OPTIONS.length})
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                  {FONT_OPTIONS.map((font) => {
                    const active = data.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onChange({ fontFamily: font.id })}
                        className={`shrink-0 rounded-xl border px-3.5 py-2 text-center transition-colors ${
                          active
                            ? 'border-white bg-white text-[#171513]'
                            : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        <span
                          className={`block leading-none ${font.isScript ? 'text-[19px]' : 'text-sm'}`}
                          style={{ fontFamily: font.cssFamily }}
                        >
                          Aa
                        </span>
                        <span className="mt-1 block text-[10px] opacity-80 whitespace-nowrap">
                          {font.familyName.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTool === 'color' && (
              <div className="space-y-2.5">
                <div>
                  <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-white/70">
                    Vurgu Rengi
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    {THEME_SWATCHES.map((swatch) => {
                      const active = data.themeColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          onClick={() => onChange({ themeColor: swatch.hex })}
                          className={`h-8 w-8 shrink-0 rounded-full border-2 transition-transform ${
                            active ? 'scale-110 border-white shadow-md' : 'border-white/30'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div>
                  <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-white/70">
                    Zemin Rengi
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    {BACKGROUND_SWATCHES.map((swatch) => {
                      const active =
                        data.backgroundColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          onClick={() => onChange({ backgroundColor: swatch.hex })}
                          className={`h-8 w-8 shrink-0 rounded-full border-2 transition-transform ${
                            active ? 'scale-110 border-white shadow-md' : 'border-white/35'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTool === 'effect' && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {ADDON_OPTIONS.map((addon) => {
                  const active = data.animationAddon === addon.id;
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => onChange({ animationAddon: addon.id })}
                      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-white text-[#171513]'
                          : 'bg-white/12 text-white/90 hover:bg-white/22'
                      }`}
                    >
                      {addon.label}
                    </button>
                  );
                })}
              </div>
            )}

            {activeTool === 'music' && (
              <div className="space-y-2">
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.webm"
                  onChange={handleStoryAudioChange}
                  className="sr-only"
                  aria-label="Kendi müziğini yükle"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-white/85">
                    Fon Müziği ({MUSIC_TRACKS.length} hazır)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onUploadCustomAudio && (
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        disabled={isUploadingAudio}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DFC48D]/50 bg-[#DFC48D]/18 px-2.5 py-1 text-[11px] font-medium text-[#F2D9A6] hover:bg-[#DFC48D]/28 disabled:opacity-60"
                      >
                        {isUploadingAudio ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                        <span>Müzik Yükle</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/25"
                    >
                      {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      <span>{soundOn ? 'Kapat' : 'Çal'}</span>
                    </button>
                  </div>
                </div>

                {/* Mood Filter Chips */}
                <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                  {(
                    [
                      { id: 'all', label: 'Tümü' },
                      { id: 'romantic', label: 'Romantik' },
                      { id: 'cinematic', label: 'Sinematik' },
                      { id: 'fun', label: 'Eğlenceli' },
                    ] as const
                  ).map((tab) => {
                    const active = musicMood === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMusicMood(tab.id)}
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-[#DFC48D] text-[#171513]'
                            : 'bg-white/10 text-white/75 hover:bg-white/20'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                  {customAudioInfo && (
                    <div
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full pl-3 pr-1.5 py-1 text-xs font-medium transition-colors ${
                        customAudioInfo.active
                          ? 'bg-white text-[#171513]'
                          : 'bg-white/16 text-[#F2D9A6] hover:bg-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCustomMusic?.()}
                        className="max-w-[140px] truncate"
                      >
                        {customAudioInfo.name}
                      </button>
                      {onRemoveCustomAudio && (
                        <button
                          type="button"
                          onClick={() => onRemoveCustomAudio()}
                          aria-label="Özel müziği kaldır"
                          className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/15"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {MUSIC_TRACKS.filter((t) => musicMood === 'all' || t.mood === musicMood).map((track) => {
                    const active = !customAudioInfo?.active && (data.musicTrack ?? 'music-box') === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => onSelectMusicTrack(track.id)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#171513]'
                            : 'bg-white/12 text-white/90 hover:bg-white/22'
                        }`}
                      >
                        {track.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="relative z-20 flex items-center gap-2.5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-black/48 px-4 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/70 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 text-[#DFC48D]" />
            <span>Animasyonu Önizle</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#171513] shadow-lg transition-colors hover:bg-[#F5EFE4] whitespace-nowrap"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>İndir / Paylaş</span>
          </button>
        </div>

        {/* Centered IG Story Typing Overlay */}
        {editingField && (
          <div
            className="absolute inset-0 z-30 flex flex-col justify-between bg-black/76 px-5 backdrop-blur-md animate-fade-in-soft"
            style={{
              paddingTop: 'calc(0.9rem + env(safe-area-inset-top))',
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setEditingField(null)}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-white/80 hover:text-white"
              >
                Vazgeç
              </button>
              <span className="text-xs font-medium text-white/70">
                {FIELD_META[editingField].label}
              </span>
              <button
                type="button"
                onClick={commitFieldEditor}
                className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#171513]"
              >
                Tamam
              </button>
            </div>

            <div className="my-auto flex flex-col items-center gap-4">
              {FIELD_META[editingField].multiline ? (
                <textarea
                  ref={textInputRef as React.RefObject<HTMLTextAreaElement>}
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  maxLength={FIELD_META[editingField].maxLength}
                  rows={4}
                  placeholder={FIELD_META[editingField].placeholder}
                  className="w-full max-w-[320px] resize-none bg-transparent text-center text-[21px] leading-snug text-white placeholder:text-white/35 focus:outline-none"
                  style={{ fontFamily: fontCss }}
                />
              ) : (
                <input
                  ref={textInputRef as React.RefObject<HTMLInputElement>}
                  type="text"
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitFieldEditor();
                  }}
                  maxLength={FIELD_META[editingField].maxLength}
                  placeholder={FIELD_META[editingField].placeholder}
                  className={`w-full max-w-[320px] bg-transparent text-center text-white placeholder:text-white/35 focus:outline-none ${
                    editingField === 'names' ? 'text-[36px] leading-tight' : 'text-[24px]'
                  }`}
                  style={{ fontFamily: fontCss }}
                />
              )}

              {editingField === 'subtitle' && (
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onGenerateCopy}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFC48D]/45 bg-[#DFC48D]/15 px-4 py-1.5 text-xs font-medium text-[#F3DFB4] transition-colors hover:bg-[#DFC48D]/25 disabled:opacity-60"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isGenerating ? 'Yazılıyor...' : 'Otomatik Metin Öner'}</span>
                  </button>
                  {aiError && (
                    <p className="max-w-[280px] text-center text-[11px] text-rose-300">
                      {aiError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Font + Color Quick Strips inside Typing Overlay */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                <button
                  type="button"
                  onClick={onOpenFontPicker}
                  className="shrink-0 rounded-full border border-[#DFC48D]/55 bg-[#DFC48D]/20 px-3 py-1.5 text-[11px] font-medium text-[#F5E4BE]"
                >
                  Tümü ({FONT_OPTIONS.length})
                </button>
                {FONT_OPTIONS.filter((f) => f.recommended).map((font) => {
                  const active = data.fontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onChange({ fontFamily: font.id })}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs transition-colors ${
                        active
                          ? 'bg-white text-[#171513] font-semibold'
                          : 'bg-white/12 text-white/90 hover:bg-white/22'
                      }`}
                      style={{ fontFamily: font.cssFamily }}
                    >
                      {font.familyName.split(' ')[0]}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-2">
                {THEME_SWATCHES.slice(0, 6).map((swatch) => {
                  const active = data.themeColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={swatch.label}
                      onClick={() => onChange({ themeColor: swatch.hex })}
                      className={`h-7 w-7 rounded-full border-2 transition-transform ${
                        active ? 'scale-110 border-white' : 'border-white/30'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
