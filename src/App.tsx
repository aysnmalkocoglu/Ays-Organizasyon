/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Monitor,
  Share2,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {
  EVENT_CATEGORIES,
  formatCardSummary,
  getInitialDrafts,
  getSpeedScale,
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
import { TemplateCatalogStrip } from './components/TemplateCatalogStrip';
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
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ShareExportModal } from './components/ShareExportModal';
import { GuestInvitationView } from './components/GuestInvitationView';
import {
  decodeInvitationFromUrl,
  fetchSharedInvitationByCode,
  parseShortCodeFromUrl,
  type DecodedSharedInvitation,
} from './utils/share';
import { melodyPlayer } from './utils/audio';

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
  const [isFullScreenPreview, setIsFullScreenPreview] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [guestPreviewUrl, setGuestPreviewUrl] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeTemplate = useMemo(
    () => TEMPLATES.find((t) => t.id === activeTemplateId) ?? TEMPLATES[0],
    [activeTemplateId]
  );

  const activeData = drafts[activeTemplateId];
  const speedScale = getSpeedScale(transitionSpeed);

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
    setAiError(null);
    const track = sharedGuest
      ? sharedGuest.data.musicTrack ?? 'music-box'
      : activeData.musicTrack ?? 'music-box';
    melodyPlayer.setTrack(track);
  }, [activeTemplateId, activeData.musicTrack, sharedGuest]);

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
      melodyPlayer.start(activeData.musicTrack ?? 'music-box');
      setSoundOn(true);
    }
  };

  const handleSelectMusicTrack = (trackId: MusicTrackId) => {
    handleFieldChange({ musicTrack: trackId });
    melodyPlayer.start(trackId);
    setSoundOn(true);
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
    document.getElementById('studyo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      ? 'w-full max-w-[370px] h-[640px] rounded-[36px] border-[9px] border-[#1F1E1C] shadow-[0_32px_68px_-22px_rgba(29,28,26,0.46)]'
      : deviceMode === 'tablet'
        ? 'w-full max-w-[650px] h-[650px] rounded-[20px] border-[7px] border-[#262522] shadow-[0_26px_54px_-24px_rgba(29,28,26,0.36)]'
        : 'w-full h-[650px] rounded-lg border border-[#D4D1C8] shadow-[0_18px_40px_-26px_rgba(29,28,26,0.22)]';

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
    const props = {
      data: tplData,
      deviceMode: (fullScreen ? 'tablet' : deviceMode) as DeviceMode,
      speedScale,
      playTrigger: trigger,
      soundOn,
      onToggleSound: () => {
        if (soundOn) {
          melodyPlayer.stop();
          setSoundOn(false);
        } else {
          melodyPlayer.start(tplData.musicTrack ?? 'music-box');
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

    if (showEmbeddedCurtain) {
      return (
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
        return <CreamButterflyTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'split-choice':
        return (
          <SplitChoiceTemplate
            key={`${tpl.id}${keySuffix}`}
            {...props}
            variant={tpl.splitVariant ?? 'baby-shower'}
            sideChoice={tplSide}
            onSelectSide={sharedGuest ? (choice) => setSharedGuest({ ...sharedGuest, sideChoice: choice }) : handleSelectSide}
          />
        );
      case 'eucalyptus-envelope':
        return <EucalyptusEnvelopeTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'stage-curtain':
        return <StageCurtainTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'gift-box':
        return <GiftBoxTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'frosted-veil':
        return <FrostedVeilTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'wax-letter-fold':
        return <WaxLetterFoldTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'polaroid-frame':
        return <PolaroidFrameTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'starry-lantern':
        return <StarryLanternTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'passport-boarding':
        return <PassportBoardingTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'cloud-cradle':
        return <CloudCradleTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'pet-friends-birthday':
        return <PetFriendsBirthdayTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'cinema-gala':
        return <CinemaGalaTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
      case 'cinematic-wedding':
        return (
          <CinematicWeddingTemplate
            key={`${tpl.id}${keySuffix}`}
            {...props}
            variant={tpl.cinemaVariant ?? 'bosphorus'}
          />
        );
      default:
        return <WroughtIronArchTemplate key={`${tpl.id}${keySuffix}`} {...props} />;
    }
  };

  const renderActiveTemplate = (fullScreen: boolean) =>
    renderTemplateFor(activeTemplate, activeData, sideChoice, fullScreen, playTrigger);

  if (loadingSharedLink) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center bg-[#1C1814] text-[#FAF5EB]">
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
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F3EF] pb-24 text-[#1D1C1A]">
      {/* Strict 3-Zone Top Bar — zero right-edge clipping on mobile */}
      <header className="sticky top-0 z-40 border-b border-[#DFDDD6] bg-[#F4F3EF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-3 sm:gap-6 sm:px-6 lg:gap-8 lg:px-8">
          <a
            href="#katalog"
            className="min-w-0 truncate font-serif text-xl font-medium tracking-tight text-[#1D1C1A] whitespace-nowrap sm:text-2xl"
          >
            Davetname
          </a>

          <nav
            aria-label="Davetiye grupları"
            className="hidden items-center gap-5 text-sm font-medium text-[#5A564E] md:flex lg:gap-6"
          >
            {EVENT_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    handleSelectCategory(cat.id);
                    document
                      .getElementById('katalog')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#1D1C1A] text-[#1D1C1A]'
                      : 'border-transparent hover:border-[#B9B4A9] hover:text-[#1D1C1A]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById('kisisellestir')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="shrink-0 rounded-md bg-[#1D1C1A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#35332E] whitespace-nowrap sm:px-4"
          >
            Düzenle
          </button>
        </div>
      </header>

      <main>
        {/* Top Event Grouped Template Catalog */}
        <TemplateCatalogStrip
          activeCategory={activeCategory}
          activeTemplateId={activeTemplateId}
          selectedTemplateId={selectedTemplateId}
          drafts={drafts}
          onSelectCategory={handleSelectCategory}
          onSelectTemplate={handleTemplateSwitch}
        />

        {/* Studio Preview & Live Form */}
        <section
          id="studyo"
          aria-label="Canlı önizleme ve kişiselleştirme stüdyosu"
          className="mx-auto max-w-[1360px] px-3 pt-4 pb-8 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left: Toolbar (Device + Transition Speed) + Live Preview Stage */}
            <div className="flex min-w-0 flex-col lg:col-span-7 xl:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#DFDDD6] bg-white px-3 py-2.5 sm:px-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-[#66625A]">
                  <span className="truncate font-medium text-[#1D1C1A]">
                    {activeTemplate.name}
                  </span>
                  <PWAInstallButton />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Geçiş Hızı Selector right on the preview screen */}
                  <div
                    role="group"
                    aria-label="Animasyon geçiş hızı"
                    className="inline-flex items-center gap-0.5 rounded-md bg-[#F2F1EC] p-0.5"
                  >
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTransitionSpeed(opt.id)}
                        className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          transitionSpeed === opt.id
                            ? 'bg-white text-[#1D1C1A] shadow-xs'
                            : 'text-[#615D55] hover:text-[#1D1C1A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Telefon / Tablet / Web Switcher */}
                  <div
                    role="tablist"
                    aria-label="Önizleme ekran boyutu"
                    className="inline-flex items-center gap-0.5 rounded-md bg-[#F2F1EC] p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={deviceMode === 'mobile'}
                      onClick={() => setDeviceMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        deviceMode === 'mobile'
                          ? 'bg-white text-[#1D1C1A] shadow-xs'
                          : 'text-[#615D55] hover:text-[#1D1C1A]'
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
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        deviceMode === 'tablet'
                          ? 'bg-white text-[#1D1C1A] shadow-xs'
                          : 'text-[#615D55] hover:text-[#1D1C1A]'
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
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        deviceMode === 'web'
                          ? 'bg-white text-[#1D1C1A] shadow-xs'
                          : 'text-[#615D55] hover:text-[#1D1C1A]'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      <span>Web</span>
                    </button>
                  </div>

                  {/* Full-Screen Preview Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsFullScreenPreview(true);
                      setPlayTrigger((k) => k + 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D1C8] bg-[#1D1C1A] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#35332E] whitespace-nowrap shrink-0"
                    title="Tam ekran telefon önizlemesi"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Tam Ekran</span>
                  </button>
                </div>
              </div>

              {/* Neutral Preview Stage with Animated Color Aura */}
              <div className="relative flex min-h-[680px] w-full items-center justify-center overflow-hidden rounded-lg border border-[#DFDDD6] bg-[#E8E6E0] p-3 sm:p-6">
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
                      className="pointer-events-none absolute left-1/2 top-2 z-50 h-5 w-24 -translate-x-1/2 rounded-full bg-[#1C1B19] shadow-sm"
                    />
                  )}

                  {isFullScreenPreview ? (
                    <div className="flex h-full w-full items-center justify-center bg-[#FAF9F6] px-6 text-center text-xs text-[#6B665D]">
                      Tam ekran önizleme açık
                    </div>
                  ) : (
                    renderActiveTemplate(false)
                  )}
                </div>
              </div>
            </div>

            {/* Right: Customization Form */}
            <div className="min-w-0 lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4">
              <StudioForm
                template={activeTemplate}
                data={activeData}
                isGenerating={isGenerating}
                aiError={aiError}
                soundOn={soundOn}
                onChange={handleFieldChange}
                onSelectMusicTrack={handleSelectMusicTrack}
                onToggleSound={handleToggleSound}
                onGenerateCopy={handleGenerateCopy}
                onResetDefaults={handleResetDefaults}
              />
            </div>
          </div>
        </section>
      </main>

      <OfflineIndicator />

      {/* Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[70] max-w-[92vw] -translate-x-1/2 rounded-md bg-[#1D1C1A] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg animate-fade-in-soft"
        >
          {toastMessage}
        </div>
      )}

      {/* Compact Fixed Bottom Bar — zero overflow on narrow screens */}
      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D8D5CD] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
          <div className="hidden min-w-0 flex-col md:flex">
            <span className="truncate text-sm font-medium text-[#1D1C1A]">
              {activeTemplate.name}
            </span>
            <span className="truncate text-xs text-[#6B665D] tabular-nums">
              {formatCardSummary(activeData)}
            </span>
          </div>

          <div className="flex w-full items-center justify-end gap-2 md:w-auto">
            <button
              type="button"
              onClick={handleOpenShare}
              className="inline-flex min-h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#CFCBC1] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A] hover:bg-white sm:flex-none sm:px-4 whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5 shrink-0" />
              <span>İndir / Paylaş</span>
            </button>

            <button
              type="button"
              onClick={handleChooseTemplate}
              className="inline-flex min-h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#1D1C1A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#34322D] sm:flex-none sm:px-5 whitespace-nowrap"
            >
              {selectedTemplateId === activeTemplateId && (
                <Check className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Bu şablonu seç</span>
            </button>
          </div>
        </div>
      </footer>
      {/* Full-Screen Phone Preview Modal (100dvh, zero studio scroll) */}
      {isFullScreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeTemplate.name} tam ekran önizleme`}
          className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden"
          style={{ backgroundColor: activeData.backgroundColor || '#FAF6EE' }}
        >
          <div className="relative h-full w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            {renderActiveTemplate(true)}

            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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

      {/* Share & Download Modal */}
      <ShareExportModal
        open={isShareModalOpen}
        template={activeTemplate}
        data={activeData}
        sideChoice={sideChoice}
        onClose={() => setIsShareModalOpen(false)}
        onOpenGuestPreview={(url) => {
          setIsFullScreenPreview(false);
          handleOpenGuestPreview(url);
        }}
        onNotify={showToast}
      />
    </div>
  );
}
