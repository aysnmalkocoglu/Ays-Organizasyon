import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Already running as an installed standalone mobile app
  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#CFCBC1] bg-white px-3.5 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A] hover:bg-[#FAF9F6] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Uygulamayı Yükle</span>
      </button>
    );
  }

  // iOS Safari guided installation sheet
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#CFCBC1] bg-white px-3.5 py-2 text-xs font-medium text-[#1D1C1A] transition-colors hover:border-[#1D1C1A] hover:bg-[#FAF9F6] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 backdrop-blur-xs sm:items-center"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-[#E3DFD6] bg-white p-6 shadow-2xl animate-fade-in-soft"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3
                  id="ios-install-title"
                  className="font-serif text-2xl font-medium text-[#1D1C1A]"
                >
                  iPhone / iPad’e Yükle
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="rounded-md p-1 text-[#6E695F] hover:bg-[#F4F3EF] hover:text-[#1D1C1A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#4F4B44]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                    1
                  </span>
                  <span>
                    Safari alt çubuğundaki{' '}
                    <span className="inline-flex items-center gap-1 font-medium text-[#1D1C1A]">
                      <Share className="inline h-3.5 w-3.5" /> Paylaş
                    </span>{' '}
                    simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                    2
                  </span>
                  <span>
                    Listeyi kaydırıp <strong className="text-[#1D1C1A]">Ana Ekrana Ekle</strong> seçeneğine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F4F3EF] text-xs font-semibold text-[#1D1C1A]">
                    3
                  </span>
                  <span>
                    Sağ üstten <strong className="text-[#1D1C1A]">Ekle</strong> diyerek uygulamayı başlatın.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[42px] rounded-md bg-[#1D1C1A] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#35332E]"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
