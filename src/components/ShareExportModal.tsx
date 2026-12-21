import { useEffect, useMemo, useState } from 'react';
import {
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
import {
  type InvitationData,
  type SplitSideChoice,
  type TemplateDefinition,
} from '../types/invitation';
import { renderInvitationPngBlob } from '../utils/exportImage';
import {
  buildCalendarIcs,
  buildShareTextWithUrl,
  buildWhatsAppShareUrl,
  createShortShareUrl,
  encodeInvitationUrl,
  slugifyFilename,
  triggerFileDownload,
} from '../utils/share';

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
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [loadingShortUrl, setLoadingShortUrl] = useState(false);

  useEffect(() => {
    if (!open) {
      setShareUrl('');
      setLoadingShortUrl(false);
      return;
    }
    let cancelled = false;
    setLoadingShortUrl(true);
    const fallback = encodeInvitationUrl(template.id, data, sideChoice);
    createShortShareUrl(template.id, data, sideChoice)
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
  }, [open, template.id, data, sideChoice]);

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

  const hasCalendarData = useMemo(
    () => Boolean(buildCalendarIcs(template, data, shareUrl)),
    [template, data, shareUrl]
  );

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
        setRenderError('Görsel önizleme oluşturulamadı.');
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, template, data, baseFilename]);

  if (!open) return null;

  const handleDownloadPng = async () => {
    try {
      const blob = previewBlob ?? (await renderInvitationPngBlob(template, data));
      triggerFileDownload(blob, `${baseFilename}.png`);
      onNotify('Davetiye görseli (PNG) indirildi.');
    } catch {
      onNotify('Görsel indirilemedi. Lütfen tekrar deneyin.');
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
        onNotify('Görsel paylaşılamadı.');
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
    onNotify('Animasyonlu davetiye bağlantısı kopyalandı.');
    window.setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleNativeShareLink = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${data.names} — ${data.eventType}`,
          text: `${data.names} ${data.eventType} davetiyesi`,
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
    const ics = buildCalendarIcs(template, data, shareUrl);
    if (!ics) {
      onNotify('Tarih formatı okunamadı; lütfen gün, ay ve yıl girin.');
      return;
    }
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    triggerFileDownload(blob, `${baseFilename}.ics`);
    onNotify('Takvim dosyası (.ics) indirildi.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Davetiyeyi indir ve paylaş"
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#DFDDD6] bg-[#FAF9F6] text-[#1D1C1A] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E2DA] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-serif text-xl font-medium text-[#1D1C1A]">
              İndir ve Paylaş
            </h2>
            <p className="truncate text-xs text-[#6B665D]">
              {data.names} · {template.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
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
                  <span>Görsel hazırlanıyor</span>
                </div>
              )}
              {!rendering && renderError && (
                <div className="px-4 text-center text-xs text-[#7A3B46]">{renderError}</div>
              )}
              {!rendering && previewUrl && (
                <img
                  src={previewUrl}
                  alt={`${data.names} indirilebilir davetiye görseli`}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#6B665D] tabular-nums">
              1080 × 1920 PNG · Telefon ve hikâye uyumlu
            </p>
          </div>

          {/* Right: Share & Download Actions */}
          <div className="flex flex-col gap-2.5 sm:col-span-7">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={rendering}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D1C1A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#35332E] disabled:opacity-60"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Görsel Olarak İndir (PNG)</span>
            </button>

            {canShareFile && (
              <button
                type="button"
                onClick={handleSharePngFile}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-sm font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <ImageIcon className="h-4 w-4 shrink-0" />
                <span>Görseli Uygulamada Paylaş</span>
              </button>
            )}

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#2F7D4E]/35 bg-[#EEF7F1] px-4 py-2.5 text-sm font-medium text-[#215936] transition-colors hover:bg-[#E1F1E6]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp ile Gönder</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleNativeShareLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CFCBC1] bg-white px-3 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>Bağlantıyı Paylaş</span>
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#CFCBC1] bg-white px-3 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#3F6A4A]" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    <span>Linki Kopyala</span>
                  </>
                )}
              </button>
            </div>

            {hasCalendarData && (
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CFCBC1] bg-white px-4 py-2.5 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A]"
              >
                <CalendarPlus className="h-4 w-4 shrink-0" />
                <span>Takvime Ekle (.ics İndir)</span>
              </button>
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
              <span>Davetli Gözüyle Önizle</span>
            </button>

            <div className="mt-1 rounded-lg border border-[#E5E2DA] bg-white px-3 py-2.5">
              <p className="text-[10px] font-semibold tracking-wide text-[#6B665D] uppercase">
                Kısa Paylaşım Bağlantısı
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-[#1D1C1A]">
                {loadingShortUrl ? 'Kısa bağlantı hazırlanıyor...' : shareUrl}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#6B665D]">
                Bağlantıyı açan davetliler doğrudan tam ekran animasyonlu davetiyeyi görür; tüm seçenekler sol üstteki açılır menüde yer alır.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
