import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type TextDirection,
  type UiLocale,
} from '../../routing/locales';

export const INVITATION_LOCALES = SUPPORTED_LOCALES;

export type InvitationLocale = UiLocale;

export const DEFAULT_INVITATION_LOCALE: InvitationLocale = DEFAULT_LOCALE;

export type InvitationDirection = TextDirection;

export type InvitationEventTypeKey =
  | 'Düğün'
  | 'Nikah'
  | 'Nişan'
  | 'Söz'
  | 'Kına'
  | 'Baby Shower'
  | 'Doğum Günü'
  | 'Özel Kutlama';

/**
 * Type-safe CLDR plural forms matching Intl.PluralRules.prototype.select()
 * categories across all seven supported invitation locales (including Arabic's
 * 6-category system and Russian's one/few/many/other system).
 */
export type PluralCategory = Intl.LDMLPluralRule;

export interface PluralForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
}

export interface InvitationDictionary {
  eventTypes: Record<InvitationEventTypeKey, string>;
  headings: Record<InvitationEventTypeKey, string> & {
    default: string;
  };
  common: {
    guestFallbackName: string;
    monogramFallback: string;
    invitationTitleFallback: string;
    dateLabel: string;
    timeLabel: string;
    venueLabel: string;
    routeVenueLabel: string;
    rsvpNoteLabel: string;
    scrollDownHint: string;
    openDirectly: string;
    eventFallbackBadge: string;
    customMusicFallback: string;
  };
  topBar: {
    musicMute: string;
    musicUnmute: string;
    replay: string;
  };
  countdown: {
    statusToday: string;
    statusPast: string;
    unitShort: {
      days: string;
      hours: string;
      minutes: string;
      seconds: string;
    };
    unitsPlural: {
      days: PluralForms;
      hours: PluralForms;
      minutes: PluralForms;
      seconds: PluralForms;
    };
    ariaRemaining: string;
  };
  sideChoice: {
    stagePrompt: string;
    selectPromptSubtitle: string;
    wedding: {
      fallbackEyebrow: string;
      question: string;
      leftLabel: string;
      leftSubtitle: string;
      rightLabel: string;
      rightSubtitle: string;
      sharePrefix: string;
    };
    babyShower: {
      fallbackEyebrow: string;
      revealedEyebrow: string;
      question: string;
      leftLabel: string;
      leftTeam: string;
      leftStageBadge: string;
      leftShareValue: string;
      rightLabel: string;
      rightTeam: string;
      rightStageBadge: string;
      rightShareValue: string;
      sharePrefix: string;
    };
  };
  templates: {
    cinematicWedding: {
      bosphorusStageClosed: string;
      candlelightStageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      bosphorusPrologue: string;
      candlelightPrologue: string;
      openCta: string;
    };
    creamButterfly: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openPrompt: string;
      openAria: string;
    };
    waxLetterFold: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      openAria: string;
      illustrationAlt: string;
    };
    polaroidFrame: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      birthdayPhotoAlt: string;
      couplePhotoAlt: string;
    };
    starryLantern: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      openAria: string;
    };
    passportBoarding: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      coverTitle: string;
      openCta: string;
      openAria: string;
      boardingPassTitle: string;
      approvedStamp: string;
      illustrationAlt: string;
    };
    splitChoice: {
      babyIllustrationAlt: string;
      weddingIllustrationAlt: string;
    };
    eucalyptusEnvelope: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      illustrationAlt: string;
    };
    wroughtIronArch: {
      stageClosed: string;
      stageOpening: string;
      stageRevealedGarden: string;
      stageRevealedFloral: string;
      openCta: string;
      birthdayIllustrationAlt: string;
      coupleIllustrationAlt: string;
    };
    stageCurtain: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
    };
    frostedVeil: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      illustrationAlt: string;
    };
    cloudCradle: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      openAria: string;
      illustrationAlt: string;
    };
    giftBox: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      openCta: string;
      openAria: string;
      illustrationAlt: string;
    };
    petFriendsBirthday: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      introCopy: string;
      openCta: string;
      illustrationAlt: string;
    };
    cinemaGala: {
      stageClosed: string;
      stageCountdown: string;
      stageCurtain: string;
      stageRevealed: string;
      lobbyBadge: string;
      lobbyPrologue: string;
      openCta: string;
      curtainRevealText: string;
    };
    customCinemaShimmer: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      prologue: string;
      openCta: string;
    };
    customMonogramEnvelope: {
      stageClosed: string;
      stageOpening: string;
      stageRevealed: string;
      envelopeEyebrow: string;
      openCta: string;
      openAria: string;
      sealInitialsTitle: string;
    };
  };
  share: {
    dateLine: string;
    timeLine: string;
    venueLine: string;
    sideLine: string;
    whatsAppClosing: string;
    openAnimatedPrompt: string;
    webShareTitle: string;
    webShareText: string;
    documentTitle: string;
  };
  calendar: {
    summary: string;
    invitationLinkLine: string;
    downloadedToast: string;
    missingTimezoneWarning: string;
    invalidDateTimeWarning: string;
    dstWarning: string;
    failedWarning: string;
  };
  guest: {
    options: string;
    menuAria: string;
    directionsMenu: string;
    directionsDialogAria: string;
    directionsTitle: string;
    venueLabel: string;
    copyAddressInline: string;
    addressCopied: string;
    addressCopiedToast: string;
    calendar: string;
    downloadPng: string;
    pngDownloaded: string;
    pngDownloadFailed: string;
    share: string;
    shortLinkCopied: string;
    googleMapsDirections: string;
    appleMapsOpen: string;
    yandexMapsOpen: string;
    createWithBrand: string;
    closeAria: string;
  };
}
