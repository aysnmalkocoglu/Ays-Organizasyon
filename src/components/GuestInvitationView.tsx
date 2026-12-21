import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, ChevronDown, Download, ExternalLink, Share2 } from 'lucide-react';
import type { InvitationData, SplitSideChoice, TemplateDefinition } from '../types/invitation';
import { GuestViewProvider } from '../context/GuestViewContext';
import { renderInvitationPngBlob } from '../utils/exportImage';
import {
  buildCalendarIcs,
  buildShareTextWithUrl,
  createShortShareUrl,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState<string>(shareUrl || '');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${data.names} — ${data.eventType} | Davetname`;
    return () => {
      document.title = prevTitle;
    };
  }, [data.names, data.eventType]);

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
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const getEffectiveUrl = async (): Promise<string> => {
    if (resolvedUrl) return resolvedUrl;
    const created = await createShortShareUrl(template.id, data, sideChoice);
    setResolvedUrl(created);
    return created;
  };

  const handleDownload = async () => {
    setMenuOpen(false);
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

  const handleCalendar = async () => {
    setMenuOpen(false);
    const url = await getEffectiveUrl();
    const ics = buildCalendarIcs(template, data, url);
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
    setMenuOpen(false);
    const url = await getEffectiveUrl();
    const text = buildShareTextWithUrl(template, data, sideChoice, url);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${data.names} — ${data.eventType}`,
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
    onNotify('Kısa davetiye bağlantısı kopyalandı.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden"
      style={{ backgroundColor: data.backgroundColor || '#FAF6EE' }}
    >
      <div className="relative h-full w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <GuestViewProvider>{renderTemplate()}</GuestViewProvider>

        {/* Top-left Dropdown Menu (replaces stage label & bottom bar) */}
        <div
          ref={menuRef}
          className="fixed left-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-50"
        >
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 bg-black/45 px-3 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/65 whitespace-nowrap"
          >
            <span>Seçenekler</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Davetiye seçenekleri"
              className="mt-2 w-52 overflow-hidden rounded-xl border border-white/20 bg-[#1B1A18]/90 p-1.5 text-white shadow-2xl backdrop-blur-md animate-fade-in-soft"
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleShare}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors hover:bg-white/15"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>Paylaş</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleDownload}
                disabled={downloading}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors hover:bg-white/15 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>Görseli İndir (PNG)</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleCalendar}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors hover:bg-white/15"
              >
                <CalendarPlus className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span>Takvime Ekle (.ics)</span>
              </button>

              <div className="my-1 h-px bg-white/15" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExitToStudio();
                }}
                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[11px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>Davetname ile hazırla</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
