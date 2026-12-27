import type { MusicMood, MusicTrackId } from '../utils/audio';
import { normalizeLocale } from '../routing/locales';
import { arInvitationCopy } from '../i18n/invitation/locales/ar';
import { deInvitationCopy } from '../i18n/invitation/locales/de';
import { enInvitationCopy } from '../i18n/invitation/locales/en';
import { esInvitationCopy } from '../i18n/invitation/locales/es';
import { itInvitationCopy } from '../i18n/invitation/locales/it';
import { ruInvitationCopy } from '../i18n/invitation/locales/ru';
import { trInvitationCopy } from '../i18n/invitation/locales/tr';
import type {
  InvitationDictionary,
  InvitationEventTypeKey,
  InvitationLocale,
} from '../i18n/invitation/types';
import type { InvitationSubtitleMode } from '../i18n/invitation/presetMessages';

export type { InvitationLocale, InvitationSubtitleMode, MusicMood, MusicTrackId };

export type EventCategory =
  | 'Düğün'
  | 'Nikah'
  | 'Baby Shower'
  | 'Doğum Günü'
  | 'Kişiye Özel';

export type TemplateId =
  | 'cream-butterfly'
  | 'bosphorus-cinema-wedding'
  | 'villa-candlelight-wedding'
  | 'side-choice-wedding'
  | 'silk-ribbon-letter'
  | 'polaroid-wedding'
  | 'starry-lantern-wedding'
  | 'destination-passport'
  | 'eucalyptus-envelope'
  | 'wrought-iron-arch'
  | 'stage-curtain'
  | 'frosted-veil'
  | 'nikah-eucalyptus'
  | 'nikah-seal'
  | 'baby-shower'
  | 'cloud-baby-shower'
  | 'gift-box-baby'
  | 'birthday-garden'
  | 'polaroid-birthday'
  | 'puppy-chick-birthday'
  | 'cinema-gala-birthday'
  | 'custom-cinema-shimmer'
  | 'custom-monogram-envelope';

export type TemplateRenderer =
  | 'cream-butterfly'
  | 'split-choice'
  | 'eucalyptus-envelope'
  | 'wrought-iron-arch'
  | 'stage-curtain'
  | 'gift-box'
  | 'frosted-veil'
  | 'wax-letter-fold'
  | 'polaroid-frame'
  | 'starry-lantern'
  | 'passport-boarding'
  | 'cloud-cradle'
  | 'pet-friends-birthday'
  | 'cinema-gala'
  | 'cinematic-wedding'
  | 'custom-cinema-shimmer'
  | 'custom-monogram-envelope';

export type DeviceMode = 'mobile' | 'tablet' | 'web';

export type SplitSideChoice = 'left' | 'right' | null;

export type InvitationFontId =
  | 'cormorant'
  | 'playfair'
  | 'lora'
  | 'eb-garamond'
  | 'bodoni-moda'
  | 'libre-baskerville'
  | 'cinzel'
  | 'marcellus'
  | 'poiret-one'
  | 'great-vibes'
  | 'alex-brush'
  | 'parisienne'
  | 'allura'
  | 'sacramento'
  | 'jakarta'
  | 'dm-sans'
  | 'montserrat'
  | 'outfit';

export type FontCategoryId = 'all' | 'serif' | 'script' | 'sans' | 'display';

export type AnimationAddonId =
  | 'none'
  | 'sparkles'
  | 'petals'
  | 'butterflies'
  | 'confetti';

export type TransitionSpeedId = 'slow' | 'normal' | 'fast';

export type TransitionGroupId = 'basic' | 'motion' | 'cinematic' | 'creative';

export type TransitionEffectId =
  | 'smooth-dissolve'
  | 'fade'
  | 'dip-black'
  | 'dip-white'
  | 'cut'
  | 'slide'
  | 'swipe'
  | 'zoom-in'
  | 'zoom-out'
  | 'whip-pan'
  | 'spin'
  | 'glide'
  | 'blur'
  | 'light-leak'
  | 'lens-flare'
  | 'film-burn'
  | 'circular-wipe'
  | 'shape-wipe'
  | 'morph'
  | 'parallax';

export type TransitionDirection = 'left' | 'right' | 'up' | 'down';

export interface TransitionOption {
  id: TransitionEffectId;
  group: TransitionGroupId;
  label: string;
  description: string;
  supportsDirection?: boolean;
}

export type SampleEditableField = 'names' | 'subtitle' | 'date' | 'time' | 'venue';

export interface DraftContentOrigin {
  /** Locale whose default sample text initially seeded (or last refreshed) the draft. */
  sampleLocale: InvitationLocale;
  /** Explicit list of sample text fields modified by the user. */
  userEditedFields: SampleEditableField[];
  /** True whenever the user has edited any text field or the draft predates origin tracking. */
  hasUserEdits: boolean;
}

export interface InvitationData {
  eventType: string;
  names: string;
  subtitle: string;
  date: string;
  time: string;
  venue: string;
  themeColor: string;
  backgroundColor: string;
  fontFamily: InvitationFontId;
  animationAddon: AnimationAddonId;
  musicTrack?: MusicTrackId;
  customMusicName?: string;
  customMusicUrl?: string;
  useCustomMusic?: boolean;
  showSideChoiceIntro?: boolean;
  showCountdown?: boolean;
  customPhoto?: string;
  transitionEffect?: TransitionEffectId;
  transitionDirection?: TransitionDirection;
  transitionIntensity?: number; // 20 - 100
  transitionSpeedScale?: number; // optional custom multiplier (0.9 - 4.0)
  transitionReverse?: boolean;
  invitationLocale?: InvitationLocale;
  eventDateIso?: string;
  eventTime24?: string;
  eventTimeZone?: string;
  /** Undefined for legacy pre-10.2.5 records; 2 for new multilingual/timezone-aware drafts. */
  draftSchemaVersion?: number;
  /** Explicit provenance tracking for user-edited fields vs localized sample defaults. */
  contentOrigin?: DraftContentOrigin;
  /** Local studio draft state for preset vs custom invitation message selection (never serialized to share URLs). */
  subtitlePresetMode?: InvitationSubtitleMode;
  /** Preserves user's custom invitation message when switching between preset messages. */
  customSubtitleDraft?: string;
}

export interface MusicTrackOption {
  id: MusicTrackId;
  mood: MusicMood;
  label: string;
  subtitle: string;
}

export interface ThemeSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface FontOption {
  id: InvitationFontId;
  label: string;
  familyName: string;
  category: Exclude<FontCategoryId, 'all'>;
  cssFamily: string;
  sample: string;
  recommended?: boolean;
  isScript?: boolean;
}

export interface FontStylePreset {
  id: string;
  label: string;
  subtitle: string;
  fontId: InvitationFontId;
  sample: string;
  themeColor?: string;
}

export interface AddonOption {
  id: AnimationAddonId;
  label: string;
}

export interface SpeedOption {
  id: TransitionSpeedId;
  label: string;
  scale: number;
}

export interface TemplateDefinition {
  id: TemplateId;
  renderer: TemplateRenderer;
  splitVariant?: 'wedding-sides' | 'baby-shower';
  cinemaVariant?: 'bosphorus' | 'candlelight';
  categories: EventCategory[];
  name: string;
  shortLabel: string;
  categoryLabel: string;
  description: string;
  thumbnail: string;
  thumbnailPosition?: string;
  supportsCustomPhoto?: boolean;
  defaults: InvitationData;
}

export const ASSETS = {
  creamButterfly: '/src/assets/images/cream_butterfly_motif_1797873291979.jpg',
  babyBoyStreet: '/src/assets/images/baby_shower_boy_street_1797873295483.jpg',
  babyGirlStreet: '/src/assets/images/baby_shower_girl_street_1797873293736.jpg',
  eucalyptusCouple: '/src/assets/images/eucalyptus_couple_illustration_1797873295193.jpg',
  floralArchCouple: '/src/assets/images/floral_arch_couple_1797873294849.jpg',
  eucalyptusFrame: '/src/assets/images/eucalyptus_branch_frame_1797873296369.jpg',
  polaroidCouple: '/src/assets/images/polaroid_couple_vintage_1797879438614.jpg',
  starryLanterns: '/src/assets/images/starry_night_lanterns_1797879438688.jpg',
  gardenParty: '/src/assets/images/botanical_vinyl_party_1797879439353.jpg',
  cloudBaby: '/src/assets/images/crescent_baby_clouds_1797879439600.jpg',
  olivePassport: '/src/assets/images/olive_branch_passport_1797879440469.jpg',
  puppyBirthday: '/src/assets/images/puppy_kitten_chick_birthday_1797880945720.jpg',
  cinemaGala: '/src/assets/images/cinema_gala_birthday_1797880944382.jpg',
  bosphorusCinema: '/src/assets/images/bosphorus_sunset_cinema_wedding_1797881346596.jpg',
  candlelightCinema: '/src/assets/images/villa_candlelight_cinema_wedding_1797881348724.jpg',
  customCinemaShimmer: '/src/assets/images/custom_cinema_shimmer_bg_1798055763505.jpg',
  customMonogramEnvelope: '/src/assets/images/custom_monogram_envelope_art_1798055763296.jpg',
} as const;

export const MUSIC_TRACKS: MusicTrackOption[] = [
  // Romantik
  {
    id: 'music-box',
    mood: 'romantic',
    label: 'Müzik Kutusu',
    subtitle: 'Zarif ve nostaljik',
  },
  {
    id: 'piano-waltz',
    mood: 'romantic',
    label: 'Piyano Valsi',
    subtitle: 'Sıcak 3/4 ritim',
  },
  {
    id: 'harp-serenade',
    mood: 'romantic',
    label: 'Gece Arpı',
    subtitle: 'Yumuşak arpejler',
  },
  {
    id: 'violin-romance',
    mood: 'romantic',
    label: 'Keman Romansı',
    subtitle: 'Duygusal yaylı ezgi',
  },
  {
    id: 'sunset-guitar',
    mood: 'romantic',
    label: 'Akustik Gitar',
    subtitle: 'Sıcak gün batımı',
  },
  // Sinematik
  {
    id: 'canon-strings',
    mood: 'cinematic',
    label: 'Nikah Yaylıları',
    subtitle: 'Görkemli tören akışı',
  },
  {
    id: 'cinema-chimes',
    mood: 'cinematic',
    label: 'Sinema Çanları',
    subtitle: 'Işıltılı açılış',
  },
  {
    id: 'moonlight-celesta',
    mood: 'cinematic',
    label: 'Ay Işığı Celesta',
    subtitle: 'Büyülü gece tınısı',
  },
  {
    id: 'royal-organ',
    mood: 'cinematic',
    label: 'Klasik Tören',
    subtitle: 'Asil armoni',
  },
  // Eğlenceli
  {
    id: 'garden-ukulele',
    mood: 'fun',
    label: 'Bahçe Neşesi',
    subtitle: 'Canlı akustik ritim',
  },
  {
    id: 'party-marimba',
    mood: 'fun',
    label: 'Kutlama Marimbası',
    subtitle: 'Tatlı ve hareketli',
  },
  {
    id: 'confetti-swing',
    mood: 'fun',
    label: 'Neşeli Kutlama',
    subtitle: 'Köpüklü parti tınısı',
  },
  {
    id: 'breeze-kalimba',
    mood: 'fun',
    label: 'Tatlı Kalimba',
    subtitle: 'Hafif ve neşeli',
  },
  {
    id: 'bossa-garden',
    mood: 'fun',
    label: 'Bahçe Bossa',
    subtitle: 'Zarif yaz ritmi',
  },
];

export const EVENT_CATEGORIES: { id: EventCategory; label: string }[] = [
  { id: 'Düğün', label: 'Düğün' },
  { id: 'Nikah', label: 'Nikah' },
  { id: 'Baby Shower', label: 'Baby Shower' },
  { id: 'Doğum Günü', label: 'Doğum Günü' },
  { id: 'Kişiye Özel', label: 'Kişiye Özel' },
];

export const EVENT_TYPES = [
  'Düğün',
  'Nikah',
  'Nişan',
  'Söz',
  'Kına',
  'Baby Shower',
  'Doğum Günü',
  'Özel Kutlama',
] as const;

export const THEME_SWATCHES: ThemeSwatch[] = [
  { id: 'champagne', label: 'Şampanya', hex: '#A5875A' },
  { id: 'eucalyptus', label: 'Okaliptüs', hex: '#546E5A' },
  { id: 'olive', label: 'Zeytin Bahçesi', hex: '#4B5D3E' },
  { id: 'sky', label: 'Gök Mavisi', hex: '#4E82AE' },
  { id: 'blush', label: 'Pudra Pembe', hex: '#C66B82' },
  { id: 'burgundy', label: 'Bordo', hex: '#7A3B46' },
  { id: 'slate', label: 'Gece Mavisi', hex: '#2F4156' },
];

export const BACKGROUND_SWATCHES: ThemeSwatch[] = [
  { id: 'cream', label: 'Krem Kâğıt', hex: '#FAF6EE' },
  { id: 'ivory', label: 'Fildişi', hex: '#FFFDF9' },
  { id: 'mist', label: 'Sis Grisi', hex: '#F2F3F5' },
  { id: 'sage', label: 'Adaçayı', hex: '#EFF3EE' },
  { id: 'powder', label: 'Pudra', hex: '#FCF2F4' },
  { id: 'ice', label: 'Buz Mavisi', hex: '#EEF5FA' },
  { id: 'night', label: 'Gece', hex: '#1F252C' },
];

export const FONT_CATEGORIES: { id: FontCategoryId; label: string; sampleFont?: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'serif', label: 'Serif', sampleFont: '"Playfair Display", Georgia, serif' },
  { id: 'script', label: 'Kaligrafi', sampleFont: '"Great Vibes", cursive' },
  { id: 'sans', label: 'Modern', sampleFont: '"Montserrat", system-ui, sans-serif' },
  { id: 'display', label: 'Klasik', sampleFont: '"Cinzel", Georgia, serif' },
];

export const FONT_OPTIONS: FontOption[] = [
  // Serif
  {
    id: 'cormorant',
    label: 'Zarif Serif',
    familyName: 'Cormorant Garamond',
    category: 'serif',
    cssFamily: '"Cormorant Garamond", Georgia, serif',
    sample: 'Elif & Mert',
    recommended: true,
  },
  {
    id: 'playfair',
    label: 'Klasik Editoryal',
    familyName: 'Playfair Display',
    category: 'serif',
    cssFamily: '"Playfair Display", Georgia, serif',
    sample: 'Elif & Mert',
    recommended: true,
  },
  {
    id: 'lora',
    label: 'Yumuşak Serif',
    familyName: 'Lora',
    category: 'serif',
    cssFamily: '"Lora", Georgia, serif',
    sample: 'Elif & Mert',
  },
  {
    id: 'eb-garamond',
    label: 'Asil Kitap',
    familyName: 'EB Garamond',
    category: 'serif',
    cssFamily: '"EB Garamond", Georgia, serif',
    sample: 'Elif & Mert',
  },
  {
    id: 'bodoni-moda',
    label: 'Moda Dergisi',
    familyName: 'Bodoni Moda',
    category: 'serif',
    cssFamily: '"Bodoni Moda", Georgia, serif',
    sample: 'Elif & Mert',
    recommended: true,
  },
  {
    id: 'libre-baskerville',
    label: 'Zamansız',
    familyName: 'Libre Baskerville',
    category: 'serif',
    cssFamily: '"Libre Baskerville", Georgia, serif',
    sample: 'Elif & Mert',
  },

  // Kaligrafi / El Yazısı
  {
    id: 'great-vibes',
    label: 'İnce El Yazısı',
    familyName: 'Great Vibes',
    category: 'script',
    cssFamily: '"Great Vibes", "Cormorant Garamond", cursive',
    sample: 'Elif & Mert',
    recommended: true,
    isScript: true,
  },
  {
    id: 'alex-brush',
    label: 'Fırça Kaligrafi',
    familyName: 'Alex Brush',
    category: 'script',
    cssFamily: '"Alex Brush", "Cormorant Garamond", cursive',
    sample: 'Elif & Mert',
    recommended: true,
    isScript: true,
  },
  {
    id: 'parisienne',
    label: 'Romantik İmza',
    familyName: 'Parisienne',
    category: 'script',
    cssFamily: '"Parisienne", "Cormorant Garamond", cursive',
    sample: 'Elif & Mert',
    isScript: true,
  },
  {
    id: 'allura',
    label: 'Akıcı Davet',
    familyName: 'Allura',
    category: 'script',
    cssFamily: '"Allura", "Cormorant Garamond", cursive',
    sample: 'Elif & Mert',
    isScript: true,
  },
  {
    id: 'sacramento',
    label: 'Minimal İmza',
    familyName: 'Sacramento',
    category: 'script',
    cssFamily: '"Sacramento", "Cormorant Garamond", cursive',
    sample: 'Elif & Mert',
    isScript: true,
  },

  // Modern & Sade (Sans)
  {
    id: 'jakarta',
    label: 'Modern Sade',
    familyName: 'Plus Jakarta Sans',
    category: 'sans',
    cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    sample: 'Elif & Mert',
    recommended: true,
  },
  {
    id: 'dm-sans',
    label: 'Temiz Minimal',
    familyName: 'DM Sans',
    category: 'sans',
    cssFamily: '"DM Sans", system-ui, sans-serif',
    sample: 'Elif & Mert',
  },
  {
    id: 'montserrat',
    label: 'Geometrik Şık',
    familyName: 'Montserrat',
    category: 'sans',
    cssFamily: '"Montserrat", system-ui, sans-serif',
    sample: 'Elif & Mert',
  },
  {
    id: 'outfit',
    label: 'Çağdaş',
    familyName: 'Outfit',
    category: 'sans',
    cssFamily: '"Outfit", system-ui, sans-serif',
    sample: 'Elif & Mert',
  },

  // Klasik & Afiş (Display)
  {
    id: 'cinzel',
    label: 'Saray Başlık',
    familyName: 'Cinzel',
    category: 'display',
    cssFamily: '"Cinzel", Georgia, serif',
    sample: 'ELİF & MERT',
    recommended: true,
  },
  {
    id: 'marcellus',
    label: 'Klasik Anıtsal',
    familyName: 'Marcellus',
    category: 'display',
    cssFamily: '"Marcellus", Georgia, serif',
    sample: 'Elif & Mert',
  },
  {
    id: 'poiret-one',
    label: 'Art Deco',
    familyName: 'Poiret One',
    category: 'display',
    cssFamily: '"Poiret One", Georgia, serif',
    sample: 'Elif & Mert',
  },
];

export const FONT_STYLE_PRESETS: FontStylePreset[] = [
  {
    id: 'palace',
    label: 'Saray Düğünü',
    subtitle: 'Cinzel · Şampanya Altın',
    fontId: 'cinzel',
    sample: 'ELİF & MERT',
    themeColor: '#A5875A',
  },
  {
    id: 'romance',
    label: 'Paris Kaligrafi',
    subtitle: 'Great Vibes · Pudra',
    fontId: 'great-vibes',
    sample: 'Elif & Mert',
    themeColor: '#C66B82',
  },
  {
    id: 'editorial',
    label: 'Vogue Editoryal',
    subtitle: 'Bodoni Moda · Bordo',
    fontId: 'bodoni-moda',
    sample: 'Elif & Mert',
    themeColor: '#7A3B46',
  },
  {
    id: 'botanical',
    label: 'Botanik Zarafet',
    subtitle: 'Cormorant Garamond · Okaliptüs',
    fontId: 'cormorant',
    sample: 'Elif & Mert',
    themeColor: '#546E5A',
  },
  {
    id: 'gala',
    label: 'Art Deco Gala',
    subtitle: 'Poiret One · Gece Mavisi',
    fontId: 'poiret-one',
    sample: 'Elif & Mert',
    themeColor: '#2F4156',
  },
  {
    id: 'modern-nikah',
    label: 'Minimal Nikah',
    subtitle: 'DM Sans · Zeytin',
    fontId: 'dm-sans',
    sample: 'Deniz & Kerem',
    themeColor: '#4B5D3E',
  },
];

export const ADDON_OPTIONS: AddonOption[] = [
  { id: 'none', label: 'Yok' },
  { id: 'sparkles', label: 'Işıltı' },
  { id: 'petals', label: 'Yapraklar' },
  { id: 'butterflies', label: 'Kelebekler' },
  { id: 'confetti', label: 'Konfeti' },
];

export const SPEED_OPTIONS: SpeedOption[] = [
  { id: 'slow', label: 'Yavaş', scale: 3.1 },
  { id: 'normal', label: 'Normal', scale: 2.2 },
  { id: 'fast', label: 'Hızlı', scale: 1.35 },
];

export const TRANSITION_GROUPS: { id: TransitionGroupId; label: string }[] = [
  { id: 'basic', label: 'Temel & Profesyonel' },
  { id: 'motion', label: 'Hareketli' },
  { id: 'cinematic', label: 'Sinematik' },
  { id: 'creative', label: 'Yaratıcı & Modern' },
];

export const TRANSITION_OPTIONS: TransitionOption[] = [
  // Temel & Profesyonel
  { id: 'smooth-dissolve', group: 'basic', label: 'Yumuşak Geçiş', description: 'Akıcı ve kadifemsi karışım' },
  { id: 'fade', group: 'basic', label: 'Kararma', description: 'Yumuşak açılıp kapanma' },
  { id: 'dip-black', group: 'basic', label: 'Siyaha Geçiş', description: 'Sinematik siyah geçiş' },
  { id: 'dip-white', group: 'basic', label: 'Beyaza Geçiş', description: 'Işıklı beyaz geçiş' },
  { id: 'cut', group: 'basic', label: 'Kesme', description: 'Doğrudan anlık geçiş' },
  // Hareketli
  { id: 'slide', group: 'motion', label: 'Kayma', description: 'Yönlü iterek açılış', supportsDirection: true },
  { id: 'swipe', group: 'motion', label: 'Süpürme', description: 'İnce perde süpürmesi', supportsDirection: true },
  { id: 'zoom-in', group: 'motion', label: 'Yakınlaşma', description: 'Yumuşak yakınlaşarak giriş' },
  { id: 'zoom-out', group: 'motion', label: 'Uzaklaşma', description: 'Genişten merkeze oturuş' },
  { id: 'whip-pan', group: 'motion', label: 'Hızlı Pan', description: 'Enerjik kamera kayışı', supportsDirection: true },
  { id: 'spin', group: 'motion', label: 'Döndürme', description: 'Zarif dönerek yerleşme' },
  { id: 'glide', group: 'motion', label: 'Süzülme', description: 'İpek gibi akıcı süzülüş', supportsDirection: true },
  // Sinematik
  { id: 'blur', group: 'cinematic', label: 'Bulanıklık', description: 'Optik netleşme efekti' },
  { id: 'light-leak', group: 'cinematic', label: 'Işık Sızıntısı', description: 'Sıcak altın ışık sızıntısı' },
  { id: 'lens-flare', group: 'cinematic', label: 'Lens Parlaması', description: 'Sinema mercek parlaması' },
  { id: 'film-burn', group: 'cinematic', label: 'Film Yanması', description: 'Nostaljik sıcak film geçişi' },
  // Yaratıcı & Modern
  { id: 'circular-wipe', group: 'creative', label: 'Dairesel Açılış', description: 'Merkezden dairesel açılma' },
  { id: 'shape-wipe', group: 'creative', label: 'Geometrik Maske', description: 'Baklava/şekil maske geçişi' },
  { id: 'morph', group: 'creative', label: 'Akışkan Dönüşüm', description: 'Yumuşak şekil ve odak dönüşümü' },
  { id: 'parallax', group: 'creative', label: 'Derinlik', description: 'Katmanlı perspektif geçişi', supportsDirection: true },
];

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'bosphorus-cinema-wedding',
    renderer: 'cinematic-wedding',
    cinemaVariant: 'bosphorus',
    categories: ['Düğün', 'Nikah'],
    name: 'Boğaz’da Gün Batımı',
    shortLabel: 'Boğaz Sinema',
    categoryLabel: 'Düğün · Sinematik Film Açılışı',
    description: 'Altın saat Boğaz manzarasında ipek perdeler ve sinematik yakınlaşmayla açılan premium davet.',
    thumbnail: ASSETS.bosphorusCinema,
    thumbnailPosition: 'center 42%',
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Gün batımının Boğaz sularında parladığı bu unutulmaz akşamda yanımızda olmanızı dileriz.',
      date: '19 Haziran 2027',
      time: 'Cumartesi 19.30',
      venue: 'Ortaköy Yalı Terası - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#1C1814',
      fontFamily: 'cormorant',
      animationAddon: 'sparkles',
      musicTrack: 'harp-serenade',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'villa-candlelight-wedding',
    renderer: 'cinematic-wedding',
    cinemaVariant: 'candlelight',
    categories: ['Düğün'],
    name: 'Mum Işığında Gala',
    shortLabel: 'Mum Işığında',
    categoryLabel: 'Düğün · Gece Sinema Galası',
    description: 'Yüzlerce mumla aydınlanan taş kemerler altında ağır sinematik geçişle açılan seçkin düğün daveti.',
    thumbnail: ASSETS.candlelightCinema,
    thumbnailPosition: 'center 52%',
    defaults: {
      eventType: 'Düğün',
      names: 'Selin & Emir',
      subtitle: 'Mum ışığının ve müziğin büyüsünde bu özel gecenin başrolünü sizinle paylaşmak istiyoruz.',
      date: '4 Eylül 2027',
      time: 'Cumartesi 20.00',
      venue: 'Tarihi Taş Avlu - İstanbul',
      themeColor: '#C8A35A',
      backgroundColor: '#0E0D10',
      fontFamily: 'playfair',
      animationAddon: 'sparkles',
      musicTrack: 'piano-waltz',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'cream-butterfly',
    renderer: 'cream-butterfly',
    categories: ['Düğün', 'Nikah'],
    name: 'Krem Mühür & Kelebek',
    shortLabel: 'Krem Mühür',
    categoryLabel: 'Düğün · 4 Kanatlı Zarf',
    description: 'Mühür parlayarak açılır, dört krem kanat dışa katlanır, kelebek yükselip kartı gösterir.',
    thumbnail: ASSETS.creamButterfly,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'En mutlu günümüzü siz değerli sevdiklerimizle paylaşmak istiyoruz.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Yalı Bahçesi - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#FAF6EE',
      fontFamily: 'cormorant',
      animationAddon: 'sparkles',
      musicTrack: 'music-box',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'silk-ribbon-letter',
    renderer: 'wax-letter-fold',
    categories: ['Düğün', 'Nikah'],
    name: 'İpek Kurdeleli Mektup',
    shortLabel: 'Kurdeleli Mektup',
    categoryLabel: 'Düğün · Katlanan Mektup',
    description: 'İpek kurdele çözülür, üç kanatlı mektup açılıp zarif zeytin dallı kartı gösterir.',
    thumbnail: ASSETS.olivePassport,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'En güzel başlangıcımızı sizinle aynı sofrada kutlamaktan mutluluk duyarız.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Adile Sultan Yalısı - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#FAF6EE',
      fontFamily: 'cormorant',
      animationAddon: 'sparkles',
      musicTrack: 'piano-waltz',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'polaroid-wedding',
    renderer: 'polaroid-frame',
    categories: ['Düğün'],
    name: 'Anı Polaroid Düğün',
    shortLabel: 'Polaroid Anı',
    categoryLabel: 'Düğün · Anı Kartı',
    description: 'Üstteki kapak kayar, Boğaz manzaralı anı fotoğrafı yavaşça netleşerek kartı açar.',
    thumbnail: ASSETS.polaroidCouple,
    thumbnailPosition: 'center 30%',
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Birlikte biriktirdiğimiz anılara en özel günümüzü eklemek için sizi bekliyoruz.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Çengelköy Teras Bahçe - İstanbul',
      themeColor: '#4B5D3E',
      backgroundColor: '#FAF6EE',
      fontFamily: 'lora',
      animationAddon: 'petals',
      musicTrack: 'piano-waltz',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'starry-lantern-wedding',
    renderer: 'starry-lantern',
    categories: ['Düğün', 'Nikah'],
    name: 'Fenerli Gece Düğünü',
    shortLabel: 'Fenerli Gece',
    categoryLabel: 'Gece · Dilek Feneri',
    description: 'Altın dilek feneri yıldızlı gökyüzüne yükselir, ışıltılı gece davet kartı belirir.',
    thumbnail: ASSETS.starryLanterns,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Yıldızların ve sıcak fener ışıklarının altında bu büyülü geceye davetlisiniz.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 20.30',
      venue: 'Kuruçeşme İskele Bahçe - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#1F252C',
      fontFamily: 'playfair',
      animationAddon: 'sparkles',
      musicTrack: 'harp-serenade',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'destination-passport',
    renderer: 'passport-boarding',
    categories: ['Düğün'],
    name: 'Destinasyon Pasaportu',
    shortLabel: 'Pasaport',
    categoryLabel: 'Düğün · Biniş Kartı',
    description: 'Mühürlü pasaport kapağı yana açılır, damgalı biniş kartı daveti ortaya çıkar.',
    thumbnail: ASSETS.olivePassport,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Yeni bir yolculuğa çıkarken ilk durağımızda yanımızda olmanız bizi çok mutlu eder.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 18.30',
      venue: 'Alaçatı Zeytinlik Bahçesi - İzmir',
      themeColor: '#4B5D3E',
      backgroundColor: '#FFFDF9',
      fontFamily: 'playfair',
      animationAddon: 'none',
      musicTrack: 'garden-ukulele',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'side-choice-wedding',
    renderer: 'split-choice',
    splitVariant: 'wedding-sides',
    categories: ['Düğün'],
    name: 'Kız Tarafı / Erkek Tarafı',
    shortLabel: 'Taraf Seçimli',
    categoryLabel: 'Düğün · Hareketli Perde',
    description: 'Üzerine gelince genişleyen Kız Tarafı ve Erkek Tarafı perdeleri seçime göre açılır.',
    thumbnail: ASSETS.floralArchCouple,
    thumbnailPosition: 'center 42%',
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Tarafınızı seçerek bu mutlu günümüze ortak olun.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Yalı Bahçesi - İstanbul',
      themeColor: '#C66B82',
      backgroundColor: '#FCF4F6',
      fontFamily: 'cormorant',
      animationAddon: 'petals',
      showSideChoiceIntro: true,
    },
  },
  {
    id: 'eucalyptus-envelope',
    renderer: 'eucalyptus-envelope',
    categories: ['Düğün', 'Nikah'],
    name: 'Okaliptüs Zarf & Çift',
    shortLabel: 'Okaliptüs',
    categoryLabel: 'Düğün · Botanik Zarf',
    description: 'Zarf kapağı kalkar, kart yükselerek çift illüstrasyonlu davetiyeyi açar.',
    thumbnail: ASSETS.eucalyptusCouple,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Yeni hayatımıza ilk adımı atarken yanımızda olmanızı çok isteriz.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Moda Sahnesi - Kadıköy, İstanbul',
      themeColor: '#546E5A',
      backgroundColor: '#FAF9F6',
      fontFamily: 'cormorant',
      animationAddon: 'petals',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'wrought-iron-arch',
    renderer: 'wrought-iron-arch',
    categories: ['Düğün'],
    name: 'Ferforje Kapı & Kemer',
    shortLabel: 'Ferforje',
    categoryLabel: 'Düğün · Çift Kapı',
    description: 'Çiçekli ferforje kapı iki yana açılır, uçuşan yapraklarla çiçek kemeri kartına geçer.',
    thumbnail: ASSETS.floralArchCouple,
    thumbnailPosition: 'center 25%',
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Hayatımızın en güzel gününde sizi de aramızda görmekten mutluluk duyarız.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Sait Halim Paşa Yalısı - İstanbul',
      themeColor: '#4B5D3E',
      backgroundColor: '#FAF7F2',
      fontFamily: 'playfair',
      animationAddon: 'petals',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'stage-curtain',
    renderer: 'stage-curtain',
    categories: ['Düğün', 'Doğum Günü'],
    name: 'Kadife Perde & Işıltı',
    shortLabel: 'Kadife Perde',
    categoryLabel: 'Düğün · Sahne Açılışı',
    description: 'İki yana açılan renkli kadife perde ve spot ışığı altında davet kartını sergiler.',
    thumbnail: ASSETS.creamButterfly,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'Işıkların ve müziğin eşliğinde bu özel akşamı birlikte kutlayalım.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Çırağan Bahçesi - İstanbul',
      themeColor: '#7A3B46',
      backgroundColor: '#FAF6EE',
      fontFamily: 'playfair',
      animationAddon: 'sparkles',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'frosted-veil',
    renderer: 'frosted-veil',
    categories: ['Nikah', 'Düğün'],
    name: 'Cam Tül & Sisli Açılış',
    shortLabel: 'Cam Tül',
    categoryLabel: 'Nikah · Modern Geçiş',
    description: 'Yarı saydam tül katmanı buğu gibi çözülerek sade davet kartını ortaya çıkarır.',
    thumbnail: ASSETS.eucalyptusFrame,
    defaults: {
      eventType: 'Nikah',
      names: 'Elif & Mert',
      subtitle: 'Birlikte çıktığımız bu yolda “evet” derken yanımızda olmanızı dileriz.',
      date: '12 Haziran 2027',
      time: 'Cumartesi 19.00',
      venue: 'Beşiktaş Evlendirme Dairesi - İstanbul',
      themeColor: '#2F4156',
      backgroundColor: '#F2F3F5',
      fontFamily: 'lora',
      animationAddon: 'butterflies',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'nikah-eucalyptus',
    renderer: 'eucalyptus-envelope',
    categories: ['Nikah'],
    name: 'Sade Nikah Zarfı',
    shortLabel: 'Sade Nikah',
    categoryLabel: 'Nikah · Okaliptüs Zarf',
    description: 'Nikah merasimine özel yalın tipografi ve okaliptüs dallı açılış animasyonu.',
    thumbnail: ASSETS.eucalyptusFrame,
    defaults: {
      eventType: 'Nikah',
      names: 'Deniz & Kerem',
      subtitle: 'Birlikte çıktığımız bu yolda “evet” derken yanımızda olmanızı dileriz.',
      date: '18 Mayıs 2027',
      time: 'Salı 15.30',
      venue: 'Beşiktaş Evlendirme Dairesi - İstanbul',
      themeColor: '#546E5A',
      backgroundColor: '#EFF3EE',
      fontFamily: 'lora',
      animationAddon: 'none',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'nikah-seal',
    renderer: 'cream-butterfly',
    categories: ['Nikah'],
    name: 'Mühürlü Nikah Kartı',
    shortLabel: 'Mühürlü Nikah',
    categoryLabel: 'Nikah · Krem Mühür',
    description: 'Krem dokulu mühürlü zarftan çıkan kelebekli zarif nikah davetiyesi.',
    thumbnail: ASSETS.creamButterfly,
    defaults: {
      eventType: 'Nikah',
      names: 'Selin & Emre',
      subtitle: 'Bu anlamlı imzayı atarken sevincimizi sizinle paylaşmak istiyoruz.',
      date: '25 Temmuz 2027',
      time: 'Pazar 16.00',
      venue: 'Fenerbahçe Köşkü - Kadıköy, İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#FFFDF9',
      fontFamily: 'cormorant',
      animationAddon: 'sparkles',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'baby-shower',
    renderer: 'split-choice',
    splitVariant: 'baby-shower',
    categories: ['Baby Shower'],
    name: 'Seçimli Baby Shower',
    shortLabel: 'Baby Shower',
    categoryLabel: 'Baby Shower · Kız mı, Erkek mi?',
    description: 'Açılışta “Erkek” veya “Kız” seçilir, perde açılıp sokak illüstrasyonu gelir.',
    thumbnail: ASSETS.babyBoyStreet,
    defaults: {
      eventType: 'Baby Shower',
      names: 'Zeynep & Can',
      subtitle: 'Leylek kapımıza bir müjde getiriyor! Minik misafirimizi beklerken birlikte olalım.',
      date: '20 Şubat 2027',
      time: 'Cumartesi 14.00',
      venue: 'Cihangir Bahçe Kafe - Beyoğlu, İstanbul',
      themeColor: '#4E82AE',
      backgroundColor: '#EEF5FA',
      fontFamily: 'cormorant',
      animationAddon: 'confetti',
      musicTrack: 'party-marimba',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'cloud-baby-shower',
    renderer: 'cloud-cradle',
    categories: ['Baby Shower', 'Doğum Günü'],
    name: 'Ay & Bulut Masalı',
    shortLabel: 'Ay & Bulut',
    categoryLabel: 'Baby Shower · Bulut Açılışı',
    description: 'Yumuşak bulutlar iki yana aralanır, hilal ve yıldızlı masal kartı ortaya çıkar.',
    thumbnail: ASSETS.cloudBaby,
    defaults: {
      eventType: 'Baby Shower',
      names: 'Zeynep & Can',
      subtitle: 'Minik mucizemize hoş geldin derken tatlı bulutlar altında buluşalım.',
      date: '20 Şubat 2027',
      time: 'Cumartesi 14.00',
      venue: 'Moda Bahçe Kafe - Kadıköy, İstanbul',
      themeColor: '#4E82AE',
      backgroundColor: '#EEF5FA',
      fontFamily: 'lora',
      animationAddon: 'sparkles',
      musicTrack: 'music-box',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'gift-box-baby',
    renderer: 'gift-box',
    categories: ['Baby Shower', 'Doğum Günü'],
    name: 'Kurdeleli Hediye Kutusu',
    shortLabel: 'Hediye Kutusu',
    categoryLabel: 'Kutlama · Kutu Açılışı',
    description: 'Kurdeleli kutu kapağı açılır, konfeti eşliğinde sürpriz davet kartı yükselir.',
    thumbnail: ASSETS.babyGirlStreet,
    defaults: {
      eventType: 'Baby Shower',
      names: 'Zeynep & Can',
      subtitle: 'Sürprizlerle dolu tatlı bir gün için hediye kutumuz sizin için açılıyor.',
      date: '20 Şubat 2027',
      time: 'Cumartesi 14.00',
      venue: 'Cihangir Bahçe Kafe - Beyoğlu, İstanbul',
      themeColor: '#C66B82',
      backgroundColor: '#FCF2F4',
      fontFamily: 'playfair',
      animationAddon: 'confetti',
      musicTrack: 'party-marimba',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'birthday-garden',
    renderer: 'wrought-iron-arch',
    categories: ['Doğum Günü'],
    name: 'Bahçe Kapısı Doğum Günü',
    shortLabel: 'Bahçe Kutlaması',
    categoryLabel: 'Doğum Günü · Ferforje Kapı',
    description: 'Çiçekli bahçe kapısı açılır, neşeli doğum günü davet kartı belirir.',
    thumbnail: ASSETS.babyGirlStreet,
    defaults: {
      eventType: 'Doğum Günü',
      names: 'Defne · 1 Yaşında',
      subtitle: 'İlk yaşımızı neşeli bir bahçe buluşmasıyla kutluyoruz. Sizi de bekliyoruz.',
      date: '14 Ağustos 2027',
      time: 'Cumartesi 16.00',
      venue: 'Emirgan Korusu Kafe - İstanbul',
      themeColor: '#C66B82',
      backgroundColor: '#FCF2F4',
      fontFamily: 'great-vibes',
      animationAddon: 'confetti',
      musicTrack: 'garden-ukulele',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'polaroid-birthday',
    renderer: 'polaroid-frame',
    categories: ['Doğum Günü'],
    name: 'Polaroid Doğum Günü',
    shortLabel: 'Polaroid Parti',
    categoryLabel: 'Doğum Günü · Bahçe Sofrası',
    description: 'Polaroid kapak yana kayar, ışıklı bahçe sofrası fotoğrafı netleşerek kartı açar.',
    thumbnail: ASSETS.gardenParty,
    defaults: {
      eventType: 'Doğum Günü',
      names: 'Deniz · 25 Yaşında',
      subtitle: 'Müzik, ışıklar ve bol kahkaha eşliğinde yeni yaşımı birlikte kutlayalım.',
      date: '14 Ağustos 2027',
      time: 'Cumartesi 19.30',
      venue: 'Bebek Bahçe Teras - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#FAF6EE',
      fontFamily: 'playfair',
      animationAddon: 'confetti',
      musicTrack: 'confetti-swing',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'puppy-chick-birthday',
    renderer: 'pet-friends-birthday',
    categories: ['Doğum Günü'],
    name: 'Pati & Civciv Şöleni',
    shortLabel: 'Pati & Civciv',
    categoryLabel: 'Doğum Günü · Hareketli Hayvan Dostları',
    description: 'Kuyruk sallayan yavru köpek, sevimli kedi ve zıplayan civciv eşliğinde masalsı sürpriz açılış.',
    thumbnail: ASSETS.puppyBirthday,
    thumbnailPosition: 'center 72%',
    defaults: {
      eventType: 'Doğum Günü',
      names: 'Defne · 3 Yaşında',
      subtitle: 'Balonlar, pasta ve küçük dostlarımızla birlikte kahkaha dolu bir gün bizi bekliyor.',
      date: '14 Ağustos 2027',
      time: 'Cumartesi 15.00',
      venue: 'Fenerbahçe Bahçe Evi - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#FAF6EE',
      fontFamily: 'lora',
      animationAddon: 'confetti',
      musicTrack: 'confetti-swing',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'cinema-gala-birthday',
    renderer: 'cinema-gala',
    categories: ['Doğum Günü'],
    name: 'Altın Perde Galası',
    shortLabel: 'Sinematik Gala',
    categoryLabel: 'Doğum Günü · Sinematik Geri Sayım',
    description: 'Sinema geri sayımıyla (3-2-1) kadife perdeler aralanır, altın projektör ışığı altında gala kartı açılır.',
    thumbnail: ASSETS.cinemaGala,
    thumbnailPosition: 'center 48%',
    defaults: {
      eventType: 'Doğum Günü',
      names: 'Ege · 30 Yaşında',
      subtitle: 'Spot ışıkları yanıyor; yeni yaşımızın bu özel galasında yeriniz hazır.',
      date: '22 Ekim 2027',
      time: 'Cuma 20.30',
      venue: 'Beyoğlu Teras Salon - İstanbul',
      themeColor: '#C8A35A',
      backgroundColor: '#1A1719',
      fontFamily: 'playfair',
      animationAddon: 'sparkles',
      musicTrack: 'harp-serenade',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'custom-cinema-shimmer',
    renderer: 'custom-cinema-shimmer',
    categories: ['Kişiye Özel'],
    name: 'Sinematik Işıltı & Fotoğraf',
    shortLabel: 'Sinematik Işıltı',
    categoryLabel: 'Kişiye Özel · Fotoğraflı Sinema Açılışı',
    description: 'Işıltılı sinema açılışıyla açılır; yüklediğiniz fotoğraf davetiye bilgileriyle son sayfada parlar.',
    thumbnail: ASSETS.customCinemaShimmer,
    thumbnailPosition: 'center 52%',
    supportsCustomPhoto: true,
    defaults: {
      eventType: 'Düğün',
      names: 'Elif & Mert',
      subtitle: 'En güzel anılarımızı taçlandırdığımız bu büyülü akşamda bizimle olmanız dileğiyle.',
      date: '19 Haziran 2027',
      time: 'Cumartesi 20.00',
      venue: 'Boğaz Teras Davet - İstanbul',
      themeColor: '#C5A56A',
      backgroundColor: '#12100E',
      fontFamily: 'cormorant',
      animationAddon: 'sparkles',
      musicTrack: 'harp-serenade',
      showSideChoiceIntro: false,
    },
  },
  {
    id: 'custom-monogram-envelope',
    renderer: 'custom-monogram-envelope',
    categories: ['Kişiye Özel'],
    name: 'Monogramlı Zarf & Fotoğraf',
    shortLabel: 'Monogramlı Zarf',
    categoryLabel: 'Kişiye Özel · Otomatik Baş Harf Mührü',
    description: 'İsimlerin baş harflerinden oluşan mühürlü lüks zarf açılır, yüklediğiniz fotoğraf iç kartta belirir.',
    thumbnail: ASSETS.customMonogramEnvelope,
    thumbnailPosition: 'center 48%',
    supportsCustomPhoto: true,
    defaults: {
      eventType: 'Düğün',
      names: 'Selin & Emir',
      subtitle: 'Size özel hazırladığımız bu zarfı açarak mutluluğumuza ortak olmanızı dileriz.',
      date: '12 Eylül 2027',
      time: 'Pazar 19.30',
      venue: 'Tarihi Köşk Bahçesi - İstanbul',
      themeColor: '#A5875A',
      backgroundColor: '#F6F2EA',
      fontFamily: 'playfair',
      animationAddon: 'sparkles',
      musicTrack: 'piano-waltz',
      showSideChoiceIntro: false,
    },
  },
];

export function getFontCss(fontId: InvitationFontId): string {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.cssFamily ?? FONT_OPTIONS[0].cssFamily;
}

export function isScriptFont(fontId: InvitationFontId): boolean {
  return Boolean(FONT_OPTIONS.find((f) => f.id === fontId)?.isScript);
}

export function getSpeedScale(speedId: TransitionSpeedId): number {
  return SPEED_OPTIONS.find((s) => s.id === speedId)?.scale ?? 1;
}

export function isDarkColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.48;
}

export function getContrastText(hex: string): string {
  return isDarkColor(hex) ? '#FFFFFF' : '#1D1C1A';
}

export function getReadableAccent(accent: string, bg: string): string {
  const bgDark = isDarkColor(bg);
  const accentDark = isDarkColor(accent);
  if (bgDark && accentDark) {
    const clean = accent.replace('#', '');
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (![r, g, b].some((n) => Number.isNaN(n))) {
        const lift = (c: number) => Math.round(c + (242 - c) * 0.52);
        return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
      }
    }
    return '#E6D6B8';
  }
  if (!bgDark && !accentDark) {
    const clean = accent.replace('#', '');
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (![r, g, b].some((n) => Number.isNaN(n))) {
        const shade = (c: number) => Math.round(c * 0.62);
        return `rgb(${shade(r)}, ${shade(g)}, ${shade(b)})`;
      }
    }
    return '#5A4A36';
  }
  return accent;
}

export function parseDisplayDate(dateStr: string): { day: string; rest: string } {
  const trimmed = dateStr.trim();
  if (!trimmed) return { day: '', rest: '' };

  // Handle numeric Turkish dates like "12.06.2027" or "12/06/2027"
  const numericMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (numericMatch) {
    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ];
    const mIdx = parseInt(numericMatch[2], 10) - 1;
    const monthName = months[mIdx] ?? numericMatch[2];
    const year = numericMatch[3].length === 2 ? `20${numericMatch[3]}` : numericMatch[3];
    return {
      day: String(parseInt(numericMatch[1], 10)),
      rest: `${monthName} ${year}`,
    };
  }

  const tokens = trimmed.split(/\s+/);
  const dayIdx = tokens.findIndex((p) => /^\d{1,2}$/.test(p));
  if (dayIdx === -1) return { day: '', rest: trimmed };
  return {
    day: tokens[dayIdx],
    rest: tokens.filter((_, i) => i !== dayIdx).join(' '),
  };
}

export function formatCardSummary(data: InvitationData): string {
  return [data.names.trim(), data.date.trim(), data.time.trim()]
    .filter(Boolean)
    .join(' - ');
}

export function getInitialDrafts(): Record<TemplateId, InvitationData> {
  return TEMPLATES.reduce(
    (acc, tpl) => {
      acc[tpl.id] = { ...tpl.defaults };
      return acc;
    },
    {} as Record<TemplateId, InvitationData>
  );
}

const UPPERCASE_LOCALE_BY_INVITATION: Record<InvitationLocale, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  ar: 'ar',
  ru: 'ru-RU',
};

const NON_LETTER_DIGIT_PREFIX = /^[\d\u0660-\u0669\u06F0-\u06F9]/;

function extractLeadingInitial(segment: string, upperLocale: string): string | null {
  const trimmed = segment.trim();
  if (!trimmed || NON_LETTER_DIGIT_PREFIX.test(trimmed)) return null;
  const letterMatch = trimmed.match(/\p{L}/u);
  if (!letterMatch) return null;
  return letterMatch[0].toLocaleUpperCase(upperLocale);
}

export interface ExtractMonogramOptions {
  locale?: InvitationLocale;
  fallback?: string;
}

export function extractMonogram(names: string, options?: ExtractMonogramOptions): string {
  const fallback = options?.fallback ?? 'D';
  const upperLocale = options?.locale
    ? UPPERCASE_LOCALE_BY_INVITATION[options.locale]
    : 'tr-TR';
  const clean = names.trim();
  if (!clean) return fallback;

  const explicitParts = clean
    .split(/(?:\s+(?:ve|and|und|y|e|и|و)\s+|\s*(?:&|\+|,|،|·|\/)\s*)/iu)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !NON_LETTER_DIGIT_PREFIX.test(p) && /\p{L}/u.test(p));

  if (explicitParts.length >= 2) {
    const first = extractLeadingInitial(explicitParts[0], upperLocale);
    const second = extractLeadingInitial(explicitParts[1], upperLocale);
    if (first && second) return `${first}.${second}`;
  }

  const words = clean
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !NON_LETTER_DIGIT_PREFIX.test(w) && /\p{L}/u.test(w));

  if (words.length >= 2) {
    const first = extractLeadingInitial(words[0], upperLocale);
    const second = extractLeadingInitial(words[words.length - 1], upperLocale);
    if (first && second) return `${first}.${second}`;
  }

  return (words[0] ? extractLeadingInitial(words[0], upperLocale) : null) || fallback;
}

export function splitNamesPair(
  names: string,
  fallback = 'Davetli'
): [string, string | null] {
  const parts = names
    .split(/(?:\s+(?:ve|and|und|y|e|и|و)\s+|\s*(?:&|\+)\s*)/iu)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(' & ')];
  }
  return [names.trim() || fallback, null];
}

export function getInvitationHeading(eventType: string): string {
  switch (eventType) {
    case 'Düğün':
      return 'Düğünümüze davetlisiniz';
    case 'Nikah':
      return 'Nikahımıza davetlisiniz';
    case 'Nişan':
      return 'Nişanımıza davetlisiniz';
    case 'Söz':
      return 'Söz merasimimize davetlisiniz';
    case 'Kına':
      return 'Kına gecemize davetlisiniz';
    case 'Baby Shower':
      return 'Bebek kutlamamıza davetlisiniz';
    case 'Doğum Günü':
      return 'Doğum günü kutlamamıza davetlisiniz';
    default:
      return 'Bu özel günümüze davetlisiniz';
  }
}

const WHATSAPP_DICTIONARIES: Record<InvitationLocale, InvitationDictionary> = {
  tr: trInvitationCopy,
  en: enInvitationCopy,
  de: deInvitationCopy,
  es: esInvitationCopy,
  it: itInvitationCopy,
  ar: arInvitationCopy,
  ru: ruInvitationCopy,
};

function interpolateSimple(template: string, params: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? params[key] : match
  );
}

const WHATSAPP_INTL_TAGS: Record<InvitationLocale, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  ar: 'ar-EG-u-ca-gregory-nu-latn',
  ru: 'ru-RU',
};

function formatWhatsAppDate(data: InvitationData, locale: InvitationLocale): string {
  const rawDate = data.date.trim();
  const iso = data.eventDateIso?.trim();
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    const utcMidday = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    if (
      utcMidday.getUTCFullYear() === y &&
      utcMidday.getUTCMonth() === m - 1 &&
      utcMidday.getUTCDate() === d
    ) {
      return new Intl.DateTimeFormat(WHATSAPP_INTL_TAGS[locale], {
        timeZone: 'UTC',
        calendar: 'gregory',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(utcMidday);
    }
  }
  return rawDate || '-';
}

function formatWhatsAppTime(data: InvitationData, locale: InvitationLocale): string {
  const rawTime = data.time.trim();
  const t24 = data.eventTime24?.trim();
  if (t24 && /^([01]\d|2[0-3]):([0-5]\d)$/.test(t24)) {
    const [h, min] = t24.split(':').map(Number);
    const utcTime = new Date(Date.UTC(2027, 0, 1, h, min, 0));
    const formatted = new Intl.DateTimeFormat(WHATSAPP_INTL_TAGS[locale], {
      timeZone: 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: locale === 'en' ? 'h12' : 'h23',
    }).format(utcTime);
    return formatted || rawTime || '-';
  }
  return rawTime || '-';
}

export function buildWhatsAppMessage(
  template: TemplateDefinition,
  data: InvitationData,
  sideChoice?: SplitSideChoice
): string {
  const locale: InvitationLocale =
    (typeof data.invitationLocale === 'string'
      ? normalizeLocale(data.invitationLocale.trim())
      : null) ?? 'tr';
  const copy = WHATSAPP_DICTIONARIES[locale];
  const heading = Object.prototype.hasOwnProperty.call(copy.headings, data.eventType)
    ? copy.headings[data.eventType as InvitationEventTypeKey]
    : copy.headings.default;

  const displayDate = formatWhatsAppDate(data, locale);
  const displayTime = formatWhatsAppTime(data, locale);

  const lines = [
    `*${data.names.trim() || copy.common.invitationTitleFallback}*`,
    heading,
    '',
    data.subtitle.trim(),
    '',
    interpolateSimple(copy.share.dateLine, { date: displayDate }),
    interpolateSimple(copy.share.timeLine, { time: displayTime }),
    interpolateSimple(copy.share.venueLine, { venue: data.venue.trim() || '-' }),
  ];

  if (sideChoice) {
    if (template.splitVariant === 'baby-shower') {
      const value =
        sideChoice === 'left'
          ? copy.sideChoice.babyShower.leftShareValue
          : copy.sideChoice.babyShower.rightShareValue;
      lines.push(
        interpolateSimple(copy.share.sideLine, {
          label: copy.sideChoice.babyShower.sharePrefix,
          value,
        })
      );
    } else if (
      data.eventType === 'Düğün' ||
      data.eventType === 'Nikah' ||
      template.splitVariant === 'wedding-sides'
    ) {
      const value =
        sideChoice === 'left'
          ? copy.sideChoice.wedding.leftLabel
          : copy.sideChoice.wedding.rightLabel;
      lines.push(
        interpolateSimple(copy.share.sideLine, {
          label: copy.sideChoice.wedding.sharePrefix,
          value,
        })
      );
    }
  }

  lines.push('', copy.share.whatsAppClosing);
  return lines.join('\n');
}
