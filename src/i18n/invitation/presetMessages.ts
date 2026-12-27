import { normalizeLocale } from '../../routing/locales';
import {
  DEFAULT_INVITATION_LOCALE,
  type InvitationEventTypeKey,
  type InvitationLocale,
} from './types';

export type PresetMessageTone = 'classic' | 'emotional' | 'warm';

export type InvitationSubtitleMode = PresetMessageTone | 'custom';

export const PRESET_MESSAGE_TONES: readonly PresetMessageTone[] = [
  'classic',
  'emotional',
  'warm',
];

export const PRESET_EVENT_TYPES: readonly InvitationEventTypeKey[] = [
  'Düğün',
  'Nikah',
  'Nişan',
  'Söz',
  'Kına',
  'Baby Shower',
  'Doğum Günü',
  'Özel Kutlama',
];

export interface InvitationPresetMessageOption {
  tone: PresetMessageTone;
  text: string;
}

type LocalePresetTriplet = Record<PresetMessageTone, string>;

/**
 * Complete, zero-API, type-safe preset invitation message library:
 * 8 canonical event types × 7 invitation locales × 3 tones = 168 messages.
 *
 * Every message is written directly in the target invitation language with
 * refined, natural, card-length phrasing suitable for all 23 templates.
 */
export const INVITATION_PRESET_MESSAGES: Record<
  InvitationEventTypeKey,
  Record<InvitationLocale, LocalePresetTriplet>
> = {
  Düğün: {
    tr: {
      classic:
        'Hayatımızın en anlamlı gününde mutluluğumuzu sizlerle paylaşmaktan onur duyarız.',
      emotional:
        'İki kalbin bir ömre söz verdiği bu özel akşamda yanımızda olmanız en güzel hediyemiz.',
      warm:
        'Aşkımızı, neşemizi ve bu unutulmaz geceyi sevdiklerimizle birlikte kutlamak için sabırsızlanıyoruz.',
    },
    en: {
      classic:
        'Together with our families, we warmly invite you to share in the joy of our wedding day.',
      emotional:
        'As two hearts promise a lifetime together, having you beside us will make the evening unforgettable.',
      warm:
        'Come celebrate our love, laughter, and the beginning of our forever on this special night.',
    },
    de: {
      classic:
        'Es ist uns eine große Freude, unseren Hochzeitstag gemeinsam mit Ihnen zu feiern.',
      emotional:
        'Wenn zwei Herzen ein Leben lang Ja zueinander sagen, macht Ihre Nähe diesen Abend vollkommen.',
      warm:
        'Wir freuen uns von Herzen darauf, unsere Liebe und diesen unvergesslichen Abend mit euch zu feiern.',
    },
    es: {
      classic:
        'Con inmensa alegría, los invitamos a compartir el día más especial de nuestras vidas.',
      emotional:
        'Cuando dos corazones se prometen un para siempre, su presencia convierte la noche en un recuerdo eterno.',
      warm:
        'Queremos celebrar nuestro amor, las risas y este nuevo comienzo rodeados de quienes más queremos.',
    },
    it: {
      classic:
        'Con grande gioia vi invitiamo a condividere con noi il giorno del nostro matrimonio.',
      emotional:
        'Nel momento in cui i nostri cuori si promettono una vita insieme, avervi accanto renderà tutto indimenticabile.',
      warm:
        'Non vediamo l’ora di festeggiare il nostro amore e questa serata speciale insieme alle persone che amiamo.',
    },
    ar: {
      classic:
        'يسعدنا ويشرفنا دعوتكم لمشاركتنا فرحة زفافنا في أجمل ليالي العمر.',
      emotional:
        'حين يلتقي قلبان على عهد العمر، يصبح حضوركم بجانبنا أجمل ما يضيء هذه الليلة.',
      warm:
        'بكل محبة وشوق، ننتظر لقاءكم لنحتفل معًا ببداية حكايتنا الجديدة في أمسية لا تُنسى.',
    },
    ru: {
      classic:
        'С большой радостью приглашаем вас разделить с нами торжественный день нашей свадьбы.',
      emotional:
        'В вечер, когда два сердца дают обещание на всю жизнь, ваше присутствие станет для нас главным подарком.',
      warm:
        'Будем счастливы отпраздновать нашу любовь, смех и начало новой главы в кругу самых близких.',
    },
  },

  Nikah: {
    tr: {
      classic:
        'Hayatlarımızı birleştireceğimiz nikah törenimizde sizleri aramızda görmekten mutluluk duyarız.',
      emotional:
        'Ömür boyu sürecek evetimize tanıklık etmeniz bu güzel günü kalbimizde daha da anlamlı kılacak.',
      warm:
        'Sade, zarif ve sevgi dolu nikah günümüzde mutluluğumuzu birlikte paylaşmaya davetlisiniz.',
    },
    en: {
      classic:
        'We would be honored by your presence as we exchange our vows at our marriage ceremony.',
      emotional:
        'Having you witness the moment we say yes to forever will mean the world to both of us.',
      warm:
        'Join us for an intimate, joyful ceremony as we make our promise official with the people we love.',
    },
    de: {
      classic:
        'Wir laden Sie herzlich ein, unsere standesamtliche Trauung gemeinsam mit uns zu erleben.',
      emotional:
        'Dass Sie Zeuge unseres Jaworts sind, macht diesen schlichten und kostbaren Moment noch schöner.',
      warm:
        'Feiert mit uns in herzlicher Runde den schönen Augenblick, in dem wir Ja zueinander sagen.',
    },
    es: {
      classic:
        'Nos honrará contar con su presencia en la ceremonia civil en la que uniremos nuestras vidas.',
      emotional:
        'Que sean testigos de nuestro sí para toda la vida hará que este día brille aún más en nuestro corazón.',
      warm:
        'Los esperamos para compartir una ceremonia íntima, sencilla y llena de cariño junto a los nuestros.',
    },
    it: {
      classic:
        'Saremo felici di avervi con noi alla cerimonia civile in cui uniremo le nostre vite.',
      emotional:
        'Avervi come testimoni del nostro sì renderà questo giorno ancora più prezioso nei nostri cuori.',
      warm:
        'Vi aspettiamo per una cerimonia intima e luminosa, da festeggiare con affetto insieme a voi.',
    },
    ar: {
      classic:
        'نتشرف بدعوتكم لحضور مراسم عقد قراننا ومشاركتنا فرحة هذا اليوم المبارك.',
      emotional:
        'أن تشهدوا لحظة ارتباطنا وبداية عمرنا معًا هو أجمل ما يكتمل به سرور قلوبنا.',
      warm:
        'يسعدنا لقاؤكم في حفل عقد قران هادئ يجمعنا بأحبتنا لنشارككم أجمل لحظات السعادة.',
    },
    ru: {
      classic:
        'Будем рады видеть вас на церемонии бракосочетания, где мы соединим наши судьбы.',
      emotional:
        'Ваше присутствие в миг, когда мы скажем друг другу «да», сделает этот день по-настоящему бесценным.',
      warm:
        'Приглашаем разделить с нами тёплую и душевную церемонию в кругу родных и близких друзей.',
    },
  },

  Nişan: {
    tr: {
      classic:
        'Evliliğe giden bu güzel yolculuğun ilk adımında nişan törenimize teşriflerinizden onur duyarız.',
      emotional:
        'Kalplerimizi birleştiren bu özel sözü, sevgisiyle bize güç veren sevdiklerimizle paylaşmak istiyoruz.',
      warm:
        'Yüzüklerimiz takılırken heyecanımıza ve mutluluğumuza ortak olmanız bizi çok sevindirecek.',
    },
    en: {
      classic:
        'We warmly invite you to join us as we celebrate our engagement and the journey ahead.',
      emotional:
        'Sharing this heartfelt milestone with the people who mean the most to us fills our hearts with gratitude.',
      warm:
        'Come raise a glass with us as we celebrate our engagement and the exciting chapter just beginning.',
    },
    de: {
      classic:
        'Wir laden Sie herzlich ein, unsere Verlobung und diesen besonderen Meilenstein mit uns zu feiern.',
      emotional:
        'Diesen ersten gemeinsamen Schritt mit unseren liebsten Menschen zu teilen, erfüllt uns mit tiefer Freude.',
      warm:
        'Stoßt mit uns auf unsere Verlobung und ein wunderschönes neues Kapitel an.',
    },
    es: {
      classic:
        'Con mucha ilusión los invitamos a celebrar nuestro compromiso y el inicio de esta nueva etapa.',
      emotional:
        'Compartir esta promesa tan especial con quienes siempre han estado a nuestro lado nos llena de emoción.',
      warm:
        'Vengan a brindar con nosotros por nuestro compromiso en una velada llena de alegría y cariño.',
    },
    it: {
      classic:
        'Con grande gioia vi invitiamo a festeggiare il nostro fidanzamento e il cammino che ci attende.',
      emotional:
        'Condividere questa promessa con le persone che portiamo nel cuore rende la serata davvero speciale.',
      warm:
        'Brindate con noi al nostro fidanzamento in una serata allegra, calda e piena di emozione.',
    },
    ar: {
      classic:
        'يسرّنا دعوتكم لمشاركتنا فرحة حفل خطوبتنا وبداية مشوارنا نحو المستقبل.',
      emotional:
        'تكتمل بهجة هذه الخطوة الجميلة بوجود من نحبهم حولنا يشاركوننا صادق الدعاء والفرح.',
      warm:
        'نتطلع بشوق للقائكم لنحتفل سويًا بفرحة الخطوبة في أمسية دافئة عامرة بالمحبة.',
    },
    ru: {
      classic:
        'С радостью приглашаем вас на вечер по случаю нашей помолвки и начала нового этапа жизни.',
      emotional:
        'Разделить это светлое обещание с теми, кто дорог нашему сердцу, — самое большое счастье для нас.',
      warm:
        'Приходите разделить с нами радость помолвки, тёплые тосты и предвкушение прекрасного будущего.',
    },
  },

  Söz: {
    tr: {
      classic:
        'Ailelerimizin bir araya geleceği bu anlamlı söz günümüzde sizleri aramızda görmekten mutluluk duyarız.',
      emotional:
        'İki ailenin gönülden birleştiği bu zarif akşamda yanımızda olmanız mutluluğumuza anlam katacak.',
      warm:
        'Kahvelerimizin köpüğü, yüzümüzün gülümsemesi sizinle daha güzel; söz günümüze bekliyoruz.',
    },
    en: {
      classic:
        'We warmly invite you to share in our promise ceremony as our families gather in celebration.',
      emotional:
        'Bringing our families together for this cherished promise means so much more with you by our side.',
      warm:
        'Join us for warm conversation, sweet traditions, and a joyful evening as we celebrate our promise.',
    },
    de: {
      classic:
        'Wir freuen uns sehr, Sie zu unserem feierlichen Versprechen im Kreise unserer Familien einzuladen.',
      emotional:
        'Wenn zwei Familien herzlich zusammenfinden, macht Ihre Anwesenheit diesen Abend besonders wertvoll.',
      warm:
        'Kommt zu einem liebevollen Abend voller schöner Traditionen, Gespräche und Vorfreude.',
    },
    es: {
      classic:
        'Los invitamos con cariño a nuestra ceremonia de pedida, donde nuestras familias se unirán para celebrar.',
      emotional:
        'Ver a nuestras familias reunidas en torno a esta promesa hace que cada instante sea inolvidable.',
      warm:
        'Acompáñennos en una velada íntima, llena de tradición, sonrisas y los mejores deseos.',
    },
    it: {
      classic:
        'Siamo lieti di invitarvi alla nostra cerimonia di promessa, momento speciale per le nostre famiglie.',
      emotional:
        'Riunire le nostre famiglie per questa promessa rende ogni sorriso ancora più emozionante.',
      warm:
        'Vi aspettiamo per una serata intima, fatta di tradizione, calore e tanta felicità condivisa.',
    },
    ar: {
      classic:
        'يسعدنا دعوتكم لحضور حفل طلب اليد واجتماع العائلتين في هذه المناسبة السعيدة.',
      emotional:
        'لقاء عائلتينا على المحبة والوعد الصادق يزداد جمالًا بحضوركم ومشاركتكم فرحتنا.',
      warm:
        'أهلاً بكم في أمسية عائلية دافئة تجمعنا على القهوة والابتسامة وأجمل التمنيات.',
    },
    ru: {
      classic:
        'Приглашаем вас разделить с нами тёплый семейный вечер помолвки и знакомства наших семей.',
      emotional:
        'Когда две семьи объединяются ради светлого обещания, ваше тепло делает этот вечер особенно дорогим.',
      warm:
        'Ждём вас на уютном вечере с добрыми традициями, искренними улыбками и радостным волнением.',
    },
  },

  Kına: {
    tr: {
      classic:
        'Geleneklerimizi zarafetle yaşatacağımız kına gecemizde sizleri aramızda görmekten mutluluk duyarız.',
      emotional:
        'Hem hüzünlü hem neşeli bu unutulmaz gecede el ele, gönül gönüle yanımızda olmanızı dileriz.',
      warm:
        'Müzik, dans ve kahkahalarla dolu rengârenk kına gecemizde birlikte eğlenmeye davetlisiniz.',
    },
    en: {
      classic:
        'We warmly invite you to join us for an elegant henna night celebrating cherished traditions.',
      emotional:
        'On this tender and joyful eve before the wedding, having you close makes every moment glow.',
      warm:
        'Get ready for music, dancing, and heartfelt laughter as we celebrate our unforgettable henna night.',
    },
    de: {
      classic:
        'Wir laden Sie herzlich zu unserem festlichen Henna-Abend voller schöner Traditionen ein.',
      emotional:
        'An diesem berührenden Abend voller Vorfreude und Nähe möchten wir Sie gerne an unserer Seite wissen.',
      warm:
        'Freut euch auf Musik, Tanz und fröhliche Stunden bei unserem farbenfrohen Henna-Abend.',
    },
    es: {
      classic:
        'Los invitamos con mucho cariño a nuestra elegante noche de henna, llena de tradición y encanto.',
      emotional:
        'En esta velada tan emotiva y especial antes de la boda, su compañía iluminará cada instante.',
      warm:
        'Prepárense para bailar, reír y disfrutar con nosotros de una noche de henna inolvidable.',
    },
    it: {
      classic:
        'Vi invitiamo con gioia alla nostra serata dell’henné, dedicata alle tradizioni più care.',
      emotional:
        'In questa vigilia piena di emozione e affetto, avervi vicini renderà ogni attimo indimenticabile.',
      warm:
        'Musica, danze e sorrisi ci aspettano per festeggiare insieme una splendida serata dell’henné.',
    },
    ar: {
      classic:
        'يسعدنا دعوتكم لحضور ليلة الحناء لنحتفي معًا بأجمل التقاليد الأصيلة والفرحة الدافئة.',
      emotional:
        'في هذه الليلة المليئة بالمشاعر الصادقة والبهجة، يطيب قلبنا بوجودكم قريبين منا.',
      warm:
        'ننتظركم في ليلة حناء عامرة بالأنغام والضحكات والذكريات الجميلة التي لا تُنسى.',
    },
    ru: {
      classic:
        'С теплом приглашаем вас на праздничный вечер хны, наполненный красивыми традициями и изяществом.',
      emotional:
        'В этот трепетный и светлый вечер накануне свадьбы нам особенно важно чувствовать ваше тепло рядом.',
      warm:
        'Ждём вас на ярком вечере хны с музыкой, танцами, улыбками и душевным праздником.',
    },
  },

  'Baby Shower': {
    tr: {
      classic:
        'Ailemize katılacak minik mucizemizin heyecanını sizlerle paylaşmaktan büyük mutluluk duyarız.',
      emotional:
        'Henüz kollarımıza almadan kalbimizi dolduran bebeğimizi sevgi ve güzel dileklerle karşılamaya davetlisiniz.',
      warm:
        'Tatlı sürprizler, kahkahalar ve bolca sevgiyle bebeğimize hoş geldin demeye hazır mısınız?',
    },
    en: {
      classic:
        'We joyfully invite you to celebrate the upcoming arrival of our precious little miracle.',
      emotional:
        'Before we even hold our little one, we would love to gather your warmth and blessings around them.',
      warm:
        'Come share sweet treats, happy giggles, and lots of love as we welcome baby on the way.',
    },
    de: {
      classic:
        'Wir laden Sie herzlich ein, die Vorfreude auf unser kleines Wunder gemeinsam mit uns zu feiern.',
      emotional:
        'Noch bevor wir unser Baby im Arm halten, möchten wir es mit Ihrer Liebe und guten Wünschen willkommen heißen.',
      warm:
        'Kommt vorbei für süße Überraschungen, herzliches Lachen und ganz viel Vorfreude auf unser Baby.',
    },
    es: {
      classic:
        'Con muchísima alegría los invitamos a celebrar la pronta llegada de nuestro pequeño milagro.',
      emotional:
        'Antes de tener a nuestro bebé en brazos, queremos rodearlo de todo el cariño y los buenos deseos de ustedes.',
      warm:
        'Vengan a compartir dulces momentos, risas y mucho amor mientras esperamos a nuestro bebé.',
    },
    it: {
      classic:
        'Con immensa gioia vi invitiamo a festeggiare l’imminente arrivo del nostro piccolo miracolo.',
      emotional:
        'Ancora prima di stringerlo tra le braccia, vogliamo avvolgere il nostro bebè con il vostro affetto.',
      warm:
        'Vi aspettiamo tra dolci sorprese, sorrisi e tanto amore per dare il benvenuto al piccolo in arrivo.',
    },
    ar: {
      classic:
        'يسعدنا دعوتكم لمشاركتنا بهجة انتظار مولودنا الصغير والاحتفاء بقدومه القريب.',
      emotional:
        'قبل أن نحمل صغيرنا بين أيدينا، نودّ أن نجمع حوله محبتكم وأجمل الدعوات الصادقة.',
      warm:
        'تعالوا نشارك الضحكات واللحظات اللطيفة ونستقبل معًا أجمل هدية صغيرة في حياتنا.',
    },
    ru: {
      classic:
        'С огромной радостью приглашаем вас разделить с нами светлое ожидание нашего малыша.',
      emotional:
        'Ещё до нашей первой встречи с крохой мы хотим окружить его вашей добротой, теплом и пожеланиями.',
      warm:
        'Приходите на уютный праздник со сладкими сюрпризами, улыбками и морем нежности в честь малыша.',
    },
  },

  'Doğum Günü': {
    tr: {
      classic:
        'Yeni yaşımın mutluluğunu siz değerli sevdiklerimle birlikte kutlamaktan büyük sevinç duyarım.',
      emotional:
        'Geride kalan güzel anılara teşekkür edip yeni yaşıma sizinle gülümseyerek başlamak istiyorum.',
      warm:
        'Pastamızı kesip müzik ve sohbet eşliğinde harika bir doğum günü akşamı geçirmeye bekliyoruz.',
    },
    en: {
      classic:
        'I would be delighted to celebrate another wonderful year together with you.',
      emotional:
        'Grateful for every cherished memory, I would love to welcome this new year surrounded by the people I adore.',
      warm:
        'Come for cake, music, and great company as we celebrate a joyful birthday evening together.',
    },
    de: {
      classic:
        'Ich freue mich sehr darauf, mein neues Lebensjahr gemeinsam mit Ihnen zu feiern.',
      emotional:
        'Dankbar für all die schönen Erinnerungen möchte ich dieses neue Jahr im Kreis meiner Liebsten beginnen.',
      warm:
        'Kommt vorbei zu Kuchen, Musik und bester Stimmung für einen unvergesslichen Geburtstagsabend.',
    },
    es: {
      classic:
        'Será una enorme alegría celebrar este nuevo año de vida junto a ustedes.',
      emotional:
        'Con el corazón agradecido por cada recuerdo vivido, quiero dar la bienvenida a este nuevo año a su lado.',
      warm:
        'Los espero para compartir pastel, música y risas en una celebración de cumpleaños inolvidable.',
    },
    it: {
      classic:
        'Sarà una gioia immensa festeggiare questo nuovo anno di vita insieme a voi.',
      emotional:
        'Grato per ogni bel ricordo, desidero accogliere questo nuovo capitolo circondato dal vostro affetto.',
      warm:
        'Vi aspetto tra torta, musica e tanti sorrisi per trascorrere insieme una splendida festa di compleanno.',
    },
    ar: {
      classic:
        'يسعدني كثيرًا دعوتكم لمشاركتي الاحتفال بعامي الجديد في أمسية جميلة.',
      emotional:
        'بقلب ممتن لكل الذكريات الحلوة، أتمنى أن أبدأ هذا العام الجديد وأنتم بجانبي.',
      warm:
        'أهلاً بكم لنتشارك الكعكة والموسيقى والضحكات في حفلة عيد ميلاد مليئة بالفرح.',
    },
    ru: {
      classic:
        'Буду искренне рад разделить с вами радость моего дня рождения в этот особенный вечер.',
      emotional:
        'С благодарностью за каждый светлый момент хочу встретить новый год жизни рядом с дорогими людьми.',
      warm:
        'Приходите на праздничный торт, музыку и душевную компанию — отметим этот день рождения ярко и весело.',
    },
  },

  'Özel Kutlama': {
    tr: {
      classic:
        'Bu anlamlı kutlamamızda sizleri aramızda görmekten büyük mutluluk ve onur duyarız.',
      emotional:
        'Hayatın en güzel anları paylaşıldıkça çoğalır; bu özel günü birlikte unutulmaz kılalım.',
      warm:
        'Güzel anılar biriktirmek ve bu keyifli günü neşeyle kutlamak için sizleri de bekliyoruz.',
    },
    en: {
      classic:
        'We would be truly honored to welcome you to this special celebration.',
      emotional:
        'Life’s finest moments shine brightest when shared—let us make this occasion unforgettable together.',
      warm:
        'Join us for good cheer, warm moments, and lasting memories as we celebrate this special day.',
    },
    de: {
      classic:
        'Es wäre uns eine besondere Freude, Sie zu diesem festlichen Anlass begrüßen zu dürfen.',
      emotional:
        'Die schönsten Augenblicke des Lebens werden noch strahlender, wenn wir sie gemeinsam teilen.',
      warm:
        'Feiert mit uns einen wunderbaren Tag voller guter Stimmung, Herzlichkeit und schöner Erinnerungen.',
    },
    es: {
      classic:
        'Será un verdadero honor contar con su presencia en esta celebración tan especial.',
      emotional:
        'Los mejores momentos de la vida brillan aún más cuando se comparten; hagamos este día inolvidable juntos.',
      warm:
        'Acompáñennos a celebrar con alegría, buena compañía y recuerdos que guardaremos para siempre.',
    },
    it: {
      classic:
        'Saremo davvero lieti e onorati di accogliervi a questa celebrazione speciale.',
      emotional:
        'I momenti più belli della vita risplendono quando sono condivisi: rendiamo indimenticabile questa giornata insieme.',
      warm:
        'Vi aspettiamo per festeggiare con entusiasmo, calore e tanti ricordi meravigliosi da creare insieme.',
    },
    ar: {
      classic:
        'يسرّنا ويشرفنا حضوركم لمشاركتنا هذه المناسبة الخاصة والاحتفاء بها معًا.',
      emotional:
        'أجمل لحظات الحياة تزداد إشراقًا حين نشاركها مع من نحب، فلنجعل هذا اليوم ذكرى لا تُنسى.',
      warm:
        'بانتظاركم لنقضي أوقاتًا سعيدة مليئة بالبهجة والذكريات الدافئة في هذا الاحتفال المميز.',
    },
    ru: {
      classic:
        'Будем искренне рады и польщены видеть вас на нашем особенном торжестве.',
      emotional:
        'Самые прекрасные мгновения жизни становятся ярче, когда их делишь с близкими — сделаем этот день незабываемым.',
      warm:
        'Приглашаем разделить с нами радость этого события, тёплое общение и самые добрые воспоминания.',
    },
  },
};

function resolveLocaleForPresets(locale?: unknown): InvitationLocale {
  if (typeof locale !== 'string') return DEFAULT_INVITATION_LOCALE;
  return normalizeLocale(locale.trim()) ?? DEFAULT_INVITATION_LOCALE;
}

/**
 * Resolves any invitation eventType string to one of the 8 canonical event keys
 * in the preset message library, safely falling back to `'Özel Kutlama'`.
 */
export function resolvePresetEventTypeKey(eventType?: string | null): InvitationEventTypeKey {
  if (typeof eventType === 'string') {
    const trimmed = eventType.trim();
    if (Object.prototype.hasOwnProperty.call(INVITATION_PRESET_MESSAGES, trimmed)) {
      return trimmed as InvitationEventTypeKey;
    }
  }
  return 'Özel Kutlama';
}

/**
 * Returns the 3 ordered preset invitation messages (`classic`, `emotional`, `warm`)
 * for the requested event type and independent invitation locale.
 */
export function getInvitationPresetMessages(
  eventType: string,
  locale?: unknown
): readonly InvitationPresetMessageOption[] {
  const key = resolvePresetEventTypeKey(eventType);
  const resolvedLocale = resolveLocaleForPresets(locale);
  const triplet = INVITATION_PRESET_MESSAGES[key][resolvedLocale];
  return PRESET_MESSAGE_TONES.map((tone) => ({
    tone,
    text: triplet[tone],
  }));
}

/**
 * Returns a single preset invitation message by event type, tone, and locale.
 */
export function getInvitationPresetMessage(
  eventType: string,
  tone: PresetMessageTone,
  locale?: unknown
): string {
  const key = resolvePresetEventTypeKey(eventType);
  const resolvedLocale = resolveLocaleForPresets(locale);
  return INVITATION_PRESET_MESSAGES[key][resolvedLocale][tone];
}
