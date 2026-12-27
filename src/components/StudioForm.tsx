import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Clock, ImagePlus, Link2, Loader2, Music, Pause, Play, RefreshCw, RotateCcw, SlidersHorizontal, Trash2, Type, Upload } from 'lucide-react';
import {
  ADDON_OPTIONS,
  BACKGROUND_SWATCHES,
  EVENT_TYPES,
  extractMonogram,
  FONT_OPTIONS,
  MUSIC_TRACKS,
  THEME_SWATCHES,
  TRANSITION_OPTIONS,
  type InvitationData,
  type MusicMood,
  type MusicTrackId,
  type TemplateDefinition,
} from '../types/invitation';
import { getLocalizedTemplateMeta } from '../i18n/catalogLabels';
import {
  getLocalizedAddonLabel,
  getLocalizedBackgroundSwatchLabel,
  getLocalizedEventTypeLabel,
  getLocalizedFontLabel,
  getLocalizedMusicMoodLabel,
  getLocalizedMusicTrackMeta,
  getLocalizedThemeSwatchLabel,
  getLocalizedTransitionMeta,
} from '../i18n/studioLabels';
import { CustomAudioError, type CustomAudioErrorCode } from '../utils/customAudio';
import { compressUploadedPhoto, PhotoUploadError, type PhotoUploadErrorCode } from '../utils/photoUpload';
import { computeCountdownForTarget, resolveCountdownTarget } from '../utils/countdown';
import { resolveInvitationLocale } from '../i18n/invitation';
import { LOCALE_META } from '../routing/locales';
import {
  CURATED_IANA_TIMEZONES,
  evaluateDraftScheduleValidation,
  isDraftUserEdited,
} from '../utils/drafts';
import { InvitationLanguageSelector } from './InvitationLanguageSelector';
import { InvitationMessageSelector } from './InvitationMessageSelector';

export interface CustomAudioSummary {
  source: 'file' | 'url';
  name: string;
  detail: string;
  active: boolean;
}

interface StudioFormProps {
  template: TemplateDefinition;
  data: InvitationData;
  soundOn: boolean;
  customAudioInfo?: CustomAudioSummary | null;
  onChange: (patch: Partial<InvitationData>) => void;
  onSelectMusicTrack: (trackId: MusicTrackId) => void;
  onSelectCustomMusic?: () => void;
  onUploadCustomAudio?: (file: File) => Promise<void>;
  onSetCustomAudioUrl?: (url: string) => Promise<void>;
  onRemoveCustomAudio?: () => Promise<void>;
  onToggleSound: () => void;
  onResetDefaults: () => void;
  onRefreshSampleContent?: () => void;
  onOpenAnimationPanel?: () => void;
  onOpenFontPicker?: () => void;
}

const MUSIC_MOOD_TABS: MusicMood[] = ['romantic', 'cinematic', 'fun'];

export function StudioForm({
  template,
  data,
  soundOn,
  customAudioInfo = null,
  onChange,
  onSelectMusicTrack,
  onSelectCustomMusic,
  onUploadCustomAudio,
  onSetCustomAudioUrl,
  onRemoveCustomAudio,
  onToggleSound,
  onResetDefaults,
  onRefreshSampleContent,
  onOpenAnimationPanel,
  onOpenFontPicker,
}: StudioFormProps) {
  const { t } = useTranslation('studio');
  const { t: tCommon } = useTranslation('common');
  const { t: tCatalog } = useTranslation('catalog');
  const { t: tErrors } = useTranslation('errors');
  const [rippleKey, setRippleKey] = useState(0);
  const [lastClickedHex, setLastClickedHex] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<PhotoUploadErrorCode | 'uploadFailed' | null>(null);
  const [musicMoodTab, setMusicMoodTab] = useState<MusicMood>(() => {
    const found = MUSIC_TRACKS.find((track) => track.id === (data.musicTrack ?? 'music-box'));
    return found?.mood ?? 'romantic';
  });
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<
    CustomAudioErrorCode | 'uploadFailed' | 'linkFailed' | null
  >(null);
  const [showAudioUrlInput, setShowAudioUrlInput] = useState(false);
  const [audioUrlDraft, setAudioUrlDraft] = useState('');
  const [showSampleRefreshConfirm, setShowSampleRefreshConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeInvitationLocale = resolveInvitationLocale(data.invitationLocale);
  const activeInvitationLanguageName = LOCALE_META[activeInvitationLocale].label;
  const draftHasUserEdits = isDraftUserEdited(data);

  useEffect(() => {
    setShowSampleRefreshConfirm(false);
  }, [template.id, activeInvitationLocale]);
  const activeTrackId = data.musicTrack ?? 'music-box';
  const usingCustomMusic = Boolean(customAudioInfo?.active);
  const visibleTracks = MUSIC_TRACKS.filter((track) => track.mood === musicMoodTab);
  const templateMeta = getLocalizedTemplateMeta(tCatalog, template);

  const countdownSummary = (() => {
    const target = resolveCountdownTarget({
      date: data.date,
      time: data.time,
      eventDateIso: data.eventDateIso,
      eventTime24: data.eventTime24,
      eventTimeZone: data.eventTimeZone,
      invitationLocale: data.invitationLocale,
      draftSchemaVersion: data.draftSchemaVersion,
    });
    const snap = computeCountdownForTarget(target);
    if (!snap) return null;
    if (snap.status === 'today') return t('form.countdown.today');
    if (snap.status === 'past') return t('form.countdown.past');
    if (snap.days === 0) {
      return t('form.countdown.hoursLeft', { hours: snap.hours, minutes: snap.minutes });
    }
    return t('form.countdown.daysLeft', { days: snap.days, hours: snap.hours });
  })();

  const scheduleValidation = evaluateDraftScheduleValidation(data);
  const activeTimeZone = data.eventTimeZone?.trim() ?? '';
  const hasCustomTimeZoneOption =
    activeTimeZone.length > 0 &&
    !CURATED_IANA_TIMEZONES.some((tz) => tz.iana === activeTimeZone);

  const handleAudioFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadCustomAudio) return;
    setIsUploadingAudio(true);
    setAudioError(null);
    try {
      await onUploadCustomAudio(file);
    } catch (err) {
      setAudioError(err instanceof CustomAudioError ? err.code : 'uploadFailed');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleSaveAudioUrl = async () => {
    if (!onSetCustomAudioUrl) return;
    setIsUploadingAudio(true);
    setAudioError(null);
    try {
      await onSetCustomAudioUrl(audioUrlDraft);
      setAudioUrlDraft('');
      setShowAudioUrlInput(false);
    } catch (err) {
      setAudioError(err instanceof CustomAudioError ? err.code : 'linkFailed');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const allowsCustomPhoto = Boolean(
    template.supportsCustomPhoto && template.categories.includes('Kişiye Özel')
  );
  const isMonogramEnvelope = template.renderer === 'custom-monogram-envelope';
  const autoMonogram = extractMonogram(data.names, { locale: activeInvitationLocale });

  const canToggleWeddingSideIntro =
    template.renderer !== 'split-choice' &&
    !allowsCustomPhoto &&
    (data.eventType === 'Düğün' || data.eventType === 'Nikah');

  const handlePhotoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingPhoto(true);
    setPhotoError(null);
    try {
      const dataUrl = await compressUploadedPhoto(file);
      onChange({ customPhoto: dataUrl });
    } catch (err) {
      setPhotoError(err instanceof PhotoUploadError ? err.code : 'uploadFailed');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSelectSwatch = (hex: string) => {
    setLastClickedHex(hex);
    setRippleKey((k) => k + 1);
    onChange({ themeColor: hex });
  };

  return (
    <aside
      id="kisisellestir"
      aria-label={t('form.panelAriaLabel')}
      className="flex flex-col rounded-2xl border border-[#E4DFD7] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,21,19,0.2)] sm:p-6"
    >
      {/* Form Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#EFEBE3] pb-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.12em] text-[#8E7342]">
            {t('form.eyebrow')}
          </p>
          <h2 className="mt-1 truncate font-serif text-[25px] font-medium leading-tight text-[#171513]">
            {templateMeta.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[#E6E1D9] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#5D564C] transition-colors hover:border-[#171513] hover:bg-white hover:text-[#171513] whitespace-nowrap"
          title={t('form.resetTitle')}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{tCommon('actions.reset')}</span>
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {/* Bağımsız Davetiye Dili Seçici */}
        <InvitationLanguageSelector
          value={data.invitationLocale}
          onChange={(invitationLocale) => onChange({ invitationLocale })}
        />

        {/* Açık onaylı örnek metin yenileme seçeneği */}
        {onRefreshSampleContent && (
          <div className="-mt-1.5">
            {!showSampleRefreshConfirm ? (
              <button
                type="button"
                onClick={() => setShowSampleRefreshConfirm(true)}
                className="inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-[11.5px] font-medium text-[#5A5247] transition-colors hover:border-[#C5B49A] hover:bg-white hover:text-[#171513]"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#8E7342]" />
                  <span className="truncate">
                    {t('form.sampleRefresh.triggerButton', {
                      language: activeInvitationLanguageName,
                    })}
                  </span>
                </span>
                <span className="shrink-0 text-[10.5px] font-semibold text-[#8E7342]">
                  {activeInvitationLanguageName}
                </span>
              </button>
            ) : (
              <div
                role="region"
                aria-label={t('form.sampleRefresh.confirmTitle', {
                  language: activeInvitationLanguageName,
                })}
                className="rounded-xl border border-[#DEC9A4] bg-[#FDF9F1] p-3.5 text-[11.5px] leading-relaxed text-[#4F473D]"
              >
                <p className="font-semibold text-[#171513]">
                  {t('form.sampleRefresh.confirmTitle', {
                    language: activeInvitationLanguageName,
                  })}
                </p>
                <p className="mt-1">
                  {draftHasUserEdits
                    ? t('form.sampleRefresh.confirmBodyEdited')
                    : t('form.sampleRefresh.confirmBodyClean')}
                </p>
                <p className="mt-1 text-[11px] text-[#756A5C]">
                  {t('form.sampleRefresh.preserveNotice')}
                </p>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSampleRefreshConfirm(false)}
                    className="rounded-lg border border-[#DCD4C6] bg-white px-3 py-1.5 text-[11px] font-medium text-[#5A5247] transition-colors hover:border-[#171513] hover:text-[#171513]"
                  >
                    {t('form.sampleRefresh.cancelAction')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRefreshSampleContent();
                      setShowSampleRefreshConfirm(false);
                    }}
                    className="rounded-lg bg-[#171513] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F2] transition-colors hover:bg-[#332E29]"
                  >
                    {t('form.sampleRefresh.confirmAction')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Etkinlik Türü */}
        <div>
          <label
            htmlFor="event-type"
            className="mb-1.5 block text-xs font-medium text-[#4A463F]"
          >
            {t('form.eventType')}
          </label>
          <select
            id="event-type"
            value={data.eventType}
            onChange={(e) => onChange({ eventType: e.target.value })}
            className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
          >
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {getLocalizedEventTypeLabel(t, type)}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Kız Tarafı / Erkek Tarafı Opening Toggle */}
        {canToggleWeddingSideIntro && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#E5E2DA] bg-[#FAF9F6] px-3 py-2.5 transition-colors hover:border-[#CFCBC1]">
            <div className="min-w-0">
              <span className="block text-xs font-medium text-[#1D1C1A]">
                {t('form.sideChoiceLabel')}
              </span>
              <span className="block text-[11px] text-[#6B665D]">
                {t('form.sideChoiceHint')}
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
            {t('form.names')}
          </label>
          <input
            id="invitation-names"
            type="text"
            dir="auto"
            value={data.names}
            onChange={(e) => onChange({ names: e.target.value })}
            placeholder={t('form.namesPlaceholder')}
            className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] placeholder:text-[#9A9286] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
          />
          {isMonogramEnvelope && (
            <p className="mt-1.5 text-[11px] text-[#756D62]">
              {t('form.monogramGenerated')}{' '}
              <strong className="font-semibold text-[#8E7342]">
                <bdi dir="auto">{autoMonogram}</bdi>
              </strong>
            </p>
          )}
        </div>

        {/* Fotoğraf Yükleme — YALNIZCA Kişiye Özel bölümündeki şablonlarda görünür */}
        {allowsCustomPhoto && (
          <div className="rounded-xl border border-[#E2D8C7] bg-[#FAF7F1] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171513]">
                <ImagePlus className="h-3.5 w-3.5 text-[#8E7342]" />
                <span>{t('form.photoSectionTitle')}</span>
              </span>
              <span className="text-[11px] text-[#7B7266]">{t('form.photoSectionHint')}</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileChange}
              className="sr-only"
              aria-label={t('form.photoInputAria')}
            />

            {data.customPhoto ? (
              <div className="flex items-center gap-3">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#DCD2C0] bg-white shadow-xs">
                  <img
                    src={data.customPhoto}
                    alt={t('form.photoAlt')}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#CFC5B4] bg-white px-3.5 py-1.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] disabled:opacity-60 whitespace-nowrap"
                  >
                    {isUploadingPhoto ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>{t('form.photoPreparing')}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        <span>{t('form.photoChange')}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoError(null);
                      onChange({ customPhoto: undefined });
                    }}
                    className="inline-flex min-h-[32px] items-center justify-center gap-1.5 text-[11px] font-medium text-[#7A3B46] transition-opacity hover:opacity-75 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('form.photoRemove')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="flex min-h-[84px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C7B9A0] bg-white/80 px-4 py-3 text-center transition-colors hover:border-[#8E7342] hover:bg-white disabled:opacity-60"
              >
                {isUploadingPhoto ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-[#8E7342]" />
                    <span className="text-xs font-medium text-[#171513]">{t('form.photoPreparingFull')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-[#8E7342]" />
                    <span className="text-xs font-medium text-[#171513]">{t('form.photoUpload')}</span>
                    <span className="text-[11px] text-[#7B7266]">
                      {t('form.photoDropHint')}
                    </span>
                  </>
                )}
              </button>
            )}

            {photoError && (
              <p
                role="alert"
                className="mt-2 rounded-lg border border-[#E7C2C2] bg-[#FDF5F5] px-3 py-2 text-[11px] text-[#8E2B2B]"
              >
                {tErrors(`photo.${photoError}`)}
              </p>
            )}
          </div>
        )}

        {/* Davetiye Mesajı: 3 Hazır Mesaj + Kişiye Özel Mesaj */}
        <InvitationMessageSelector
          data={data}
          onChange={onChange}
          textareaId="invitation-subtitle"
        />

        {/* Tarih & Saat */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="invitation-date"
              className="mb-1.5 block text-xs font-medium text-[#4A463F]"
            >
              {t('form.date')}
            </label>
            <input
              id="invitation-date"
              type="text"
              dir="auto"
              value={data.date}
              onChange={(e) => onChange({ date: e.target.value })}
              placeholder={t('form.datePlaceholder')}
              className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] tabular-nums placeholder:text-[#9A9286] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="invitation-time"
              className="mb-1.5 block text-xs font-medium text-[#4A463F]"
            >
              {t('form.time')}
            </label>
            <input
              id="invitation-time"
              type="text"
              dir="auto"
              value={data.time}
              onChange={(e) => onChange({ time: e.target.value })}
              placeholder={t('form.timePlaceholder')}
              className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] tabular-nums placeholder:text-[#9A9286] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Etkinlik Saat Dilimi (IANA) ve Tarih/Saat Doğrulaması */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="invitation-timezone"
              className="text-xs font-medium text-[#4A463F]"
            >
              {t('form.timeZoneLabel')}
            </label>
            <span className="text-[11px] text-[#7D7466]">
              {t('form.timeZoneHint')}
            </span>
          </div>
          <select
            id="invitation-timezone"
            dir="ltr"
            value={activeTimeZone}
            onChange={(e) =>
              onChange({ eventTimeZone: e.target.value || undefined })
            }
            className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
          >
            <option value="">{t('form.timeZonePlaceholder')}</option>
            {hasCustomTimeZoneOption && (
              <option value={activeTimeZone}>{activeTimeZone}</option>
            )}
            {CURATED_IANA_TIMEZONES.map((tz) => (
              <option key={tz.iana} value={tz.iana}>
                {tz.label}
              </option>
            ))}
          </select>

          {scheduleValidation && (
            <p
              role={scheduleValidation.severity === 'error' ? 'alert' : 'status'}
              className={
                scheduleValidation.severity === 'error'
                  ? 'mt-2 rounded-lg border border-[#E7C2C2] bg-[#FDF5F5] px-3 py-2 text-[11px] leading-relaxed text-[#8E2B2B]'
                  : 'mt-2 rounded-lg border border-[#E6D9BE] bg-[#FBF7EE] px-3 py-2 text-[11px] leading-relaxed text-[#6E5629]'
              }
            >
              {t(`form.scheduleValidation.${scheduleValidation.code}`)}
            </p>
          )}
        </div>

        {/* Geri Sayım Sayacı Toggle */}
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] px-3.5 py-2.5 transition-colors hover:border-[#C5B79E]">
          <div className="flex min-w-0 items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-[#8E7342]" />
            <div className="min-w-0">
              <span className="block text-xs font-medium text-[#171513]">
                {t('form.countdownLabel')}
              </span>
              <span className="block truncate text-[11px] text-[#756D62]">
                {countdownSummary ?? t('form.countdownAutoHint')}
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={data.showCountdown !== false}
            onChange={(e) => onChange({ showCountdown: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[#171513]"
          />
        </label>

        {/* Mekân */}
        <div>
          <label
            htmlFor="invitation-venue"
            className="mb-1.5 block text-xs font-medium text-[#4A463F]"
          >
            {t('form.venueLabel')}
          </label>
          <input
            id="invitation-venue"
            type="text"
            dir="auto"
            value={data.venue}
            onChange={(e) => onChange({ venue: e.target.value })}
            placeholder={t('form.venuePlaceholder')}
            className="w-full rounded-xl border border-[#DFD9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#171513] placeholder:text-[#9A9286] transition-colors focus:border-[#171513] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Animated Theme Color Swatches */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A463F]">{t('form.themeColor')}</span>
            <span className="text-xs text-[#757067] tabular-nums uppercase">
              {(() => {
                const match = THEME_SWATCHES.find(
                  (s) => s.hex.toLowerCase() === data.themeColor.toLowerCase()
                );
                return match ? (
                  getLocalizedThemeSwatchLabel(t, match)
                ) : (
                  <bdi dir="ltr">{data.themeColor}</bdi>
                );
              })()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {THEME_SWATCHES.map((swatch) => {
              const isSelected =
                data.themeColor.toLowerCase() === swatch.hex.toLowerCase();
              const isPulsing = isSelected && lastClickedHex === swatch.hex;
              const swatchLabel = getLocalizedThemeSwatchLabel(t, swatch);

              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => handleSelectSwatch(swatch.hex)}
                  aria-label={swatchLabel}
                  title={swatchLabel}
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
              title={t('form.customThemeColor')}
            >
              <span>+</span>
              <input
                type="color"
                value={data.themeColor}
                onChange={(e) => handleSelectSwatch(e.target.value)}
                className="sr-only"
                aria-label={t('form.customThemeColor')}
              />
            </label>
          </div>
        </div>

        {/* Arka Plan Rengi */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A463F]">{t('form.backgroundColor')}</span>
            <span className="text-xs text-[#757067]">
              {(() => {
                const match = BACKGROUND_SWATCHES.find(
                  (s) => s.hex.toLowerCase() === (data.backgroundColor ?? '').toLowerCase()
                );
                return match ? (
                  getLocalizedBackgroundSwatchLabel(t, match)
                ) : (
                  <bdi dir="ltr">{data.backgroundColor}</bdi>
                );
              })()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {BACKGROUND_SWATCHES.map((swatch) => {
              const isSelected =
                (data.backgroundColor ?? '').toLowerCase() === swatch.hex.toLowerCase();
              const swatchLabel = getLocalizedBackgroundSwatchLabel(t, swatch);
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onChange({ backgroundColor: swatch.hex })}
                  aria-label={t('form.backgroundColorAria', { label: swatchLabel })}
                  title={swatchLabel}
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
              title={t('form.customBackgroundColor')}
            >
              <span>+</span>
              <input
                type="color"
                value={data.backgroundColor}
                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                className="sr-only"
                aria-label={t('form.customBackgroundColor')}
              />
            </label>
          </div>
        </div>

        {/* Yazı Fontu — Active font launcher + quick picks */}
        <div className="border-t border-[#ECEAE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A463F]">{t('form.fontSectionLabel')}</span>
            <span className="text-[11px] text-[#7D7466]">
              {t('form.fontOptionsCount', { count: FONT_OPTIONS.length })}
            </span>
          </div>

          {(() => {
            const currentFont =
              FONT_OPTIONS.find((f) => f.id === data.fontFamily) ?? FONT_OPTIONS[0];
            const quickFonts = FONT_OPTIONS.filter((f) => f.recommended).slice(0, 6);
            return (
              <div className="space-y-2">
                {onOpenFontPicker && (
                  <button
                    type="button"
                    onClick={onOpenFontPicker}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[#DFD6C7] bg-[#FAF7F1] px-3.5 py-2.5 text-start transition-colors hover:border-[#8E7342] hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Type className="h-4 w-4 shrink-0 text-[#8E7342]" />
                      <div className="min-w-0">
                        <span
                          className={`block truncate text-[#171513] ${
                            currentFont.isScript ? 'text-[22px] leading-tight' : 'text-[16px] leading-tight'
                          }`}
                          style={{ fontFamily: currentFont.cssFamily }}
                        >
                          <bdi dir="ltr">{currentFont.familyName}</bdi>
                        </span>
                        <span className="block truncate text-[11px] text-[#756D62]">
                          {t('form.fontDiscoverHint', {
                            label: getLocalizedFontLabel(t, currentFont),
                          })}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#8E7342] whitespace-nowrap">
                      <span>{t('form.fontChange')}</span>
                      <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {quickFonts.map((font) => {
                    const active = data.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onChange({ fontFamily: font.id })}
                        className={`flex min-h-[50px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors ${
                          active
                            ? 'border-[#171513] bg-[#171513] text-[#FAF7F2] shadow-xs'
                            : 'border-[#E4DFD7] bg-[#FAF8F5] text-[#171513] hover:border-[#B5AA99]'
                        }`}
                      >
                        <span
                          className={`${font.isScript ? 'text-[19px]' : 'text-[15px]'} leading-none`}
                          style={{ fontFamily: font.cssFamily }}
                        >
                          Aa
                        </span>
                        <span
                          className={`mt-1 w-full truncate text-[10px] ${
                            active ? 'text-[#E7D3A8]' : 'text-[#6E665B]'
                          }`}
                        >
                          {font.familyName.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Animasyon Geçişi Panel Tetikleyici + Eklenti */}
        <div className="border-t border-[#EFEBE3] pt-4">
          {onOpenAnimationPanel && (
            <button
              type="button"
              onClick={onOpenAnimationPanel}
              className="mb-4 flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-[#DFD6C7] bg-[#FAF7F1] px-3.5 py-2.5 text-start transition-colors hover:border-[#8E7342] hover:bg-white"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#8E7342]" />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#171513]">
                    {t('form.transitionCardTitle')}
                  </span>
                  <span className="block truncate text-[11px] text-[#756D62]">
                    {(() => {
                      const activeTransition =
                        TRANSITION_OPTIONS.find(
                          (item) => item.id === (data.transitionEffect ?? 'smooth-dissolve')
                        ) ?? TRANSITION_OPTIONS[0];
                      return getLocalizedTransitionMeta(t, activeTransition).label;
                    })()}
                    {' · '}
                    {t('form.transitionIntensitySummary', {
                      value: data.transitionIntensity ?? 70,
                    })}
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-[#8E7342] whitespace-nowrap">
                {t('form.select')}
              </span>
            </button>
          )}

          <span className="mb-2.5 block text-xs font-medium text-[#4A463F]">
            {t('form.addonLabel')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ADDON_OPTIONS.map((addon) => {
              const active = data.animationAddon === addon.id;
              return (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => onChange({ animationAddon: addon.id })}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                      : 'border-[#E4DFD7] bg-[#FAF8F5] text-[#4E4840] hover:border-[#B5AA99] hover:text-[#171513]'
                  }`}
                >
                  {getLocalizedAddonLabel(t, addon)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Müzik Seçimi: Romantik, Sinematik, Eğlenceli + Kendi Müziğini Ekle */}
        <div className="border-t border-[#EFEBE3] pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A463F]">
              <Music className="h-3.5 w-3.5 text-[#8E7342]" />
              <span>{t('music.panelTitle')}</span>
              <span className="text-[11px] font-normal text-[#8E8577]">
                {t('music.presetCount', { count: MUSIC_TRACKS.length })}
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                soundOn
                  ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                  : 'border-[#DCD5C9] bg-[#FAF8F5] text-[#171513] hover:border-[#171513]'
              }`}
            >
              {soundOn ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>{t('music.stop')}</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>{t('music.listen')}</span>
                </>
              )}
            </button>
          </div>

          {/* Mood Tabs */}
          <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-xl border border-[#E7E1D6] bg-[#F6F2EB] p-1">
            {MUSIC_MOOD_TABS.map((moodId) => {
              const selected = musicMoodTab === moodId;
              return (
                <button
                  key={moodId}
                  type="button"
                  onClick={() => setMusicMoodTab(moodId)}
                  className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-white text-[#171513] shadow-xs'
                      : 'text-[#6D655A] hover:text-[#171513]'
                  }`}
                >
                  {getLocalizedMusicMoodLabel(t, moodId)}
                </button>
              );
            })}
          </div>

          {/* Tracks for Selected Mood */}
          <div className="grid grid-cols-2 gap-1.5">
            {visibleTracks.map((track) => {
              const active = !usingCustomMusic && activeTrackId === track.id;
              const trackMeta = getLocalizedMusicTrackMeta(t, track);
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectMusicTrack(track.id)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-start transition-colors ${
                    active
                      ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                      : 'border-[#E4DFD7] bg-[#FAF8F5] text-[#171513] hover:border-[#B5AA99]'
                  }`}
                >
                  <span className="w-full truncate text-[11px] font-medium leading-tight">
                    {trackMeta.label}
                  </span>
                  <span
                    className={`mt-0.5 w-full truncate text-[10px] ${
                      active ? 'text-[#E7D3A8]' : 'text-[#756D62]'
                    }`}
                  >
                    {trackMeta.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Kendi Müziğini Ekle */}
          <div className="mt-3 rounded-xl border border-[#E2D8C7] bg-[#FAF7F1] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171513]">
                <Upload className="h-3.5 w-3.5 text-[#8E7342]" />
                <span>{t('music.custom.sectionTitle')}</span>
              </span>
              <span className="text-[10px] text-[#7B7266]">
                <bdi dir="ltr">{t('music.custom.formatsHint')}</bdi>
              </span>
            </div>

            <input
              ref={audioFileInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.webm"
              onChange={handleAudioFileChange}
              className="sr-only"
              aria-label={t('music.custom.inputAria')}
            />

            {customAudioInfo ? (
              <div
                className={`mb-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                  customAudioInfo.active
                    ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                    : 'border-[#D9CFC0] bg-white text-[#171513]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (customAudioInfo.active) {
                      onToggleSound();
                    } else {
                      onSelectCustomMusic?.();
                    }
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2 text-start"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      customAudioInfo.active
                        ? 'bg-[#C5A56A] text-[#171513]'
                        : 'bg-[#F0EAE0] text-[#171513]'
                    }`}
                  >
                    {customAudioInfo.active && soundOn ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate text-[11px] font-medium leading-tight">
                      <bdi dir="auto">{customAudioInfo.name}</bdi>
                    </span>
                    <span
                      className={`block truncate text-[10px] ${
                        customAudioInfo.active ? 'text-[#E7D3A8]' : 'text-[#756D62]'
                      }`}
                    >
                      {customAudioInfo.active
                        ? t('music.custom.activePrefix')
                        : t('music.custom.tapToSelectPrefix')}
                      {customAudioInfo.detail}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAudioError(null);
                    onRemoveCustomAudio?.();
                  }}
                  aria-label={t('music.custom.removeAria')}
                  title={t('music.custom.removeAria')}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                    customAudioInfo.active
                      ? 'text-white/75 hover:bg-white/15 hover:text-white'
                      : 'text-[#8E4B4B] hover:bg-[#FDF2F2]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => audioFileInputRef.current?.click()}
                disabled={isUploadingAudio}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#CFC5B4] bg-white px-3 py-1.5 text-[11px] font-medium text-[#171513] transition-colors hover:border-[#171513] disabled:opacity-60 whitespace-nowrap"
              >
                {isUploadingAudio ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{t('music.custom.uploading')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 text-[#8E7342]" />
                    <span>
                      {customAudioInfo
                        ? t('music.custom.replaceFile')
                        : t('music.custom.uploadFromDevice')}
                    </span>
                  </>
                )}
              </button>

              {onSetCustomAudioUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAudioUrlInput((prev) => !prev);
                    setAudioError(null);
                  }}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    showAudioUrlInput
                      ? 'border-[#171513] bg-[#171513] text-[#FAF7F2]'
                      : 'border-[#CFC5B4] bg-white text-[#534B41] hover:border-[#171513] hover:text-[#171513]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>{t('music.custom.linkButton')}</span>
                </button>
              )}
            </div>

            {showAudioUrlInput && (
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="url"
                  dir="ltr"
                  value={audioUrlDraft}
                  onChange={(e) => setAudioUrlDraft(e.target.value)}
                  placeholder={t('music.custom.urlInputPlaceholder')}
                  className="min-w-0 flex-1 rounded-lg border border-[#D7CEBF] bg-white px-2.5 py-2 text-[11px] text-[#171513] placeholder:text-[#9A9286] focus:border-[#171513] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveAudioUrl}
                  disabled={isUploadingAudio || !audioUrlDraft.trim()}
                  className="inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-lg bg-[#171513] px-3 text-[11px] font-medium text-[#FAF7F2] transition-colors hover:bg-[#312C27] disabled:opacity-50"
                >
                  {t('music.custom.addButton')}
                </button>
              </div>
            )}

            {audioError && (
              <p
                role="alert"
                className="mt-2 rounded-lg border border-[#E7C2C2] bg-[#FDF5F5] px-2.5 py-1.5 text-[11px] text-[#8E2B2B]"
              >
                {tErrors(`audio.${audioError}`)}
              </p>
            )}

            <p className="mt-2 text-[10px] leading-relaxed text-[#7A7165]">
              {t('music.custom.storageNote')}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-5 border-t border-[#ECEAE3] pt-3.5 text-xs leading-relaxed text-[#7A756C]">
        {t('form.footerLiveNote')}
      </p>
    </aside>
  );
}
