import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { getLocalizedTemplateMeta } from '../i18n/catalogLabels';
import {
  formatInvitationMessage,
  getInvitationCopy,
  getLocalizedInvitationEventType,
  resolveInvitationLocale,
} from '../i18n/invitation';
import {
  type InvitationData,
  type SplitSideChoice,
  type TemplateDefinition,
} from '../types/invitation';
import { renderInvitationPngBlob } from '../utils/exportImage';
import {
  buildCalendarIcsResult,
  buildShareTextWithUrl,
  buildWhatsAppShareUrl,
  createShortShareUrl,
  encodeInvitationUrl,
  slugifyFilename,
  triggerFileDownload,
} from '../utils/share';
import { resolveShareOrigin } from '../utils/shareOrigin';
import { renderBidiText } from '../utils/bidi';

interface ShareExportModalProps {
  open: boolean;
  template: TemplateDefinition;
  data: InvitationData;
  sideChoice: SplitSideChoice;
  onClose: () => void;
  onOpenGuestPreview: (shareUrl: string) => void;
  onNotify: (msg: string) => void;
}

export function ShareExportModal({
  open,
  template,
  data,
  sideChoice,
  onClose,
  onOpenGuestPreview,
  onNotify,
}: ShareExportModalProps) {
  const { t } = useTranslation('share');
  const { t: tCommon } = useTranslation('common');
  const { t: tCatalog } = useTranslation('catalog');
  const { t: tErrors } = useTranslation('errors');
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [loadingShortUrl, setLoadingShortUrl] = useState(false);

  const originResolution = useMemo(() => (open ? resolveShareOrigin() : null), [open]);

  useEffect(() => {
    if (!open || !originResolution) {
      setShareUrl('');
      setLoadingShortUrl(false);
      return;
    }
    let cancelled = false;
    setLoadingShortUrl(true);
    const fallback = encodeInvitationUrl(
      template.id,
      data,
      sideChoice,
      originResolution.origin || undefined
    );
    createShortShareUrl(template.id, data, sideChoice, { originResolution })
      .then((shortUrl) => {
        if (!cancelled) setShareUrl(shortUrl || fallback);
      })
      .catch(() => {
        if (!cancelled) setShareUrl(fallback);
      })
      .finally(() => {
        if (!cancelled) setLoadingShortUrl(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, originResolution, template.id, data, sideChoice]);

  const shareText = useMemo(
    () => (shareUrl ? buildShareTextWithUrl(template, data, sideChoice, shareUrl) : ''),
    [template, data, sideChoice, shareUrl]
  );

  const whatsAppUrl = useMemo(
    () => (shareText ? buildWhatsAppShareUrl(shareText) : '#'),
    [shareText]
  );

  const baseFilename = useMemo(
    () => slugifyFilename(data.names, data.eventType),
    [data.names, data.eventType]
  );

  const calendarResult = useMemo(
    () => buildCalendarIcsResult(template, data, shareUrl),
    [template, data, shareUrl]
  );

  const calendarErrorKey = useMemo(() => {
    if (calendarResult.status === 'ready') return null;
    if (
      calendarResult.reason === 'missing-timezone' ||
      calendarResult.reason === 'invalid-timezone'
    ) {
      return 'share.calendarMissingTimezone';
    }
    if (
      calendarResult.reason === 'dst-non-existent' ||
      calendarResult.reason === 'dst-ambiguous'
    ) {
      return 'share.calendarDstError';
    }
    return 'share.calendarInvalidDate';
  }, [calendarResult]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setPreviewBlob(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setRenderError(null);
      setCopiedLink(false);
      return;
    }

    let cancelled = false;
    setRendering(true);
    setRenderError(null);

    renderInvitationPngBlob(template, data)
      .then((blob) => {
        if (cancelled) return;
        setPreviewBlob(blob);
        const url = URL.createObjectURL(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });

        try {
          const testFile = new File([blob], `${baseFilename}.png`, { type: 'image/png' });
          setCanShareFile(
            typeof navigator !== 'undefined' &&
              typeof navigator.canShare === 'function' &&
              navigator.canShare({ files: [testFile] })
          );
        } catch {
          setCanShareFile(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRenderError('previewFailed');
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, template, data, baseFilename]);

  if (!open) return null;

  const localizedTemplateName = getLocalizedTemplateMeta(tCatalog, template).name;

  const handleDownloadPng = async () => {
    try {
      const blob = previewBlob ?? (await renderInvitationPngBlob(template, data));
      triggerFileDownload(blob, `${baseFilename}.png`);
      onNotify(t('modal.pngDownloaded'));
    } catch {
      onNotify(tErrors('export.downloadFailed'));
    }
  };

  const handleSharePngFile = async () => {
    try {
      const blob = previewBlob ?? (await renderInvitationPngBlob(template, data));
      const file = new File([blob], `${baseFilename}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: data.names || template.name,
          text: shareText,
          files: [file],
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        onNotify(tErrors('export.shareFailed'));
      }
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  };

  const handleCopyShareLink = async () => {
    await copyText(shareUrl);
    setCopiedLink(true);
    onNotify(t('modal.animatedLinkCopied'));
    window.setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleNativeShareLink = async () => {
    const invLocale = resolveInvitationLocale(data.invitationLocale);
    const invCopy = getInvitationCopy(invLocale);
    const localizedEventType = getLocalizedInvitationEventType(data.eventType, invLocale);
    const displayNames = data.names.trim() || invCopy.common.invitationTitleFallback;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: formatInvitationMessage(invCopy.share.webShareTitle, {
            names: displayNames,
            eventType: localizedEventType,
          }),
          text: formatInvitationMessage(invCopy.share.webShareText, {
            names: displayNames,
            eventType: localizedEventType,
          }),
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    await handleCopyShareLink();
  };

  const handleDownloadIcs = () => {
    const result = buildCalendarIcsResult(template, data, shareUrl);
    if (result.status !== 'ready') {
      const errorKey =
        result.reason === 'missing-timezone' || result.reason === 'invalid-timezone'
          ? 'share.calendarMissingTimezone'
          : result.reason === 'dst-non-existent' || result.reason === 'dst-ambiguous'
            ? 'share.calendarDstError'
            : 'share.calendarInvalidDate';
      onNotify(tErrors(errorKey));
      return;
    }
    const blob = new Blob([result.ics], { type: 'text/calendar;charset=utf-8' });
    triggerFileDownload(blob, `${baseFilename}.ics`);
    onNotify(t('modal.calendarDownloaded'));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('modal.dialogAria')}
      className="fixed inset-0 z-[68] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#DFDDD6] bg-[#FAF9F6] text-[#1D1C1A] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E5E2DA] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-serif text-xl font-medium text-[#1D1C1A]">
              {t('modal.heading')}
            </h2>
            <p className="truncate text-xs text-[#6B665D]">
              <bdi dir="auto">{data.names}</bdi> · {localizedTemplateName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tCommon('actions.close')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DFDDD6] bg-white text-[#1D1C1A] transition-colors hover:bg-[#F2F1EC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="preview-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-12">
          {/* Left: Generated 9:16 PNG Preview */}
          <div className="flex flex-col items-center justify-center sm:col-span-5">
            <div className="relative flex aspect-[9/16] w-full max-w-[210px] items-center justify-center overflow-hidden rounded-xl border border-[#DFDDD6] bg-[#E8E6E0] shadow-md">
              {rendering && (
                <div className="flex flex-col items-center gap-2 text-xs text-[#5A564E]">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{t('modal.rendering')}</span>
                </div>
              )}
              {!rendering && renderError && (
                <div className="px-4 text-center text-xs text-[#7A3B46]">
                  {tErrors(`export.${renderError}`)}
                </div>
              )}
              {!rendering && previewUrl && (
                <img
                  src={previewUrl}
                  alt={t('modal.previewAlt', { names: data.names })}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#6B665D] tabular-nums">
              {renderBidiText(t('modal.specNote'))}
            </p>
          </div>

          {/* Share & Download Actions */}
          <div className="flex flex-col gap-2.5 sm:col-span-7">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={rendering}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D1C1A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#35332E] disabled:opacity-60"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{renderBidiText(t('modal.downloadPng'))}</span>
            </button>

            {canShareFile && (
              <button
                type="button"
                onClick={handleSharePngFile}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-sm font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <ImageIcon className="h-4 w-4 shrink-0" />
                <span>{t('modal.sharePngFile')}</span>
              </button>
            )}

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#2F7D4E]/35 bg-[#EEF7F1] px-4 py-2.5 text-sm font-medium text-[#215936] transition-colors hover:bg-[#E1F1E6]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>{t('modal.sendWhatsApp')}</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleNativeShareLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CFCBC1] bg-white px-3 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>{t('modal.shareLink')}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CFCBC1] bg-white px-3 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#3F6A4A]" />
                    <span>{t('modal.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('modal.copyLinkShort')}</span>
                  </>
                )}
              </button>
            </div>

            {calendarResult.status === 'ready' ? (
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <CalendarPlus className="h-4 w-4 shrink-0" />
                <span>{renderBidiText(t('modal.downloadCalendarDetailed'))}</span>
              </button>
            ) : (
              calendarErrorKey && (
                <div
                  role="status"
                  className="rounded-lg border border-[#D8B98A]/60 bg-[#FDF7EC] px-3 py-2 text-[11px] leading-relaxed text-[#6E4F1D]"
                >
                  {tErrors(calendarErrorKey)}
                </div>
              )
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGuestPreview(shareUrl);
              }}
              className="mt-1 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#5A564E] transition-colors hover:bg-[#EFECE4] hover:text-[#1D1C1A]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>{t('modal.openGuestPreviewDetailed')}</span>
            </button>

            {originResolution?.isExternalSharingRestricted && (
              <div
                role="alert"
                className="mt-1 flex items-start gap-2.5 rounded-lg border border-[#D8B98A]/80 bg-[#FDF7EC] px-3 py-2.5 text-[#6E4F1D]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E24]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold leading-snug">
                    {t('modal.previewOriginWarningTitle')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed">
                    {t('modal.previewOriginWarningBody')}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-1 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2.5">
              <p className="text-[10px] font-semibold tracking-wide text-[#6B665D] uppercase">
                {t('modal.shortLinkHeading')}
              </p>
              <p
                dir={loadingShortUrl ? undefined : 'ltr'}
                className="mt-1 truncate font-mono text-[11px] text-[#1D1C1A]"
              >
                {loadingShortUrl ? t('modal.shortLinkLoading') : shareUrl}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#6B665D]">
                {originResolution?.isCrossOriginPublicUrl
                  ? t('modal.crossOriginLongLinkNote')
                  : t('modal.shortLinkNote')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
