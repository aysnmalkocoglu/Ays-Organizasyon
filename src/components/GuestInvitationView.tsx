import { useEffect, useState } from 'react';
import { CalendarPlus, Download, Share2 } from 'lucide-react';
import type { InvitationData, SplitSideChoice, TemplateDefinition } from '../types/invitation';
import { renderInvitationPngBlob } from '../utils/exportImage';
import {
  buildCalendarIcs,
  buildShareTextWithUrl,
  encodeInvitationUrl,
  slugifyFilename,
  triggerFileDownload,
} from '../utils/share';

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
  const [downloading, setDownloading] = useState(false);

  const effectiveUrl =
    shareUrl || encodeInvitationUrl(template.id, data, sideChoice);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${data.names} — ${data.eventType} | Davetname`;
    return () => {
      document.title = prevTitle;
    };
  }, [data.names, data.eventType]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await renderInvitationPngBlob(template, data);
      triggerFileDownload(blob, `${slugifyFilename(data.names, data.eventType)}.png`);
      onNotify('Davetiye görseli indirildi.');
    } catch {
      onNotify('Görsel indirilemedi.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCalendar = () => {
    const ics = buildCalendarIcs(template, data, effectiveUrl);
    if (!ics) {
      onNotify('Takvim dosyası hazırlanamadı.');
      return;
    }
    triggerFileDownload(
      new Blob([ics], { type: 'text/calendar;charset=utf-8' }),
      `${slugifyFilename(data.names, data.eventType)}.ics`
    );
    onNotify('Takvim dosyası (.ics) indirildi.');
  };

  const handleShare = async () => {
    const text = buildShareTextWithUrl(template, data, sideChoice, effectiveUrl);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${data.names} — ${data.eventType}`,
          text,
          url: effectiveUrl,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(effectiveUrl);
    } catch {
      // Ignore clipboard failure
    }
    onNotify('Bağlantı kopyalandı.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden"
      style={{ backgroundColor: data.backgroundColor || '#FAF6EE' }}
    >
      <div className="relative h-full w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {renderTemplate()}

        {/* Subtle Guest Action Bar */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-1.5 px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 p-1 text-white shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={handleCalendar}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors hover:bg-white/15 whitespace-nowrap"
              title="Takvime ekle"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Takvim</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors hover:bg-white/15 disabled:opacity-60 whitespace-nowrap"
              title="PNG görsel indir"
            >
              <Download className="h-3.5 w-3.5" />
              <span>İndir</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors hover:bg-white/15 whitespace-nowrap"
              title="Davetiyeyi paylaş"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Paylaş</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onExitToStudio}
            className="pointer-events-auto text-[10px] font-medium tracking-wide text-white/80 drop-shadow-sm transition-colors hover:text-white"
          >
            Davetname ile hazırlandı
          </button>
        </div>
      </div>
    </div>
  );
}
