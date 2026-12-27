import { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  Navigation,
  Share2,
  X,
} from 'lucide-react';
import {
  formatInvitationMessage,
  getInvitationCopy,
  getInvitationDir,
  getLocalizedInvitationEventType,
  resolveInvitationBaseFonts,
  resolveInvitationLocale,
} from '../i18n/invitation';
import { isDarkColor, type InvitationData, type SplitSideChoice, type TemplateDefinition } from '../types/invitation';
import { GuestViewProvider } from '../context/GuestViewContext';
import { CountdownTimer } from './CountdownTimer';
import { InvitationCanvasBoundary } from './InvitationCanvasBoundary';
import { renderInvitationPngBlob } from '../utils/exportImage';
import {
  buildCalendarIcsResult,
  buildShareTextWithUrl,
  createShortShareUrl,
  getCalendarWarningMessage,
  slugifyFilename,
  triggerFileDownload,
} from '../utils/share';
import { renderBidiText } from '../utils/bidi';

interface GuestInvitationViewProps {
  template: TemplateDefinition;
  data: InvitationData;
  sideChoice: SplitSideChoice;
  shareUrl?: string;
  renderTemplate: () => React.ReactNode;
  onExitToStudio: () => void;
  onNotify: (msg: string) => void;
}

export function GuestInvitationView({
  template,
  data,
  sideChoice,
  shareUrl,
  renderTemplate,
  onExitToStudio,
  onNotify,
}: GuestInvitationViewProps) {
  const invitationLocale = resolveInvitationLocale(data.invitationLocale);
  const invitationDir = getInvitationDir(invitationLocale);
  const isInvitationRtl = invitationDir === 'rtl';
  const copy = getInvitationCopy(invitationLocale);
  const localizedEventType = getLocalizedInvitationEventType(data.eventType, invitationLocale);
  const guestFonts = resolveInvitationBaseFonts({
    locale: invitationLocale,
    text: `${copy.guest.directionsTitle} ${data.venue}`,
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState<string>(shareUrl || '');
  const menuRef = useRef<HTMLDivElement | null>(null);

  const venue = data.venue.trim();
  const encodedVenue = encodeURIComponent(venue);
  const googleMapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedVenue}`;
  const appleMapsDirUrl = `https://maps.apple.com/?daddr=${encodedVenue}`;
  const yandexMapsUrl = `https://yandex.com.tr/harita/?text=${encodedVenue}`;

  useEffect(() => {
    const prevTitle = document.title;
    const formattedTitle = formatInvitationMessage(copy.share.documentTitle, {
      names: data.names.trim() || copy.common.invitationTitleFallback,
      eventType: localizedEventType,
    });
    document.title = `${formattedTitle} | Aysiva.com`;

    const themeBg =
      template.id === 'custom-cinema-shimmer'
        ? '#0E0C0A'
        : template.id === 'bosphorus-cinema-wedding'
          ? '#EDE4D3'
          : data.backgroundColor || '#FAF6EE';

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const prevThemeColor = themeMeta?.getAttribute('content') ?? null;
    if (themeMeta) {
      themeMeta.setAttribute('content', themeBg);
    }

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevStyles = {
      htmlOverflow: htmlEl.style.overflow,
      htmlOverscroll: htmlEl.style.overscrollBehavior,
      htmlHeight: htmlEl.style.height,
      htmlBg: htmlEl.style.backgroundColor,
      bodyOverflow: bodyEl.style.overflow,
      bodyOverscroll: bodyEl.style.overscrollBehavior,
      bodyPosition: bodyEl.style.position,
      bodyInset: bodyEl.style.inset,
      bodyWidth: bodyEl.style.width,
      bodyHeight: bodyEl.style.height,
      bodyBg: bodyEl.style.backgroundColor,
    };

    htmlEl.style.overflow = 'hidden';
    htmlEl.style.overscrollBehavior = 'none';
    htmlEl.style.height = '100%';
    htmlEl.style.backgroundColor = themeBg;

    bodyEl.style.overflow = 'hidden';
    bodyEl.style.overscrollBehavior = 'none';
    bodyEl.style.position = 'fixed';
    bodyEl.style.inset = '0';
    bodyEl.style.width = '100%';
    bodyEl.style.height = '100%';
    bodyEl.style.backgroundColor = themeBg;

    return () => {
      document.title = prevTitle;
      if (themeMeta && prevThemeColor !== null) {
        themeMeta.setAttribute('content', prevThemeColor);
      }
      htmlEl.style.overflow = prevStyles.htmlOverflow;
      htmlEl.style.overscrollBehavior = prevStyles.htmlOverscroll;
      htmlEl.style.height = prevStyles.htmlHeight;
      htmlEl.style.backgroundColor = prevStyles.htmlBg;

      bodyEl.style.overflow = prevStyles.bodyOverflow;
      bodyEl.style.overscrollBehavior = prevStyles.bodyOverscroll;
      bodyEl.style.position = prevStyles.bodyPosition;
      bodyEl.style.inset = prevStyles.bodyInset;
      bodyEl.style.width = prevStyles.bodyWidth;
      bodyEl.style.height = prevStyles.bodyHeight;
      bodyEl.style.backgroundColor = prevStyles.bodyBg;
    };
  }, [
    data.names,
    data.backgroundColor,
    template.id,
    copy.share.documentTitle,
    copy.common.invitationTitleFallback,
    localizedEventType,
  ]);

  useEffect(() => {
    if (shareUrl) {
      setResolvedUrl(shareUrl);
      return;
    }
    if (/^\/d\/[a-z0-9]{6,10}\/?$/i.test(window.location.pathname)) {
      setResolvedUrl(window.location.href);
      return;
    }
    let active = true;
    createShortShareUrl(template.id, data, sideChoice).then((url) => {
      if (active) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [shareUrl, template.id, data, sideChoice]);

  useEffect(() => {
    if (!menuOpen && !directionsOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (directionsOpen) setDirectionsOpen(false);
        else setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen, directionsOpen]);

  const getEffectiveUrl = async (): Promise<string> => {
    if (resolvedUrl) return resolvedUrl;
    const created = await createShortShareUrl(template.id, data, sideChoice);
    setResolvedUrl(created);
    return created;
  };

  const handleCopyAddress = async () => {
    if (!venue) return;
    try {
      await navigator.clipboard.writeText(venue);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = venue;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedAddress(true);
    onNotify(copy.guest.addressCopiedToast);
    window.setTimeout(() => setCopiedAddress(false), 2400);
  };

  const handleDownload = async () => {
    setMenuOpen(false);
    setDownloading(true);
    try {
      const blob = await renderInvitationPngBlob(template, data);
      triggerFileDownload(blob, `${slugifyFilename(data.names, data.eventType)}.png`);
      onNotify(copy.guest.pngDownloaded);
    } catch {
      onNotify(copy.guest.pngDownloadFailed);
    } finally {
      setDownloading(false);
    }
  };

  const handleCalendar = async () => {
    setMenuOpen(false);
    const url = await getEffectiveUrl();
    const icsResult = buildCalendarIcsResult(template, data, url);
    if (icsResult.status !== 'ready') {
      onNotify(getCalendarWarningMessage(icsResult.reason, invitationLocale));
      return;
    }
    triggerFileDownload(
      new Blob([icsResult.ics], { type: 'text/calendar;charset=utf-8' }),
      `${slugifyFilename(data.names, data.eventType)}.ics`
    );
    onNotify(copy.calendar.downloadedToast);
  };

  const handleShare = async () => {
    setMenuOpen(false);
    const url = await getEffectiveUrl();
    const text = buildShareTextWithUrl(template, data, sideChoice, url);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: formatInvitationMessage(copy.share.webShareTitle, {
            names: data.names.trim() || copy.common.invitationTitleFallback,
            eventType: localizedEventType,
          }),
          text,
          url,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard failure
    }
    onNotify(copy.guest.shortLinkCopied);
  };

  const viewBg =
    template.id === 'custom-cinema-shimmer'
      ? '#0E0C0A'
      : template.id === 'bosphorus-cinema-wedding'
        ? '#EDE4D3'
        : data.backgroundColor || '#FAF6EE';

  return (
    <div
      lang={invitationLocale}
      data-invitation-locale={invitationLocale}
      data-invitation-dir={invitationDir}
      className="fixed inset-0 z-50 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden overscroll-none"
      style={{ backgroundColor: viewBg }}
    >
      <div className="relative h-full w-full overflow-hidden">
        <GuestViewProvider>{renderTemplate()}</GuestViewProvider>

        {/* Live Countdown Pill */}
        {data.showCountdown !== false && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3">
            <InvitationCanvasBoundary
              className="inline-flex"
              invitationLocale={data.invitationLocale}
              fontFamily={data.fontFamily}
            >
              <CountdownTimer
                date={data.date}
                time={data.time}
                invitationLocale={data.invitationLocale}
                eventDateIso={data.eventDateIso}
                eventTime24={data.eventTime24}
                eventTimeZone={data.eventTimeZone}
                draftSchemaVersion={data.draftSchemaVersion}
                accentColor={data.themeColor}
                isDark={
                  template.id === 'custom-cinema-shimmer' ||
                  template.id === 'villa-candlelight-wedding' ||
                  template.id === 'cinema-gala-birthday' ||
                  template.id === 'starry-lantern-wedding' ||
                  isDarkColor(viewBg)
                }
              />
            </InvitationCanvasBoundary>
          </div>
        )}

        {/* Top-left Dropdown Menu — intentionally anchored at physical left-3 to stay opposite TemplateTopBar's LTR top-right sound/replay controls */}
        <div
          ref={menuRef}
          className="fixed left-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-50"
          style={{ fontFamily: guestFonts.sans }}
        >
          <button
            type="button"
            dir={invitationDir}
            lang={invitationLocale}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 bg-black/45 px-3 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/65 whitespace-nowrap"
          >
            <span>{copy.guest.options}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              dir={invitationDir}
              lang={invitationLocale}
              aria-label={copy.guest.menuAria}
              className="absolute left-0 top-full mt-2 w-56 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-white/20 bg-[#1B1A18]/92 p-1.5 text-white shadow-2xl backdrop-blur-md animate-fade-in-soft"
            >
              {venue && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setDirectionsOpen(true);
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/15"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 opacity-85" />
                  <span>{copy.guest.directionsMenu}</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={handleCalendar}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/15"
              >
                <CalendarPlus className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>{renderBidiText(copy.guest.calendar)}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleDownload}
                disabled={downloading}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/15 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>{renderBidiText(copy.guest.downloadPng)}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleShare}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-white/15"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>{copy.guest.share}</span>
              </button>

              <div className="my-1 h-px bg-white/15" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExitToStudio();
                }}
                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-start text-[11px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>{renderBidiText(copy.guest.createWithBrand)}</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean Directions Sheet (no API key required) */}
        {directionsOpen && venue && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.guest.directionsDialogAria}
            dir={invitationDir}
            lang={invitationLocale}
            style={{ fontFamily: guestFonts.sans }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
            onClick={() => setDirectionsOpen(false)}
          >
            <div
              className="w-full max-w-sm overflow-hidden rounded-t-2xl border border-[#DFDDD6] bg-[#FAF9F6] text-[#1D1C1A] shadow-2xl animate-fade-in-soft sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#E5E2DA] px-5 py-4">
                <div className="flex min-w-0 items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#7A3B46]" />
                  <h2
                    className="truncate text-lg font-medium text-[#1D1C1A]"
                    style={{ fontFamily: guestFonts.serif }}
                  >
                    {copy.guest.directionsTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectionsOpen(false)}
                  aria-label={copy.guest.closeAria}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFDDD6] bg-white text-[#1D1C1A] transition-colors hover:bg-[#F2F1EC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5">
                <div className="rounded-xl border border-[#E5E2DA] bg-white px-4 py-3.5">
                  <p
                    className={`text-[10px] font-semibold text-[#6B665D] ${
                      isInvitationRtl ? '' : 'tracking-wide uppercase'
                    }`}
                  >
                    {copy.guest.venueLabel}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed font-medium text-[#1D1C1A]">
                    <bdi dir="auto">{venue}</bdi>
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#5A564E] transition-colors hover:text-[#1D1C1A]"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#3F6A4A]" />
                        <span>{copy.guest.addressCopied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copy.guest.copyAddressInline}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3.5 flex flex-col gap-2">
                  <a
                    href={googleMapsDirUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D1C1A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#35332E]"
                  >
                    <Navigation className="h-4 w-4 shrink-0" />
                    <span>{renderBidiText(copy.guest.googleMapsDirections)}</span>
                  </a>

                  <a
                    href={appleMapsDirUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-sm font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span>{renderBidiText(copy.guest.appleMapsOpen)}</span>
                  </a>

                  <a
                    href={yandexMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-sm font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" />
                    <span>{renderBidiText(copy.guest.yandexMapsOpen)}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
