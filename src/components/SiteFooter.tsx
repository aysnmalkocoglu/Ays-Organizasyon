import { useEffect, useState } from 'react';
import {
  ChevronDown,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  X,
} from 'lucide-react';
import { EVENT_CATEGORIES, type EventCategory } from '../types/invitation';

type InfoModalId = 'about' | 'privacy' | 'kvkk' | 'terms';

interface SiteFooterProps {
  onSelectCategory: (cat: EventCategory) => void;
}

const PHONE_DISPLAY = '+90 541 283 18 74';
const PHONE_HREF = 'tel:+905412831874';
const WHATSAPP_URL =
  'https://wa.me/905412831874?text=' +
  encodeURIComponent('Merhaba Davetname, dijital davetiye hakkında bilgi almak istiyorum.');
const ADDRESS_DISPLAY = 'Edremit / Balıkesir';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Şablonunu Seç',
    description:
      'Düğün, nikah, baby shower, doğum günü veya kişiye özel fotoğraflı koleksiyonlardan tarzına en yakın tasarımı aç.',
  },
  {
    step: '02',
    title: 'Kendi Hikayene Uyarla',
    description:
      'İsimleri, tarih ve mekân bilgilerini, yazı tipini, renkleri, fon müziğini ve geçiş animasyonunu saniyeler içinde düzenle.',
  },
  {
    step: '03',
    title: 'Tek Linkle Paylaş',
    description:
      'Kısa bağlantı, WhatsApp, indirilebilir görsel (PNG) ve takvim dosyasıyla (.ics) davetlilerine zarif bir açılış deneyimi sun.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Davetiyeyi nasıl hazırlayıp paylaşabilirim?',
    a: 'Katalogdan beğendiğiniz şablonu seçip bilgilerinizi, müziğinizi ve geçiş animasyonunuzu düzenleyin. Ardından “İndir / Paylaş” menüsünden kısa bağlantı oluşturarak WhatsApp üzerinden tek dokunuşla gönderebilirsiniz.',
  },
  {
    q: 'Davetlilerin uygulama indirmesi gerekiyor mu?',
    a: 'Hayır. Paylaştığınız kısa bağlantı tüm telefon, tablet ve bilgisayarlarda doğrudan tarayıcı üzerinden uygulama gerektirmeden açılır.',
  },
  {
    q: 'Siteden doğrudan online satış veya ödeme yapılıyor mu?',
    a: 'Şu anda sitemiz üzerinden online satış ve ödeme alınmamaktadır. Tüm tasarımları özgürce inceleyebilir, kişiselleştirebilir ve özel tasarım talepleriniz için WhatsApp hattımızdan bize ulaşabilirsiniz.',
  },
  {
    q: 'Kişiye özel fotoğraf yükleyebilir miyim?',
    a: 'Evet. “Kişiye Özel” kategorisindeki şablonlarda kendi fotoğrafınızı yükleyebilirsiniz; fotoğrafınız açılış animasyonunun ardından son davetiye sayfasında yer alır.',
  },
  {
    q: 'Müzik, yazı tipi ve geçiş animasyonlarını değiştirebilir miyim?',
    a: 'Evet. Romantik ve eğlenceli fon müzikleri arasından seçim yapabilir, Türkçe karakter destekli 18 farklı yazı tipi ve Canva tarzı geçiş animasyonu paneliyle hız ve yoğunluğu kendiniz belirleyebilirsiniz.',
  },
  {
    q: 'Konum ve yol tarifi özelliği nasıl çalışır?',
    a: 'Paylaşılan davetiyede sol üstteki “Seçenekler” menüsünden davetliler tek dokunuşla adresi kopyalayabilir veya Google, Apple ve Yandex Haritalar üzerinden mekâna yol tarifi alabilir.',
  },
];

const INFO_CONTENT: Record<
  InfoModalId,
  { title: string; subtitle: string; paragraphs: string[] }
> = {
  about: {
    title: 'Hakkımızda',
    subtitle: 'Davetname · Edremit / Balıkesir',
    paragraphs: [
      'Davetname, en özel günleriniz için sinematik açılışlara, zarif tipografiye ve akıcı animasyonlara sahip dijital davetiyeler hazırlamanızı sağlayan modern bir tasarım platformudur.',
      'Düğün, nikah, baby shower, doğum günü ve kişiye özel fotoğraflı şablonlarımız; kâğıt israfı olmadan tüm cihazlarda zahmetsizce açılabilecek şekilde tasarlanır.',
      'Şu an platformumuz üzerinden online satış yapılmamaktadır. Tasarımlarımızla ilgili sorularınız ve özel talepleriniz için Edremit / Balıkesir merkezli ekibimize +90 541 283 18 74 numaralı telefon ve WhatsApp hattımızdan ulaşabilirsiniz.',
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    subtitle: 'Verileriniz ve güvenliğiniz hakkında',
    paragraphs: [
      'Davetname’de düzenlediğiniz taslak bilgiler öncelikle kendi tarayıcınızda saklanır; siz paylaşım bağlantısı oluşturmayı seçmediğiniz sürece dışarıya aktarılmaz.',
      'Kısa davetiye bağlantısı oluşturduğunuzda yalnızca davetiyenin misafirlerinize gösterilmesi için gerekli olan etkinlik bilgileri (isimler, tarih, saat, mekân, seçilen tema/müzik ve varsa kişiye özel fotoğraf) paylaşım kaydına eklenir.',
      'Online satış veya kredi kartı ödemesi alınmadığından sitemizde herhangi bir ödeme ya da kart bilgisi toplanmamaktadır. İletişim ve destek talepleriniz için +90 541 283 18 74 numaralı hattımızdan bize ulaşabilirsiniz.',
    ],
  },
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    subtitle: '6698 Sayılı Kişisel Verilerin Korunması Kanunu kapsamında',
    paragraphs: [
      'Veri Sorumlusu olarak Davetname (Edremit / Balıkesir), kullanıcı gizliliğine ve 6698 sayılı KVKK hükümlerine uygun hareket etmeyi esas alır.',
      'Paylaşım bağlantısı oluşturulurken girdiğiniz etkinlik bilgileri ve görseller yalnızca talep ettiğiniz dijital davetiye önizleme ve paylaşım hizmetinin sunulması amacıyla işlenir.',
      'KVKK kapsamındaki bilgi alma, düzeltme veya silme talepleriniz için +90 541 283 18 74 numaralı WhatsApp ve telefon hattımız üzerinden bizimle doğrudan iletişime geçebilirsiniz.',
    ],
  },
  terms: {
    title: 'Kullanım Koşulları',
    subtitle: 'Davetname kullanım esasları',
    paragraphs: [
      'Davetname üzerinde yer alan şablon tasarımları kişisel etkinliklerinizin dijital davetiyelerini hazırlamanız ve paylaşmanız için sunulmaktadır.',
      'Sitemiz üzerinden şu anda doğrudan online satış, abonelik veya ödeme işlemi gerçekleştirilmemektedir. Paylaştığınız davetiye içeriklerinde yer alan metin ve fotoğrafların kullanım hakkının tarafınıza ait olduğunu beyan etmiş sayılırsınız.',
      'Platformdaki tüm görsel ve yazılı tasarımların izinsiz ticari kopyalanması veya yeniden dağıtılması uygun değildir. Sorularınız için +90 541 283 18 74 üzerinden bize ulaşabilirsiniz.',
    ],
  },
};

export function SiteFooter({ onSelectCategory }: SiteFooterProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activeInfoModal, setActiveInfoModal] = useState<InfoModalId | null>(null);

  useEffect(() => {
    if (!activeInfoModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveInfoModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeInfoModal]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const modalData = activeInfoModal ? INFO_CONTENT[activeInfoModal] : null;

  return (
    <div className="mt-14 w-full sm:mt-20">
      {/* Section 1: Nasıl Çalışır? */}
      <section
        id="nasil-calisir"
        aria-labelledby="nasil-calisir-baslik"
        className="border-t border-[#E4DFD7] bg-[#FBF9F5]"
      >
        <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
              Nasıl Çalışır?
            </p>
            <h2
              id="nasil-calisir-baslik"
              className="mt-2 font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[38px]"
            >
              Üç zarif adımda davetiyeniz hazır
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-2xl border border-[#E6E0D6] bg-white p-6 shadow-[0_14px_34px_-28px_rgba(23,21,19,0.22)] transition-transform duration-300 hover:-translate-y-0.5"
              >
                <span className="font-serif text-3xl font-medium leading-none text-[#B4945B]">
                  {item.step}
                </span>
                <h3 className="mt-4 font-serif text-2xl font-medium text-[#171513]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#625A50] sm:text-[13px]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Sıkça Sorulan Sorular (SSS) */}
      <section
        id="sss"
        aria-labelledby="sss-baslik"
        className="border-t border-[#E4DFD7] bg-[#F5F1EB]"
      >
        <div className="mx-auto max-w-[920px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="text-center">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8E7342] uppercase">
              Merak Edilenler
            </p>
            <h2
              id="sss-baslik"
              className="mt-2 font-serif text-3xl font-medium leading-tight text-[#171513] sm:text-[38px]"
            >
              Sıkça Sorulan Sorular
            </h2>
          </div>

          <div className="mt-9 divide-y divide-[#E2DBD0] overflow-hidden rounded-2xl border border-[#E2DBD0] bg-white shadow-[0_14px_34px_-28px_rgba(23,21,19,0.18)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF8F4] sm:px-6"
                  >
                    <span className="text-[13.5px] font-medium text-[#171513] sm:text-sm">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#8E7342] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 text-xs leading-relaxed text-[#625A50] sm:px-6 sm:text-[13px] animate-fade-in-soft">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Main Dark-Luxury Editorial Footer */}
      <footer
        id="iletisim"
        className="border-t border-[#2E2821] bg-[#161310] pb-[env(safe-area-inset-bottom)] text-[#F4EEE4]"
      >
        <div className="mx-auto max-w-[1360px] px-5 pt-14 pb-10 sm:px-6 sm:pt-16 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <div className="inline-flex items-center gap-2">
                <span className="font-serif text-[32px] font-medium leading-none tracking-[0.04em] text-[#FFFBF4]">
                  Davetname
                </span>
              </div>
              <div className="mt-3 h-px w-12 bg-[#C5A56A]/80" />
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#CFC5B6] sm:text-[13px]">
                Düğün, nikah, baby shower, doğum günü ve kişiye özel kutlamalar için
                sinematik, zarif ve akıcı dijital davetiyeler.
              </p>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C5A56A]/60 bg-[#C5A56A]/14 px-5 py-2.5 text-xs font-medium text-[#F5DFB0] transition-colors hover:bg-[#C5A56A] hover:text-[#161310]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>WhatsApp&apos;tan Bize Ulaşın</span>
              </a>
            </div>

            {/* Categories Column */}
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#D7BA83] uppercase">
                Koleksiyonlar
              </h3>
              <ul className="mt-4 space-y-2.5">
                {EVENT_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Links & Legal Column (No e-commerce/sales contracts) */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#D7BA83] uppercase">
                Bilgi & Kurumsal
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('nasil-calisir')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    Nasıl Çalışır?
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('sss')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    Sıkça Sorulan Sorular
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('about')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    Hakkımızda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('kvkk')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    KVKK Aydınlatma Metni
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('privacy')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    Gizlilik Politikası
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('terms')}
                    className="text-xs text-[#D6CEC2] transition-colors hover:text-[#F5DFB0]"
                  >
                    Kullanım Koşulları
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact Column */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-semibold tracking-[0.16em] text-[#D7BA83] uppercase">
                İletişim
              </h3>
              <ul className="mt-4 space-y-3.5 text-xs text-[#D6CEC2]">
                <li>
                  <a
                    href={PHONE_HREF}
                    className="group flex items-start gap-2.5 transition-colors hover:text-[#F5DFB0]"
                  >
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A56A]" />
                    <span>
                      <span className="block font-medium text-[#FAF5EB] group-hover:text-[#F5DFB0] tabular-nums">
                        {PHONE_DISPLAY}
                      </span>
                      <span className="text-[11px] text-[#A89E8E]">Telefon & Destek</span>
                    </span>
                  </a>
                </li>

                <li>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-2.5 transition-colors hover:text-[#F5DFB0]"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A56A]" />
                    <span>
                      <span className="block font-medium text-[#FAF5EB] group-hover:text-[#F5DFB0] tabular-nums">
                        {PHONE_DISPLAY}
                      </span>
                      <span className="text-[11px] text-[#A89E8E]">WhatsApp Hattı</span>
                    </span>
                  </a>
                </li>

                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A56A]" />
                  <span>
                    <span className="block font-medium text-[#FAF5EB]">
                      {ADDRESS_DISPLAY}
                    </span>
                    <span className="text-[11px] text-[#A89E8E]">Türkiye</span>
                  </span>
                </li>
              </ul>

              <p className="mt-4 inline-flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-[11px] leading-relaxed text-[#C9C0B2]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D7BA83]" />
                <span>
                  Şu an siteden online satış yapılmamaktadır; bilgi ve özel tasarım talepleriniz için WhatsApp&apos;tan yazabilirsiniz.
                </span>
              </p>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[11px] text-[#A69C8D] sm:flex-row">
            <p>© {new Date().getFullYear()} Davetname · {ADDRESS_DISPLAY}. Tüm hakları saklıdır.</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setActiveInfoModal('about')}
                className="transition-colors hover:text-[#F5DFB0]"
              >
                Hakkımızda
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('kvkk')}
                className="transition-colors hover:text-[#F5DFB0]"
              >
                KVKK
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('privacy')}
                className="transition-colors hover:text-[#F5DFB0]"
              >
                Gizlilik
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoModal('terms')}
                className="transition-colors hover:text-[#F5DFB0]"
              >
                Koşullar
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Readable Info & Legal Sheet Modal */}
      {modalData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalData.title}
          className="fixed inset-0 z-[72] flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setActiveInfoModal(null)}
        >
          <div
            className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#E2DBD0] bg-[#FAF8F4] text-[#171513] shadow-2xl animate-fade-in-soft sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E7E1D7] px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-serif text-2xl font-medium leading-tight text-[#171513]">
                  {modalData.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#7D7466]">{modalData.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                aria-label="Kapat"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFD8CC] bg-white text-[#171513] transition-colors hover:bg-[#F2EDE5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="preview-scroll flex-1 space-y-3.5 overflow-y-auto px-5 py-5 text-[13px] leading-relaxed text-[#433D35] sm:px-6">
              {modalData.paragraphs.map((text, idx) => (
                <p key={idx}>{text}</p>
              ))}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E7E1D7] pt-4 text-xs text-[#6B6358]">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#171513] px-4 font-medium text-[#FAF7F2] transition-colors hover:bg-[#312C27]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#DFC48D]" />
                  <span>{PHONE_DISPLAY}</span>
                </a>
                <span className="inline-flex items-center gap-1 px-2 text-[#6B6358]">
                  <MapPin className="h-3.5 w-3.5 text-[#8E7342]" />
                  <span>{ADDRESS_DISPLAY}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
