/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Maximize2,
  Menu,
  Monitor,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Wand2,
  X,
} from 'lucide-react';
import {
  formatCardSummary,
  getInitialDrafts,
  getSpeedScale,
  isDarkColor,
  SPEED_OPTIONS,
  TEMPLATES,
  type DeviceMode,
  type EventCategory,
  type InvitationData,
  type MusicTrackId,
  type SplitSideChoice,
  type TemplateId,
  type TransitionSpeedId,
} from './types/invitation';
import { CategoryDrawer } from './components/CategoryDrawer';
import { AnimationPanel } from './components/AnimationPanel';
import { FontPickerPanel } from './components/FontPickerPanel';
import { StoryEditorModal } from './components/StoryEditorModal';
import { TransitionStage } from './components/TransitionStage';
import { TemplateCatalogStrip } from './components/TemplateCatalogStrip';
import { SiteFooter } from './components/SiteFooter';
import { StudioForm } from './components/StudioForm';
import { CreamButterflyTemplate } from './components/templates/CreamButterflyTemplate';
import { SplitChoiceTemplate } from './components/templates/SplitChoiceTemplate';
import { EucalyptusEnvelopeTemplate } from './components/templates/EucalyptusEnvelopeTemplate';
import { WroughtIronArchTemplate } from './components/templates/WroughtIronArchTemplate';
import { StageCurtainTemplate } from './components/templates/StageCurtainTemplate';
import { GiftBoxTemplate } from './components/templates/GiftBoxTemplate';
import { FrostedVeilTemplate } from './components/templates/FrostedVeilTemplate';
import { WaxLetterFoldTemplate } from './components/templates/WaxLetterFoldTemplate';
import { PolaroidFrameTemplate } from './components/templates/PolaroidFrameTemplate';
import { StarryLanternTemplate } from './components/templates/StarryLanternTemplate';
import { PassportBoardingTemplate } from './components/templates/PassportBoardingTemplate';
import { CloudCradleTemplate } from './components/templates/CloudCradleTemplate';
import { PetFriendsBirthdayTemplate } from './components/templates/PetFriendsBirthdayTemplate';
import { CinemaGalaTemplate } from './components/templates/CinemaGalaTemplate';
import { CinematicWeddingTemplate } from './components/templates/CinematicWeddingTemplate';
import { CustomCinemaShimmerTemplate } from './components/templates/CustomCinemaShimmerTemplate';
import { CustomMonogramEnvelopeTemplate } from './components/templates/CustomMonogramEnvelopeTemplate';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ShareExportModal } from './components/ShareExportModal';
import { GuestInvitationView } from './components/GuestInvitationView';
import { CountdownTimer } from './components/CountdownTimer';
import {
  decodeInvitationFromUrl,
  fetchSharedInvitationByCode,
  parseShortCodeFromUrl,
  type DecodedSharedInvitation,
} from './utils/share';
import { melodyPlayer } from './utils/audio';
import {
  deleteCustomAudio,
  deriveNameFromAudioUrl,
  formatAudioSize,
  isValidCustomAudioUrl,
  loadCustomAudio,
  saveCustomAudio,
} from './utils/customAudio';

const STORAGE_DRAFTS_KEY = 'davetname_drafts_v3';
const STORAGE_SELECTED_KEY = 'davetname_selected_template_v3';

function loadSavedDrafts(): Record<TemplateId, InvitationData> {
  const fallback = getInitialDrafts();
  try {
    const raw = window.localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Record<TemplateId, Partial<InvitationData>>>;
    return TEMPLATES.reduce(
      (acc, tpl) => {
        acc[tpl.id] = {
          ...tpl.defaults,
          ...(parsed[tpl.id] ?? {}),
        };
        return acc;
      },
      {} as Record<TemplateId, InvitationData>
    );
  } catch {
    return fallback;
  }
}

function loadSelectedTemplate(): TemplateId | null {
  try {
    const val = window.localStorage.getItem(STORAGE_SELECTED_KEY);
    if (val && TEMPLATES.some((t) => t.id === val)) {
      return val as TemplateId;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [sharedGuest, setSharedGuest] = useState<DecodedSharedInvitation | null>(() =>
    decodeInvitationFromUrl()
  );
  const [loadingSharedLink, setLoadingSharedLink] = useState<boolean>(() =>
    Boolean(parseShortCodeFromUrl())
  );
  const [activeCategory, setActiveCategory] = useState<EventCategory>('Düğün');
  const [activeTemplateId, setActiveTemplateId] = useState<TemplateId>('bosphorus-cinema-wedding');
  const [selectedTemplateId, setSelectedTemplateId] = useState<TemplateId | null>(loadSelectedTemplate);
  const [drafts, setDrafts] = useState<Record<TemplateId, InvitationData>>(loadSavedDrafts);
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('mobile');
  const [transitionSpeed, setTransitionSpeed] = useState<TransitionSpeedId>('normal');
  const [sideChoice, setSideChoice] = useState<SplitSideChoice>(null);
  const [colorPulseKey, setColorPulseKey] = useState(0);
  const [playTrigger, setPlayTrigger] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [activeView, setActiveView] = useState<'catalog' | 'editor'>('catalog');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAnimationPanelOpen, setIsAnimationPanelOpen] = useState(false);
  const [isFontPickerOpen, setIsFontPickerOpen] = useState(false);
  const [isStoryEditorOpen, setIsStoryEditorOpen] = useState(false);
  const [transitionReplayKey, setTransitionReplayKey] = useState(0);
  const [isFullScreenPreview, setIsFullScreenPreview] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [guestPreviewUrl, setGuestPreviewUrl] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [localCustomAudio, setLocalCustomAudio] = useState<{
    templateId: TemplateId;
    url: string;
    name: string;
    sizeLabel: string;
  } | null>(null);
  const localAudioUrlRef = useRef<string | null>(null);

  const activeTemplate = useMemo(
    () => TEMPLATES.find((t) => t.id === activeTemplateId) ?? TEMPLATES[0],
    [activeTemplateId]
  );

  const activeData = drafts[activeTemplateId];
  const speedScale = activeData.transitionSpeedScale ?? getSpeedScale(transitionSpeed);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore storage quota errors
    }
  }, [drafts]);

  useEffect(() => {
    const shortCode = parseShortCodeFromUrl();
    if (!shortCode) return;
    let active = true;
    fetchSharedInvitationByCode(shortCode)
      .then((decoded) => {
        if (!active) return;
        if (decoded) {
          setSharedGuest(decoded);
          setGuestPreviewUrl(window.location.href);
        } else {
          showToast('Bu kısa bağlantı bulunamadı veya süresi dolmuş.');
          try {
            window.history.replaceState({}, '', '/');
          } catch {
            // Ignore history error
          }
        }
      })
      .finally(() => {
        if (active) setLoadingSharedLink(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadCustomAudio(activeTemplateId).then((record) => {
      if (cancelled) return;
      if (localAudioUrlRef.current) {
        URL.revokeObjectURL(localAudioUrlRef.current);
        localAudioUrlRef.current = null;
      }
      if (record) {
        const objectUrl = URL.createObjectURL(record.blob);
        localAudioUrlRef.current = objectUrl;
        setLocalCustomAudio({
          templateId: activeTemplateId,
          url: objectUrl,
          name: record.name,
          sizeLabel: formatAudioSize(record.size),
        });
      } else {
        setLocalCustomAudio(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTemplateId]);

  const savedLocalAudioForActive =
    localCustomAudio && localCustomAudio.templateId === activeTemplateId
      ? localCustomAudio
      : null;

  const availableCustomAudioSrc = savedLocalAudioForActive
    ? savedLocalAudioForActive.url
    : activeData.customMusicUrl && isValidCustomAudioUrl(activeData.customMusicUrl)
      ? activeData.customMusicUrl
      : null;

  const effectiveCustomAudioSrc = sharedGuest
    ? sharedGuest.data.useCustomMusic !== false &&
      sharedGuest.data.customMusicUrl &&
      isValidCustomAudioUrl(sharedGuest.data.customMusicUrl)
      ? sharedGuest.data.customMusicUrl
      : null
    : activeData.useCustomMusic !== false
      ? availableCustomAudioSrc
      : null;

  useEffect(() => {
    setAiError(null);
    const track = sharedGuest
      ? sharedGuest.data.musicTrack ?? 'music-box'
      : activeData.musicTrack ?? 'music-box';
    melodyPlayer.setTrack(track);
    melodyPlayer.setCustomAudio(effectiveCustomAudioSrc);
  }, [activeTemplateId, activeData.musicTrack, effectiveCustomAudioSrc, sharedGuest]);

  useEffect(() => {
    if (!isFullScreenPreview) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isShareModalOpen) {
        setIsFullScreenPreview(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullScreenPreview, isShareModalOpen]);

  useEffect(() => {
    return () => {
      melodyPlayer.dispose();
      if (localAudioUrlRef.current) {
        URL.revokeObjectURL(localAudioUrlRef.current);
        localAudioUrlRef.current = null;
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleToggleSound = () => {
    if (soundOn) {
      melodyPlayer.stop();
      setSoundOn(false);
    } else {
      melodyPlayer.start(activeData.musicTrack ?? 'music-box', effectiveCustomAudioSrc);
      setSoundOn(true);
    }
  };

  const handleSelectMusicTrack = (trackId: MusicTrackId) => {
    handleFieldChange({ musicTrack: trackId, useCustomMusic: false });
    melodyPlayer.start(trackId, null);
    setSoundOn(true);
  };

  const handleSelectCustomMusic = () => {
    if (!availableCustomAudioSrc) return;
    handleFieldChange({ useCustomMusic: true });
    melodyPlayer.start(activeData.musicTrack ?? 'music-box', availableCustomAudioSrc);
    setSoundOn(true);
  };

  const handleUploadCustomAudio = async (file: File) => {
    const record = await saveCustomAudio(activeTemplateId, file);
    if (localAudioUrlRef.current) {
      URL.revokeObjectURL(localAudioUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(record.blob);
    localAudioUrlRef.current = objectUrl;
    setLocalCustomAudio({
      templateId: activeTemplateId,
      url: objectUrl,
      name: record.name,
      sizeLabel: formatAudioSize(record.size),
    });
    handleFieldChange({
      customMusicName: record.name,
      customMusicUrl: undefined,
      useCustomMusic: true,
    });
    melodyPlayer.start(activeData.musicTrack ?? 'music-box', objectUrl);
    setSoundOn(true);
    showToast(`"${record.name}" müziği eklendi ve çalınıyor.`);
  };

  const handleSetCustomAudioUrl = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!isValidCustomAudioUrl(trimmed)) {
      throw new Error('Lütfen https:// ile başlayan geçerli bir ses bağlantısı girin.');
    }
    await deleteCustomAudio(activeTemplateId);
    if (localAudioUrlRef.current) {
      URL.revokeObjectURL(localAudioUrlRef.current);
      localAudioUrlRef.current = null;
    }
    setLocalCustomAudio(null);
    const displayName = deriveNameFromAudioUrl(trimmed);
    handleFieldChange({
      customMusicUrl: trimmed,
      customMusicName: displayName,
      useCustomMusic: true,
    });
    melodyPlayer.start(activeData.musicTrack ?? 'music-box', trimmed);
    setSoundOn(true);
    showToast('Ses bağlantısı eklendi.');
  };

  const handleRemoveCustomAudio = async () => {
    await deleteCustomAudio(activeTemplateId);
    if (localAudioUrlRef.current) {
      URL.revokeObjectURL(localAudioUrlRef.current);
      localAudioUrlRef.current = null;
    }
    setLocalCustomAudio(null);
    handleFieldChange({
      customMusicName: undefined,
      customMusicUrl: undefined,
      useCustomMusic: false,
    });
    melodyPlayer.setCustomAudio(null);
    showToast('Özel müzik kaldırıldı.');
  };

  const handleFieldChange = (patch: Partial<InvitationData>) => {
    if (patch.themeColor || patch.backgroundColor) {
      setColorPulseKey((k) => k + 1);
    }
    setDrafts((prev) => ({
      ...prev,
      [activeTemplateId]: {
        ...prev[activeTemplateId],
        ...patch,
      },
    }));
  };

  const handleSelectCategory = (cat: EventCategory) => {
    setActiveCategory(cat);
    const matching = TEMPLATES.filter((t) => t.categories.includes(cat));
    if (matching.length > 0 && !matching.some((t) => t.id === activeTemplateId)) {
      setActiveTemplateId(matching[0].id);
      setSideChoice(null);
      setPlayTrigger(0);
    }
    setActiveView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSide = (choice: SplitSideChoice) => {
    setSideChoice(choice);
    if (activeTemplate.splitVariant === 'baby-shower') {
      if (choice === 'left') handleFieldChange({ themeColor: '#4E82AE', backgroundColor: '#EEF5FA' });
      if (choice === 'right') handleFieldChange({ themeColor: '#C66B82', backgroundColor: '#FCF2F4' });
    } else if (activeTemplate.splitVariant === 'wedding-sides') {
      if (choice === 'left') handleFieldChange({ themeColor: '#3D6587', backgroundColor: '#F2F6FA' });
      if (choice === 'right') handleFieldChange({ themeColor: '#B75E75', backgroundColor: '#FCF4F6' });
    } else if (choice !== null && activeData.showSideChoiceIntro) {
      // Smoothly transition into the chosen template's opening animation after side selection
      setPlayTrigger((k) => k + 1);
    }
  };

  const handleResetDefaults = () => {
    setDrafts((prev) => ({
      ...prev,
      [activeTemplateId]: { ...activeTemplate.defaults },
    }));
    setSideChoice(null);
    setAiError(null);
    setPlayTrigger(0);
  };

  const handleTemplateSwitch = (id: TemplateId) => {
    setActiveTemplateId(id);
    setSideChoice(null);
    setPlayTrigger(0);
    setActiveView('editor');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToCatalog = () => {
    setActiveView('catalog');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleGenerateCopy = async () => {
    setIsGenerating(true);
    setAiError(null);

    try {
      const response = await fetch('/api/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: activeTemplate.id,
          templateName: activeTemplate.name,
          eventType: activeData.eventType,
          names: activeData.names,
          date: activeData.date,
          time: activeData.time,
          venue: activeData.venue,
          currentSubtitle: activeData.subtitle,
          genderChoice:
            activeTemplate.splitVariant === 'baby-shower'
              ? sideChoice === 'left'
                ? 'boy'
                : sideChoice === 'right'
                  ? 'girl'
                  : undefined
              : undefined,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        subtitle?: string;
        error?: string;
      };

      if (!response.ok || !payload.subtitle) {
        setAiError(payload.error || 'Metin üretilemedi. Lütfen tekrar deneyin.');
        return;
      }

      handleFieldChange({ subtitle: payload.subtitle });
    } catch {
      setAiError('Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Launch full-screen phone preview with the 3-scene opening -> transition -> card animation
  const handleChooseTemplate = () => {
    setSelectedTemplateId(activeTemplateId);
    try {
      window.localStorage.setItem(STORAGE_SELECTED_KEY, activeTemplateId);
    } catch {
      // Ignore storage error
    }
    setSideChoice(null);
    setIsFullScreenPreview(true);
    setPlayTrigger((k) => k + 1);
    showToast(`“${activeTemplate.name}” tam ekran açılıyor.`);
  };

  // Open share/export sheet with PNG poster download, shareable link, WhatsApp, and .ics calendar
  const handleOpenShare = () => {
    setIsShareModalOpen(true);
  };

  const handleOpenGuestPreview = (shareUrl: string) => {
    setGuestPreviewUrl(shareUrl);
    setSharedGuest({
      template: activeTemplate,
      data: activeData,
      sideChoice,
    });
    setPlayTrigger((k) => k + 1);
  };

  const handleExitGuestView = () => {
    setSharedGuest(null);
    setGuestPreviewUrl(null);
    try {
      const cleanUrl = new URL(window.location.href);
      if (
        cleanUrl.pathname.startsWith('/d/') ||
        cleanUrl.searchParams.has('davet') ||
        cleanUrl.hash.startsWith('#davet=')
      ) {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      // Ignore history API error
    }
  };

  const frameStyleClass =
    deviceMode === 'mobile'
      ? 'w-full max-w-[370px] h-[640px] rounded-[40px] border-[9px] border-[#1A1816] shadow-[0_38px_80px_-24px_rgba(23,21,19,0.48),0_0_0_1px_rgba(197,165,106,0.22)]'
      : deviceMode === 'tablet'
        ? 'w-full max-w-[650px] h-[650px] rounded-[24px] border-[7px] border-[#1F1D1B] shadow-[0_30px_64px_-24px_rgba(23,21,19,0.38)]'
        : 'w-full h-[650px] rounded-xl border border-[#DDD7CD] shadow-[0_20px_46px_-26px_rgba(23,21,19,0.24)]';

  const shouldShowEmbeddedWeddingSideCurtain =
    Boolean(activeData.showSideChoiceIntro) &&
    activeTemplate.renderer !== 'split-choice' &&
    sideChoice === null;

  const renderTemplateFor = (
    tpl: (typeof TEMPLATES)[number],
    tplData: InvitationData,
    tplSide: SplitSideChoice,
    fullScreen: boolean,
    trigger: number
  ) => {
    const effectiveScale = tplData.transitionSpeedScale ?? getSpeedScale(transitionSpeed);
    const props = {
      data: tplData,
      deviceMode: (fullScreen ? 'tablet' : deviceMode) as DeviceMode,
      speedScale: effectiveScale,
      playTrigger: trigger,
      soundOn,
      onToggleSound: () => {
        if (soundOn) {
          melodyPlayer.stop();
          setSoundOn(false);
        } else {
          const customSrc =
            tplData.useCustomMusic !== false
              ? sharedGuest
                ? tplData.customMusicUrl && isValidCustomAudioUrl(tplData.customMusicUrl)
                  ? tplData.customMusicUrl
                  : null
                : availableCustomAudioSrc
              : null;
          melodyPlayer.start(tplData.musicTrack ?? 'music-box', customSrc);
          setSoundOn(true);
        }
      },
    };
    const keySuffix = fullScreen ? '-fs' : '-inline';

    const showEmbeddedCurtain =
      Boolean(tplData.showSideChoiceIntro) &&
      tpl.renderer !== 'split-choice' &&
      tplSide === null &&
      !sharedGuest;

    const wrapWithTransition = (node: React.ReactNode) => (
      <TransitionStage
        effect={tplData.transitionEffect}
        direction={tplData.transitionDirection}
        intensity={tplData.transitionIntensity}
        speedScale={effectiveScale}
        reverse={tplData.transitionReverse}
        replayKey={`${tpl.id}-${trigger}-${transitionReplayKey}`}
      >
        {node}
      </TransitionStage>
    );

    if (showEmbeddedCurtain) {
      return wrapWithTransition(
        <SplitChoiceTemplate
          key={`${tpl.id}-side-intro${keySuffix}`}
          {...props}
          variant="wedding-sides"
          sideChoice={tplSide}
          onSelectSide={handleSelectSide}
        />
      );
    }
    switch (tpl.renderer) {
      case 'cream-butterfly':
        return wrapWithTransition(<CreamButterflyTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'split-choice':
        return wrapWithTransition(
          <SplitChoiceTemplate
            key={`${tpl.id}${keySuffix}`}
            {...props}
            variant={tpl.splitVariant ?? 'baby-shower'}
            sideChoice={tplSide}
            onSelectSide={sharedGuest ? (choice) => setSharedGuest({ ...sharedGuest, sideChoice: choice }) : handleSelectSide}
          />
        );
      case 'eucalyptus-envelope':
        return wrapWithTransition(<EucalyptusEnvelopeTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'stage-curtain':
        return wrapWithTransition(<StageCurtainTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'gift-box':
        return wrapWithTransition(<GiftBoxTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'frosted-veil':
        return wrapWithTransition(<FrostedVeilTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'wax-letter-fold':
        return wrapWithTransition(<WaxLetterFoldTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'polaroid-frame':
        return wrapWithTransition(<PolaroidFrameTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'starry-lantern':
        return wrapWithTransition(<StarryLanternTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'passport-boarding':
        return wrapWithTransition(<PassportBoardingTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'cloud-cradle':
        return wrapWithTransition(<CloudCradleTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'pet-friends-birthday':
        return wrapWithTransition(<PetFriendsBirthdayTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'cinema-gala':
        return wrapWithTransition(<CinemaGalaTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'cinematic-wedding':
        return wrapWithTransition(
          <CinematicWeddingTemplate
            key={`${tpl.id}${keySuffix}`}
            {...props}
            variant={tpl.cinemaVariant ?? 'bosphorus'}
          />
        );
      case 'custom-cinema-shimmer':
        return wrapWithTransition(<CustomCinemaShimmerTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      case 'custom-monogram-envelope':
        return wrapWithTransition(<CustomMonogramEnvelopeTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
      default:
        return wrapWithTransition(<WroughtIronArchTemplate key={`${tpl.id}${keySuffix}`} {...props} />);
    }
  };

  const renderActiveTemplate = (fullScreen: boolean) =>
    renderTemplateFor(activeTemplate, activeData, sideChoice, fullScreen, playTrigger);

  if (loadingSharedLink) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#1C1814] text-[#FAF5EB]">
        <p className="font-serif text-lg tracking-wide opacity-90">Davetiye açılıyor...</p>
      </div>
    );
  }

  if (sharedGuest) {
    return (
      <>
        <GuestInvitationView
          template={sharedGuest.template}
          data={sharedGuest.data}
          sideChoice={sharedGuest.sideChoice}
          shareUrl={guestPreviewUrl ?? undefined}
          renderTemplate={() =>
            renderTemplateFor(
              sharedGuest.template,
              sharedGuest.data,
              sharedGuest.sideChoice,
              true,
              Math.max(1, playTrigger)
            )
          }
          onExitToStudio={handleExitGuestView}
          onNotify={showToast}
        />
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-24 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-md bg-[#1D1C1A] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg animate-fade-in-soft"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className={`min-h-screen w-full overflow-x-hidden bg-[#FAF8F4] text-[#1A1613] ${
        activeView === 'editor' ? 'pb-24' : ''
      }`}
    >
      {/* Centered Brand Header with Left 3-Line Menu Trigger */}
      <header className="sticky top-0 z-40 border-b border-[#EAE3D8]/90 bg-[#FAF8F4]/92 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto grid h-16 max-w-[1360px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-6 lg:px-10">
          {/* Left Zone: 3-line category drawer button */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Kategorileri aç"
              aria-expanded={isDrawerOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#171513] transition-colors hover:bg-[#EAE5DC] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171513]"
            >
              <Menu className="h-[22px] w-[22px] stroke-[1.75]" />
            </button>
          </div>

          {/* Center Zone: Dead-center Davetname wordmark */}
          <button
            type="button"
            onClick={handleBackToCatalog}
            className="justify-self-center font-serif text-[26px] font-medium leading-none tracking-[0.04em] text-[#171513] transition-opacity hover:opacity-75 whitespace-nowrap sm:text-[28px]"
          >
            Davetname
          </button>

          {/* Right Zone: Contextual return action inside editor view, clean empty balance in catalog */}
          <div className="flex items-center justify-end">
            {activeView === 'editor' && (
              <button
                type="button"
                onClick={handleBackToCatalog}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DDD7CD] bg-white px-3.5 py-1.5 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Şablonlar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <CategoryDrawer
        open={isDrawerOpen}
        activeCategory={activeCategory}
        onClose={() => setIsDrawerOpen(false)}
        onSelectCategory={handleSelectCategory}
      />

      <main>
        {activeView === 'catalog' ? (
          <>
            <TemplateCatalogStrip
              activeCategory={activeCategory}
              activeTemplateId={activeTemplateId}
              selectedTemplateId={selectedTemplateId}
              drafts={drafts}
              onSelectCategory={handleSelectCategory}
              onSelectTemplate={handleTemplateSwitch}
            />
            <SiteFooter
              onSelectCategory={handleSelectCategory}
              onSelectTemplate={handleTemplateSwitch}
            />
          </>
        ) : (
          /* Isolated Editor View — zero other templates visible above or below */
          <section
            id="studyo"
            aria-label="Canlı önizleme ve kişiselleştirme stüdyosu"
            className="mx-auto max-w-[1360px] px-4 pt-5 pb-10 sm:px-6 sm:pt-7 lg:px-10 animate-fade-in-soft"
          >
            {/* Quiet Editor Subheader */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#E7E2DA] pb-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E7342]">
                  {activeCategory}
                  <span className="mx-2 text-[#C9BFAF]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#7B7266]">{activeTemplate.categoryLabel}</span>
                </p>
                <h1 className="mt-1 truncate font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[34px]">
                  {activeTemplate.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsStoryEditorOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#CFC5B4] bg-[#FAF6EE] px-4 py-2 text-xs font-medium text-[#171513] shadow-xs transition-colors hover:border-[#8E7342] hover:bg-white whitespace-nowrap shrink-0"
                  title="Hikaye tarzında dokunarak düzenle"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#8E7342]" />
                  <span>Hikaye Düzenle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsFullScreenPreview(true);
                    setPlayTrigger((k) => k + 1);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#171513] px-4 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#332E29] whitespace-nowrap shrink-0"
                  title="Tam ekran telefon önizlemesi"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-[#DFC48D]" />
                  <span>Tam Ekran Önizle</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left: Refined Controls + Live Preview Stage */}
              <div className="flex min-w-0 flex-col lg:col-span-7 xl:col-span-8">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E4DFD7] bg-white px-3 py-2.5 shadow-[0_8px_24px_-20px_rgba(23,21,19,0.2)] sm:px-4">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {/* Geçiş Hızı Selector */}
                    <div
                      role="group"
                      aria-label="Animasyon geçiş hızı"
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#F3EFE9] p-1"
                    >
                      {SPEED_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTransitionSpeed(opt.id);
                            handleFieldChange({ transitionSpeedScale: undefined });
                            setTransitionReplayKey((k) => k + 1);
                          }}
                          className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap ${
                            !activeData.transitionSpeedScale && transitionSpeed === opt.id
                              ? 'bg-white text-[#171513] shadow-xs'
                              : 'text-[#686055] hover:text-[#171513]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {/* Canva-style Animation Side Panel Button */}
                    <button
                      type="button"
                      onClick={() => setIsAnimationPanelOpen(true)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#DCD3C4] bg-[#FAF7F1] px-3 py-1.5 text-[11px] font-medium text-[#171513] transition-colors hover:border-[#8E7342] hover:bg-white whitespace-nowrap shrink-0"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#8E7342]" />
                      <span>Animasyon</span>
                    </button>
                  </div>

                  {/* Telefon / Tablet / Web Switcher */}
                  <div
                    role="tablist"
                    aria-label="Önizleme ekran boyutu"
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#F3EFE9] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={deviceMode === 'mobile'}
                      onClick={() => setDeviceMode('mobile')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 ${
                        deviceMode === 'mobile'
                          ? 'bg-white text-[#171513] shadow-xs'
                          : 'text-[#686055] hover:text-[#171513]'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>Telefon</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={deviceMode === 'tablet'}
                      onClick={() => setDeviceMode('tablet')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 ${
                        deviceMode === 'tablet'
                          ? 'bg-white text-[#171513] shadow-xs'
                          : 'text-[#686055] hover:text-[#171513]'
                      }`}
                    >
                      <Tablet className="h-3.5 w-3.5" />
                      <span>Tablet</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={deviceMode === 'web'}
                      onClick={() => setDeviceMode('web')}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 ${
                        deviceMode === 'web'
                          ? 'bg-white text-[#171513] shadow-xs'
                          : 'text-[#686055] hover:text-[#171513]'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      <span>Web</span>
                    </button>
                  </div>
                </div>

                {/* Elevated Gallery Preview Stage with Animated Color Aura */}
                <div className="relative flex min-h-[680px] w-full items-center justify-center overflow-hidden rounded-3xl border border-[#E2DCD2] bg-gradient-to-b from-[#EDE9E2] via-[#E7E2D9] to-[#DDD6CA] p-4 shadow-inner sm:p-8">
                  <div
                    key={colorPulseKey}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 animate-aura-pulse"
                    style={{
                      background: `radial-gradient(circle at center, ${activeData.themeColor}40 0%, transparent 65%)`,
                    }}
                  />

                  <div
                    className={`relative z-10 overflow-hidden bg-white transition-all duration-300 ease-out ${frameStyleClass}`}
                  >
                    {deviceMode === 'mobile' && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-2 z-50 h-5 w-24 -translate-x-1/2 rounded-full bg-[#171513] shadow-sm"
                      />
                    )}

                    {isFullScreenPreview ? (
                      <div className="flex h-full w-full items-center justify-center bg-[#FAF8F5] px-6 text-center text-xs text-[#6B665D]">
                        Tam ekran önizleme açık
                      </div>
                    ) : (
                      <>
                        {renderActiveTemplate(false)}
                        {activeData.showCountdown !== false && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-40 flex justify-center px-3">
                            <CountdownTimer
                              date={activeData.date}
                              time={activeData.time}
                              accentColor={activeData.themeColor}
                              isDark={
                                activeTemplate.id === 'custom-cinema-shimmer' ||
                                activeTemplate.id === 'villa-candlelight-wedding' ||
                                activeTemplate.id === 'cinema-gala-birthday' ||
                                activeTemplate.id === 'starry-lantern-wedding' ||
                                isDarkColor(activeData.backgroundColor || '#FAF6EE')
                              }
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Customization Form */}
              <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
                <StudioForm
                  template={activeTemplate}
                  data={activeData}
                  isGenerating={isGenerating}
                  aiError={aiError}
                  soundOn={soundOn}
                  customAudioInfo={
                    savedLocalAudioForActive
                      ? {
                          source: 'file',
                          name: savedLocalAudioForActive.name,
                          detail: savedLocalAudioForActive.sizeLabel,
                          active: activeData.useCustomMusic !== false,
                        }
                      : activeData.customMusicUrl && isValidCustomAudioUrl(activeData.customMusicUrl)
                        ? {
                            source: 'url',
                            name: activeData.customMusicName || 'Özel Müzik Bağlantısı',
                            detail: 'Paylaşılabilir bağlantı',
                            active: activeData.useCustomMusic !== false,
                          }
                        : null
                  }
                  onChange={handleFieldChange}
                  onSelectMusicTrack={handleSelectMusicTrack}
                  onSelectCustomMusic={handleSelectCustomMusic}
                  onUploadCustomAudio={handleUploadCustomAudio}
                  onSetCustomAudioUrl={handleSetCustomAudioUrl}
                  onRemoveCustomAudio={handleRemoveCustomAudio}
                  onToggleSound={handleToggleSound}
                  onGenerateCopy={handleGenerateCopy}
                  onResetDefaults={handleResetDefaults}
                  onOpenAnimationPanel={() => setIsAnimationPanelOpen(true)}
                  onOpenFontPicker={() => setIsFontPickerOpen(true)}
                />
              </div>
            </div>
          </section>
        )}
      </main>

      <OfflineIndicator />

      {/* Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-full bg-[#171513] px-5 py-2.5 text-center text-xs font-medium text-[#FAF7F2] shadow-xl animate-fade-in-soft"
        >
          {toastMessage}
        </div>
      )}

      {/* Fixed Bottom Action Bar — shown only in editor view */}
      {activeView === 'editor' && (
        <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E1DBD1] bg-[#FAF8F5]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-10">
            <div className="hidden min-w-0 flex-col md:flex">
              <span className="truncate text-sm font-medium text-[#171513]">
                {activeTemplate.name}
              </span>
              <span className="truncate text-xs text-[#6E665B] tabular-nums">
                {formatCardSummary(activeData)}
              </span>
            </div>

            <div className="flex w-full items-center justify-end gap-2.5 md:w-auto">
              <button
                type="button"
                onClick={handleOpenShare}
                className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#CFC7BA] bg-white px-4 py-2 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] sm:flex-none sm:px-5 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>İndir / Paylaş</span>
              </button>

              <button
                type="button"
                onClick={handleChooseTemplate}
                className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#171513] px-5 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#312C27] sm:flex-none sm:px-6 whitespace-nowrap"
              >
                {selectedTemplateId === activeTemplateId && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#DFC48D]" />
                )}
                <span>Bu şablonu seç</span>
              </button>
            </div>
          </div>
        </footer>
      )}
      {/* Full-Screen Phone Preview Modal (100dvh, zero studio scroll) */}
      {isFullScreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeTemplate.name} tam ekran önizleme`}
          className="fixed inset-0 z-50 flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden overscroll-none"
          style={{
            backgroundColor:
              activeTemplate.id === 'custom-cinema-shimmer'
                ? '#0E0C0A'
                : activeTemplate.id === 'bosphorus-cinema-wedding'
                  ? '#EDE4D3'
                  : activeData.backgroundColor || '#FAF6EE',
          }}
        >
          <div className="relative h-full w-full">
            {renderActiveTemplate(true)}

            {activeData.showCountdown !== false && (
              <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.65rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-3">
                <CountdownTimer
                  date={activeData.date}
                  time={activeData.time}
                  accentColor={activeData.themeColor}
                  isDark={
                    activeTemplate.id === 'custom-cinema-shimmer' ||
                    activeTemplate.id === 'villa-candlelight-wedding' ||
                    activeTemplate.id === 'cinema-gala-birthday' ||
                    activeTemplate.id === 'starry-lantern-wedding' ||
                    isDarkColor(activeData.backgroundColor || '#FAF6EE')
                  }
                />
              </div>
            )}

            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setIsFullScreenPreview(false);
                  setIsStoryEditorOpen(true);
                }}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-4 py-2 text-xs font-medium text-[#F2D9A6] shadow-lg backdrop-blur-md transition-colors hover:bg-black/75 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Hikaye Düzenle</span>
              </button>

              <button
                type="button"
                onClick={handleOpenShare}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-black/75 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>İndir / Paylaş</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullScreenPreview(false)}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-[#1D1C1A]/85 px-5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-[#1D1C1A] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Düzenlemeye Dön</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instagram Story-Style Direct Tap-to-Edit Modal */}
      <StoryEditorModal
        open={isStoryEditorOpen}
        template={activeTemplate}
        data={activeData}
        soundOn={soundOn}
        customAudioInfo={
          savedLocalAudioForActive
            ? {
                source: 'file',
                name: savedLocalAudioForActive.name,
                detail: savedLocalAudioForActive.sizeLabel,
                active: activeData.useCustomMusic !== false,
              }
            : activeData.customMusicUrl && isValidCustomAudioUrl(activeData.customMusicUrl)
              ? {
                  source: 'url',
                  name: activeData.customMusicName || 'Özel Müzik Bağlantısı',
                  detail: 'Paylaşılabilir bağlantı',
                  active: activeData.useCustomMusic !== false,
                }
              : null
        }
        isGenerating={isGenerating}
        aiError={aiError}
        onClose={() => setIsStoryEditorOpen(false)}
        onChange={handleFieldChange}
        onSelectMusicTrack={handleSelectMusicTrack}
        onSelectCustomMusic={handleSelectCustomMusic}
        onUploadCustomAudio={handleUploadCustomAudio}
        onRemoveCustomAudio={handleRemoveCustomAudio}
        onToggleSound={handleToggleSound}
        onGenerateCopy={handleGenerateCopy}
        onOpenAnimationPanel={() => setIsAnimationPanelOpen(true)}
        onOpenFontPicker={() => setIsFontPickerOpen(true)}
        onOpenPreview={() => {
          setIsStoryEditorOpen(false);
          setIsFullScreenPreview(true);
          setPlayTrigger((k) => k + 1);
        }}
        onOpenShare={() => setIsShareModalOpen(true)}
        onNotify={showToast}
        suspendEscape={isAnimationPanelOpen || isFontPickerOpen || isShareModalOpen}
      />

      {/* Canva-style Slide-Over Font Picker Panel */}
      <FontPickerPanel
        open={isFontPickerOpen}
        data={activeData}
        onClose={() => setIsFontPickerOpen(false)}
        onSelectFont={(fontId) => handleFieldChange({ fontFamily: fontId })}
        onApplyPreset={(patch) => handleFieldChange(patch)}
      />

      {/* Canva-style Slide-Over Animation Panel */}
      <AnimationPanel
        open={isAnimationPanelOpen}
        template={activeTemplate}
        data={activeData}
        transitionSpeed={transitionSpeed}
        onClose={() => setIsAnimationPanelOpen(false)}
        onChangeData={handleFieldChange}
        onChangeSpeed={(spd) => setTransitionSpeed(spd)}
        onReplayPreview={() => {
          setTransitionReplayKey((k) => k + 1);
          setPlayTrigger((k) => k + 1);
        }}
        onOpenLivePreview={() => {
          setIsAnimationPanelOpen(false);
          setIsStoryEditorOpen(false);
          setIsFullScreenPreview(true);
          window.requestAnimationFrame(() => {
            setTransitionReplayKey((k) => k + 1);
            setPlayTrigger((k) => k + 1);
          });
        }}
      />

      {/* Share & Download Modal */}
      <ShareExportModal
        open={isShareModalOpen}
        template={activeTemplate}
        data={activeData}
        sideChoice={sideChoice}
        onClose={() => setIsShareModalOpen(false)}
        onOpenGuestPreview={(url) => {
          setIsFullScreenPreview(false);
          setIsStoryEditorOpen(false);
          setIsFontPickerOpen(false);
          setIsAnimationPanelOpen(false);
          handleOpenGuestPreview(url);
        }}
        onNotify={showToast}
      />
    </div>
  );
}
