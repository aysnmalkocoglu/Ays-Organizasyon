/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router';
import {
  ArrowLeft,
  Check,
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  Monitor,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  User,
  Wand2,
  X,
} from 'lucide-react';
import {
  formatCardSummary,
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
import { InvitationCanvasBoundary } from './components/InvitationCanvasBoundary';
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
import { SharedLinkErrorView } from './components/SharedLinkErrorView';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { NotFoundPage, type InvalidResourceInfo } from './components/NotFoundPage';
import { AccountPage } from './components/auth/AccountPage';
import { AuthCallbackPage } from './components/auth/AuthCallbackPage';
import { AuthLoginPage } from './components/auth/AuthLoginPage';
import { AuthResetPasswordPlaceholderPage } from './components/auth/AuthResetPasswordPlaceholderPage';
import { AuthSignupPage } from './components/auth/AuthSignupPage';
import { useAuth } from './auth/AuthContext';
import { CountdownTimer } from './components/CountdownTimer';
import { getLocalizedCategoryLabel, getLocalizedTemplateMeta } from './i18n/catalogLabels';
import { getLocalizedSpeedLabel } from './i18n/studioLabels';
import { useI18nSync } from './i18n/useI18nSync';
import {
  DEFAULT_LOCALE,
  getCategoryNameFromSlug,
  type UiLocale,
} from './routing/locales';
import { useLocaleContext } from './routing/LocaleContext';
import {
  AUTH_CALLBACK_PATH,
  AUTH_RESET_PASSWORD_PATH,
  buildAuthAccountPath,
  buildAuthLoginPath,
  buildAuthSignupPath,
  buildCategoryPath,
  buildLocalePath,
  buildStudioPath,
  parseLocaleFromPathname,
  SHORT_INVITATION_PATH_RE,
} from './routing/paths';
import {
  decodeInvitationFromUrl,
  fetchSharedInvitationByCodeDetailed,
  hasInlineSharePayloadInUrl,
  parseShortCodeFromUrl,
  type DecodedSharedInvitation,
  type SharedLinkLoadErrorCode,
} from './utils/share';
import { melodyPlayer } from './utils/audio';
import {
  CustomAudioError,
  deleteCustomAudio,
  deriveNameFromAudioUrl,
  formatAudioSize,
  isValidCustomAudioUrl,
  loadCustomAudio,
  saveCustomAudio,
} from './utils/customAudio';
import { resolveInvitationLocale } from './i18n/invitation';
import {
  applyDraftPatch,
  applyLocalizedSampleContent,
  createFreshDraft,
  loadCommittedTemplateIdsFromStorage,
  loadDraftsFromStorage,
  saveCommittedDraftsToStorage,
  STORAGE_SELECTED_KEY,
} from './utils/drafts';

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

const VALID_TEMPLATE_ID_SET = new Set<string>(TEMPLATES.map((t) => t.id));

type ResolvedRoute =
  | { kind: 'root' }
  | { kind: 'short-link'; code: string }
  | { kind: 'auth-callback' }
  | { kind: 'auth-reset-password' }
  | { kind: 'auth-redirect'; page: 'login' | 'signup' | 'account' }
  | { kind: 'auth-login'; locale: UiLocale }
  | { kind: 'auth-signup'; locale: UiLocale }
  | { kind: 'auth-account'; locale: UiLocale }
  | { kind: 'catalog'; locale: UiLocale }
  | { kind: 'category'; locale: UiLocale; category: EventCategory }
  | { kind: 'template-preview'; locale: UiLocale; templateId: TemplateId }
  | { kind: 'studio'; locale: UiLocale; templateId: TemplateId }
  | {
      kind: 'not-found';
      locale: UiLocale | null;
      invalidLocaleCode: string | null;
      invalidResource: InvalidResourceInfo | null;
    };

function resolveAppRoute(pathname: string): ResolvedRoute {
  if (pathname === '/' || pathname === '') {
    return { kind: 'root' };
  }
  const shortMatch = pathname.match(SHORT_INVITATION_PATH_RE);
  if (shortMatch) {
    return { kind: 'short-link', code: shortMatch[1].toLowerCase() };
  }

  const trimmedPath =
    pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (trimmedPath === AUTH_CALLBACK_PATH) {
    return { kind: 'auth-callback' };
  }
  if (trimmedPath === AUTH_RESET_PASSWORD_PATH) {
    return { kind: 'auth-reset-password' };
  }
  if (trimmedPath === '/auth/login') {
    return { kind: 'auth-redirect', page: 'login' };
  }
  if (trimmedPath === '/auth/signup') {
    return { kind: 'auth-redirect', page: 'signup' };
  }
  if (trimmedPath === '/auth/account') {
    return { kind: 'auth-redirect', page: 'account' };
  }

  const parsed = parseLocaleFromPathname(pathname);
  if (!parsed.locale) {
    return {
      kind: 'not-found',
      locale: null,
      invalidLocaleCode: parsed.rawFirstSegment,
      invalidResource: null,
    };
  }

  const { locale, restSegments } = parsed;
  if (restSegments.length === 0) {
    return { kind: 'catalog', locale };
  }
  if (restSegments.length === 1 && restSegments[0] === 'templates') {
    return { kind: 'catalog', locale };
  }
  if (restSegments.length === 2 && restSegments[0] === 'auth') {
    if (restSegments[1] === 'login') {
      return { kind: 'auth-login', locale };
    }
    if (restSegments[1] === 'signup') {
      return { kind: 'auth-signup', locale };
    }
    if (restSegments[1] === 'account') {
      return { kind: 'auth-account', locale };
    }
  }
  if (restSegments.length === 2 && restSegments[0] === 'category') {
    const category = getCategoryNameFromSlug(restSegments[1]);
    if (category) {
      return { kind: 'category', locale, category };
    }
    return {
      kind: 'not-found',
      locale,
      invalidLocaleCode: null,
      invalidResource: { kind: 'category', slug: restSegments[1] },
    };
  }
  if (
    restSegments.length === 2 &&
    (restSegments[0] === 'templates' || restSegments[0] === 'studio')
  ) {
    let decodedId = restSegments[1];
    try {
      decodedId = decodeURIComponent(restSegments[1]);
    } catch {
      return {
        kind: 'not-found',
        locale,
        invalidLocaleCode: null,
        invalidResource: { kind: 'template-generic' },
      };
    }
    if (VALID_TEMPLATE_ID_SET.has(decodedId)) {
      return restSegments[0] === 'studio'
        ? { kind: 'studio', locale, templateId: decodedId as TemplateId }
        : { kind: 'template-preview', locale, templateId: decodedId as TemplateId };
    }
    return {
      kind: 'not-found',
      locale,
      invalidLocaleCode: null,
      invalidResource: { kind: 'template', id: decodedId },
    };
  }

  return {
    kind: 'not-found',
    locale,
    invalidLocaleCode: null,
    invalidResource: null,
  };
}

function getRouteSyncKey(route: ResolvedRoute): string {
  switch (route.kind) {
    case 'catalog':
      return 'catalog';
    case 'category':
      return `category:${route.category}`;
    case 'studio':
      return `studio:${route.templateId}`;
    case 'template-preview':
      return `preview:${route.templateId}`;
    default:
      return `other:${route.kind}`;
  }
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { uiLocale } = useLocaleContext();
  const auth = useAuth();
  useI18nSync();
  const { t } = useTranslation('common');
  const { t: tCatalog } = useTranslation('catalog');
  const { t: tStudio } = useTranslation('studio');
  const { t: tAuth } = useTranslation('auth');

  const routeState = useMemo(
    () => resolveAppRoute(location.pathname),
    [location.pathname]
  );

  const routeSyncKey = useMemo(() => getRouteSyncKey(routeState), [routeState]);
  const lastSyncedKeyRef = useRef<string | null>(null);

  const initialRoute = routeState;

  const [sharedGuest, setSharedGuest] = useState<DecodedSharedInvitation | null>(() =>
    decodeInvitationFromUrl()
  );
  const [sharedLinkError, setSharedLinkError] = useState<SharedLinkLoadErrorCode | null>(() =>
    hasInlineSharePayloadInUrl() && !decodeInvitationFromUrl() ? 'invalid-data' : null
  );
  const [sharedLinkRetryNonce, setSharedLinkRetryNonce] = useState(0);
  const [loadingSharedLink, setLoadingSharedLink] = useState<boolean>(() =>
    Boolean(parseShortCodeFromUrl())
  );
  const [activeCategory, setActiveCategory] = useState<EventCategory>(() =>
    initialRoute.kind === 'category' ? initialRoute.category : 'Düğün'
  );
  const [activeTemplateId, setActiveTemplateId] = useState<TemplateId>(() => {
    if (initialRoute.kind === 'studio' || initialRoute.kind === 'template-preview') {
      return initialRoute.templateId;
    }
    if (initialRoute.kind === 'category') {
      const matching = TEMPLATES.find((t) => t.categories.includes(initialRoute.category));
      if (matching) return matching.id;
    }
    return 'bosphorus-cinema-wedding';
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<TemplateId | null>(loadSelectedTemplate);
  const [committedDraftIds, setCommittedDraftIds] = useState<Set<TemplateId>>(() => {
    const savedIds = loadCommittedTemplateIdsFromStorage();
    if (initialRoute.kind === 'studio' || initialRoute.kind === 'template-preview') {
      savedIds.add(initialRoute.templateId);
    }
    return savedIds;
  });
  const [drafts, setDrafts] = useState<Record<TemplateId, InvitationData>>(() =>
    loadDraftsFromStorage(undefined, uiLocale)
  );
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('mobile');
  const [transitionSpeed, setTransitionSpeed] = useState<TransitionSpeedId>('normal');
  const [sideChoice, setSideChoice] = useState<SplitSideChoice>(null);
  const [colorPulseKey, setColorPulseKey] = useState(0);
  const [playTrigger, setPlayTrigger] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [activeView, setActiveView] = useState<'catalog' | 'editor'>(() =>
    initialRoute.kind === 'studio' || initialRoute.kind === 'template-preview'
      ? 'editor'
      : 'catalog'
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAnimationPanelOpen, setIsAnimationPanelOpen] = useState(false);
  const [isFontPickerOpen, setIsFontPickerOpen] = useState(false);
  const [isStoryEditorOpen, setIsStoryEditorOpen] = useState(false);
  const [transitionReplayKey, setTransitionReplayKey] = useState(0);
  const [isFullScreenPreview, setIsFullScreenPreview] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [guestPreviewUrl, setGuestPreviewUrl] = useState<string | null>(null);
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
  const activeTemplateMeta = getLocalizedTemplateMeta(tCatalog, activeTemplate);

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
    saveCommittedDraftsToStorage(drafts, committedDraftIds);
  }, [drafts, committedDraftIds]);

  const ensureTemplateDraftCommitted = (id: TemplateId, localeForFreshDraft: UiLocale) => {
    if (committedDraftIds.has(id)) return;
    const tpl = TEMPLATES.find((item) => item.id === id);
    if (tpl) {
      setDrafts((prev) => ({
        ...prev,
        [id]: createFreshDraft(tpl, localeForFreshDraft),
      }));
    }
    setCommittedDraftIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  useEffect(() => {
    const shortCode = routeState.kind === 'short-link' ? routeState.code : null;
    if (!shortCode) {
      setLoadingSharedLink(false);
      if (!hasInlineSharePayloadInUrl()) {
        setSharedLinkError(null);
      }
      return;
    }
    let active = true;
    setLoadingSharedLink(true);
    setSharedLinkError(null);
    fetchSharedInvitationByCodeDetailed(shortCode)
      .then((result) => {
        if (!active) return;
        if (result.ok) {
          setSharedGuest(result.invitation);
          setSharedLinkError(null);
          setGuestPreviewUrl(window.location.href);
        } else {
          setSharedGuest(null);
          setSharedLinkError(result.error);
        }
      })
      .catch(() => {
        if (!active) return;
        setSharedGuest(null);
        setSharedLinkError('network-error');
      })
      .finally(() => {
        if (active) setLoadingSharedLink(false);
      });
    return () => {
      active = false;
    };
  }, [
    routeState.kind,
    routeState.kind === 'short-link' ? routeState.code : null,
    sharedLinkRetryNonce,
  ]);

  // Keep view state synchronized with URL without resetting drafts, audio, or animations on locale changes.
  useEffect(() => {
    if (lastSyncedKeyRef.current === routeSyncKey) {
      return;
    }
    const isInitialMount = lastSyncedKeyRef.current === null;
    lastSyncedKeyRef.current = routeSyncKey;

    if (routeState.kind === 'catalog') {
      setActiveView('catalog');
      setIsFullScreenPreview(false);
      return;
    }

    if (routeState.kind === 'category') {
      setActiveCategory(routeState.category);
      const matching = TEMPLATES.filter((t) => t.categories.includes(routeState.category));
      if (matching.length > 0 && !matching.some((t) => t.id === activeTemplateId)) {
        setActiveTemplateId(matching[0].id);
        setSideChoice(null);
        setPlayTrigger(0);
      }
      setActiveView('catalog');
      setIsFullScreenPreview(false);
      return;
    }

    if (routeState.kind === 'studio') {
      ensureTemplateDraftCommitted(routeState.templateId, routeState.locale);
      setActiveView('editor');
      setIsFullScreenPreview(false);
      if (activeTemplateId !== routeState.templateId) {
        setActiveTemplateId(routeState.templateId);
        setSideChoice(null);
        setPlayTrigger(0);
      }
      return;
    }

    if (routeState.kind === 'template-preview') {
      ensureTemplateDraftCommitted(routeState.templateId, routeState.locale);
      setActiveView('editor');
      if (activeTemplateId !== routeState.templateId) {
        setActiveTemplateId(routeState.templateId);
        setSideChoice(null);
      }
      setIsFullScreenPreview(true);
      if (!isInitialMount) {
        setPlayTrigger((k) => k + 1);
      } else {
        setPlayTrigger((k) => Math.max(1, k));
      }
    }
  }, [routeSyncKey, routeState, activeTemplateId]);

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
    showToast(t('toast.customAudioAdded', { name: record.name }));
  };

  const handleSetCustomAudioUrl = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!isValidCustomAudioUrl(trimmed)) {
      throw new CustomAudioError('invalidUrl');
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
    showToast(t('toast.customAudioUrlAdded'));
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
    showToast(t('toast.customAudioRemoved'));
  };

  const handleFieldChange = (patch: Partial<InvitationData>) => {
    if (patch.themeColor || patch.backgroundColor) {
      setColorPulseKey((k) => k + 1);
    }
    setCommittedDraftIds((prev) => {
      if (prev.has(activeTemplateId)) return prev;
      const next = new Set(prev);
      next.add(activeTemplateId);
      return next;
    });
    setDrafts((prev) => ({
      ...prev,
      [activeTemplateId]: applyDraftPatch(prev[activeTemplateId], patch),
    }));
  };

  const handleSelectCategory = (cat: EventCategory) => {
    navigate(buildCategoryPath(uiLocale, cat));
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
    void deleteCustomAudio(activeTemplateId);
    if (localAudioUrlRef.current) {
      URL.revokeObjectURL(localAudioUrlRef.current);
      localAudioUrlRef.current = null;
    }
    setLocalCustomAudio(null);
    melodyPlayer.setCustomAudio(null);
    setCommittedDraftIds((prev) => {
      if (prev.has(activeTemplateId)) return prev;
      const next = new Set(prev);
      next.add(activeTemplateId);
      return next;
    });
    setDrafts((prev) => ({
      ...prev,
      [activeTemplateId]: createFreshDraft(
        activeTemplate,
        resolveInvitationLocale(prev[activeTemplateId]?.invitationLocale)
      ),
    }));
    setSideChoice(null);
    setPlayTrigger(0);
  };

  const handleRefreshSampleContent = () => {
    setCommittedDraftIds((prev) => {
      if (prev.has(activeTemplateId)) return prev;
      const next = new Set(prev);
      next.add(activeTemplateId);
      return next;
    });
    setDrafts((prev) => {
      const current = prev[activeTemplateId];
      const targetLocale = resolveInvitationLocale(current.invitationLocale);
      return {
        ...prev,
        [activeTemplateId]: applyLocalizedSampleContent(current, activeTemplate, targetLocale),
      };
    });
    showToast(tStudio('form.sampleRefresh.toastSuccess'));
  };

  const handleTemplateSwitch = (id: TemplateId) => {
    ensureTemplateDraftCommitted(id, uiLocale);
    navigate(buildStudioPath(uiLocale, id));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToCatalog = useCallback(() => {
    navigate(buildLocalePath(uiLocale));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navigate, uiLocale]);

  const handleGoToLogin = useCallback(() => {
    navigate(buildAuthLoginPath(uiLocale));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navigate, uiLocale]);

  const handleGoToSignup = useCallback(() => {
    navigate(buildAuthSignupPath(uiLocale));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navigate, uiLocale]);

  const handleGoToAccount = useCallback(() => {
    navigate(buildAuthAccountPath(uiLocale));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navigate, uiLocale]);

  const handleAuthCallbackSuccess = useCallback(() => {
    navigate(buildAuthAccountPath(uiLocale), { replace: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navigate, uiLocale]);

  const handleHeaderSignOut = useCallback(() => {
    void auth.signOut();
  }, [auth]);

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
    showToast(
      t('toast.fullScreenOpened', {
        name: getLocalizedTemplateMeta(tCatalog, activeTemplate).name,
      })
    );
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
    setSharedLinkError(null);
    setGuestPreviewUrl(null);
    if (
      routeState.kind === 'short-link' ||
      routeState.kind === 'root' ||
      location.search.includes('davet=') ||
      location.hash.startsWith('#davet=')
    ) {
      navigate(buildLocalePath(uiLocale), { replace: true });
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
      <InvitationCanvasBoundary
        className="h-full w-full"
        invitationLocale={tplData.invitationLocale}
        fontFamily={tplData.fontFamily}
      >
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
      </InvitationCanvasBoundary>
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
        <p className="font-serif text-lg tracking-wide opacity-90">{t('status.openingInvitation')}</p>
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

  if (sharedLinkError) {
    return (
      <SharedLinkErrorView
        errorCode={sharedLinkError}
        canRetry={routeState.kind === 'short-link'}
        onRetry={
          routeState.kind === 'short-link'
            ? () => setSharedLinkRetryNonce((n) => n + 1)
            : undefined
        }
        onGoHome={() => {
          setSharedLinkError(null);
          setSharedGuest(null);
          setGuestPreviewUrl(null);
          navigate(buildLocalePath(DEFAULT_LOCALE), { replace: true });
        }}
      />
    );
  }

  if (routeState.kind === 'root') {
    return <Navigate to={buildLocalePath(DEFAULT_LOCALE)} replace />;
  }

  if (routeState.kind === 'auth-redirect') {
    const target =
      routeState.page === 'signup'
        ? buildAuthSignupPath(uiLocale)
        : routeState.page === 'account'
          ? buildAuthAccountPath(uiLocale)
          : buildAuthLoginPath(uiLocale);
    return <Navigate to={target} replace />;
  }

  if (routeState.kind === 'auth-callback') {
    return (
      <AuthCallbackPage
        onSuccessRedirect={handleAuthCallbackSuccess}
        onBackToLogin={handleGoToLogin}
        onBackToCatalog={handleBackToCatalog}
      />
    );
  }

  if (routeState.kind === 'auth-reset-password') {
    return (
      <AuthResetPasswordPlaceholderPage
        onBackToLogin={handleGoToLogin}
        onBackToCatalog={handleBackToCatalog}
      />
    );
  }

  if (routeState.kind === 'auth-login') {
    return (
      <AuthLoginPage
        onGoToSignup={handleGoToSignup}
        onGoToAccount={handleGoToAccount}
        onBackToCatalog={handleBackToCatalog}
      />
    );
  }

  if (routeState.kind === 'auth-signup') {
    return (
      <AuthSignupPage
        onGoToLogin={handleGoToLogin}
        onBackToCatalog={handleBackToCatalog}
      />
    );
  }

  if (routeState.kind === 'auth-account') {
    return (
      <AccountPage
        onGoToLogin={handleGoToLogin}
        onGoToSignup={handleGoToSignup}
        onBackToCatalog={handleBackToCatalog}
      />
    );
  }

  if (routeState.kind === 'not-found') {
    return (
      <NotFoundPage
        locale={routeState.locale}
        invalidLocaleCode={routeState.invalidLocaleCode}
        invalidResource={routeState.invalidResource}
      />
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
        <div className="mx-auto grid h-16 max-w-[1360px] grid-cols-[1fr_auto_1fr] items-center gap-1 px-1.5 min-[360px]:gap-2 min-[360px]:px-3 sm:px-6 lg:px-10">
          {/* Left Zone: 3-line category drawer button */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label={t('header.openCategories')}
              aria-expanded={isDrawerOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#171513] transition-colors hover:bg-[#EAE5DC] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171513] sm:h-11 sm:w-11"
            >
              <Menu className="h-[22px] w-[22px] stroke-[1.75]" />
            </button>
          </div>

          {/* Center Zone: Dead-center Aysiva.com wordmark */}
          <button
            type="button"
            onClick={handleBackToCatalog}
            className="justify-self-center font-serif text-[26px] font-medium leading-none tracking-[0.04em] text-[#171513] transition-opacity hover:opacity-75 whitespace-nowrap sm:text-[28px]"
          >
            <bdi dir="ltr">{t('brand')}</bdi>
          </button>

          {/* Right Zone: Contextual return action, account controls, and flag language switcher */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            {activeView === 'editor' && (
              <button
                type="button"
                onClick={handleBackToCatalog}
                aria-label={t('header.backToTemplates')}
                title={t('header.backToTemplates')}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#DDD7CD] bg-white text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] whitespace-nowrap sm:h-auto sm:w-auto sm:min-h-[38px] sm:px-3.5 sm:py-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" />
                <span className="hidden sm:inline">{t('header.backToTemplates')}</span>
              </button>
            )}
            {auth.status === 'authenticated' ? (
              <>
                <button
                  type="button"
                  onClick={handleGoToAccount}
                  aria-label={tAuth('nav.account')}
                  title={tAuth('nav.account')}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#DDD7CD] bg-white text-xs font-medium text-[#171513] transition-colors hover:border-[#8E7342] whitespace-nowrap sm:h-auto sm:w-auto sm:min-h-[38px] sm:px-3 sm:py-1.5"
                >
                  <User className="h-3.5 w-3.5 shrink-0 text-[#8E7342]" aria-hidden="true" />
                  <span className="hidden md:inline">{tAuth('nav.account')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleHeaderSignOut}
                  aria-label={tAuth('nav.signOut')}
                  title={tAuth('nav.signOut')}
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DDD7CD] bg-white text-[#6B665D] transition-colors hover:border-[#171513] hover:text-[#171513] sm:inline-flex sm:min-h-[38px] sm:w-[38px]"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoToLogin}
                  aria-label={tAuth('nav.login')}
                  title={tAuth('nav.login')}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#DDD7CD] bg-white text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] whitespace-nowrap sm:h-auto sm:w-auto sm:min-h-[38px] sm:px-3 sm:py-1.5"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">{tAuth('nav.login')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleGoToSignup}
                  className="hidden shrink-0 items-center justify-center rounded-full bg-[#171513] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#332E29] whitespace-nowrap lg:inline-flex lg:min-h-[38px]"
                >
                  {tAuth('nav.signup')}
                </button>
              </>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <CategoryDrawer
        open={isDrawerOpen}
        activeCategory={activeCategory}
        onClose={() => setIsDrawerOpen(false)}
        onSelectCategory={handleSelectCategory}
        onGoToLogin={handleGoToLogin}
        onGoToSignup={handleGoToSignup}
        onGoToAccount={handleGoToAccount}
        onSignOut={handleHeaderSignOut}
      />

      <main>
        {activeView === 'catalog' ? (
          <>
            <TemplateCatalogStrip
              activeCategory={activeCategory}
              activeTemplateId={activeTemplateId}
              selectedTemplateId={selectedTemplateId}
              drafts={drafts}
              uiLocale={uiLocale}
              committedDraftIds={committedDraftIds}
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
            aria-label={tStudio('editor.sectionAria')}
            className="mx-auto max-w-[1360px] px-4 pt-5 pb-10 sm:px-6 sm:pt-7 lg:px-10 animate-fade-in-soft"
          >
            {/* Quiet Editor Subheader */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#E7E2DA] pb-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[#8E7342]">
                  {getLocalizedCategoryLabel(tCatalog, activeCategory)}
                  <span className="mx-2 text-[#C9BFAF]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#7B7266]">{activeTemplateMeta.categoryLabel}</span>
                </p>
                <h1 className="mt-1 truncate font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[34px]">
                  {activeTemplateMeta.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsStoryEditorOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#CFC5B4] bg-[#FAF6EE] px-4 py-2 text-xs font-medium text-[#171513] shadow-xs transition-colors hover:border-[#8E7342] hover:bg-white whitespace-nowrap shrink-0"
                  title={tStudio('editor.storyEditTitle')}
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#8E7342]" />
                  <span>{tStudio('editor.storyEdit')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsFullScreenPreview(true);
                    setPlayTrigger((k) => k + 1);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#171513] px-4 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#332E29] whitespace-nowrap shrink-0"
                  title={tStudio('editor.fullScreenPreviewTitle')}
                >
                  <Maximize2 className="h-3.5 w-3.5 text-[#DFC48D]" />
                  <span>{tStudio('editor.fullScreenPreview')}</span>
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
                      aria-label={tStudio('editor.speedGroupAria')}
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
                          {getLocalizedSpeedLabel(tStudio, opt)}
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
                      <span>{tStudio('editor.animationButton')}</span>
                    </button>
                  </div>

                  {/* Telefon / Tablet / Web Switcher */}
                  <div
                    role="tablist"
                    aria-label={tStudio('editor.deviceTabsAria')}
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
                      <span>{t('devices.mobile')}</span>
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
                      <span>{t('devices.tablet')}</span>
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
                      <span>{t('devices.web')}</span>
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
                        {tStudio('editor.fullScreenOpenPlaceholder')}
                      </div>
                    ) : (
                      <>
                        {renderActiveTemplate(false)}
                        {activeData.showCountdown !== false && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-40 flex justify-center px-3">
                            <InvitationCanvasBoundary
                              className="inline-flex"
                              invitationLocale={activeData.invitationLocale}
                              fontFamily={activeData.fontFamily}
                            >
                              <CountdownTimer
                                date={activeData.date}
                                time={activeData.time}
                                invitationLocale={activeData.invitationLocale}
                                eventDateIso={activeData.eventDateIso}
                                eventTime24={activeData.eventTime24}
                                eventTimeZone={activeData.eventTimeZone}
                                draftSchemaVersion={activeData.draftSchemaVersion}
                                accentColor={activeData.themeColor}
                                isDark={
                                  activeTemplate.id === 'custom-cinema-shimmer' ||
                                  activeTemplate.id === 'villa-candlelight-wedding' ||
                                  activeTemplate.id === 'cinema-gala-birthday' ||
                                  activeTemplate.id === 'starry-lantern-wedding' ||
                                  isDarkColor(activeData.backgroundColor || '#FAF6EE')
                                }
                              />
                            </InvitationCanvasBoundary>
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
                            name:
                              activeData.customMusicName ||
                              tStudio('music.custom.defaultLinkName'),
                            detail: tStudio('music.custom.shareableLinkDetail'),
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
                  onResetDefaults={handleResetDefaults}
                  onRefreshSampleContent={handleRefreshSampleContent}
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
                {activeTemplateMeta.name}
              </span>
              <span className="truncate text-xs text-[#6E665B] tabular-nums">
                <bdi dir="auto">{formatCardSummary(activeData)}</bdi>
              </span>
            </div>

            <div className="flex w-full items-center justify-end gap-2.5 md:w-auto">
              <button
                type="button"
                onClick={handleOpenShare}
                className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#CFC7BA] bg-white px-4 py-2 text-xs font-medium text-[#171513] transition-colors hover:border-[#171513] sm:flex-none sm:px-5 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>{tStudio('editor.downloadShare')}</span>
              </button>

              <button
                type="button"
                onClick={handleChooseTemplate}
                className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#171513] px-5 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition-colors hover:bg-[#312C27] sm:flex-none sm:px-6 whitespace-nowrap"
              >
                {selectedTemplateId === activeTemplateId && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#DFC48D]" />
                )}
                <span>{tStudio('editor.chooseTemplate')}</span>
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
          aria-label={tStudio('editor.fullScreenDialogAria', { name: activeTemplateMeta.name })}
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
                <InvitationCanvasBoundary
                  className="inline-flex"
                  invitationLocale={activeData.invitationLocale}
                  fontFamily={activeData.fontFamily}
                >
                  <CountdownTimer
                    date={activeData.date}
                    time={activeData.time}
                    invitationLocale={activeData.invitationLocale}
                    eventDateIso={activeData.eventDateIso}
                    eventTime24={activeData.eventTime24}
                    eventTimeZone={activeData.eventTimeZone}
                    draftSchemaVersion={activeData.draftSchemaVersion}
                    accentColor={activeData.themeColor}
                    isDark={
                      activeTemplate.id === 'custom-cinema-shimmer' ||
                      activeTemplate.id === 'villa-candlelight-wedding' ||
                      activeTemplate.id === 'cinema-gala-birthday' ||
                      activeTemplate.id === 'starry-lantern-wedding' ||
                      isDarkColor(activeData.backgroundColor || '#FAF6EE')
                    }
                  />
                </InvitationCanvasBoundary>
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
                <span>{tStudio('editor.storyEdit')}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenShare}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-black/75 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{tStudio('editor.downloadShare')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullScreenPreview(false)}
                className="pointer-events-auto inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-[#1D1C1A]/85 px-5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-[#1D1C1A] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>{tStudio('editor.backToEditing')}</span>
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
                  name:
                    activeData.customMusicName ||
                    tStudio('music.custom.defaultLinkName'),
                  detail: tStudio('music.custom.shareableLinkDetail'),
                  active: activeData.useCustomMusic !== false,
                }
              : null
        }
        onClose={() => setIsStoryEditorOpen(false)}
        onChange={handleFieldChange}
        onSelectMusicTrack={handleSelectMusicTrack}
        onSelectCustomMusic={handleSelectCustomMusic}
        onUploadCustomAudio={handleUploadCustomAudio}
        onRemoveCustomAudio={handleRemoveCustomAudio}
        onToggleSound={handleToggleSound}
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
