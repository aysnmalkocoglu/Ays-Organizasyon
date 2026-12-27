import {
  TEMPLATES,
  type InvitationData,
  type TemplateDefinition,
  type TemplateId,
} from '../../types/invitation';
import { parseIsoDate, parseIsoTime24 } from './dateParser';
import {
  formatClockTime,
  formatDayNumber,
  formatFullDate,
  formatMonthYear,
  formatWeekday,
} from './formatters';
import { resolveInvitationLocale } from './index';
import type { InvitationLocale } from './types';

export interface TemplateSampleSchedule {
  /** Canonical Gregorian ISO date shared across all 7 languages for this template. */
  eventDateIso: string;
  /** Canonical 24-hour clock time shared across all 7 languages for this template. */
  eventTime24: string;
}

export interface LocalizedSampleCopy {
  names: string;
  subtitle: string;
  venue: string;
}

export interface TemplateSampleContent extends LocalizedSampleCopy {
  date: string;
  time: string;
  /** Canonical Gregorian date corresponding to `date` (kept as metadata for validation/testing). */
  canonicalDateIso: string;
  /** Canonical 24-hour clock time corresponding to `time`. */
  canonicalTime24: string;
  locale: InvitationLocale;
}

type NonTurkishLocale = Exclude<InvitationLocale, 'tr'>;

/**
 * Canonical Gregorian date/time schedule for each of the 23 templates.
 * Matches the original Turkish template defaults exactly so every language
 * represents the same calendar instant without shifting days or hours.
 */
export const TEMPLATE_SAMPLE_SCHEDULES: Record<TemplateId, TemplateSampleSchedule> = {
  'bosphorus-cinema-wedding': { eventDateIso: '2027-06-19', eventTime24: '19:30' },
  'villa-candlelight-wedding': { eventDateIso: '2027-09-04', eventTime24: '20:00' },
  'cream-butterfly': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'silk-ribbon-letter': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'polaroid-wedding': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'starry-lantern-wedding': { eventDateIso: '2027-06-12', eventTime24: '20:30' },
  'destination-passport': { eventDateIso: '2027-06-12', eventTime24: '18:30' },
  'side-choice-wedding': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'eucalyptus-envelope': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'wrought-iron-arch': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'stage-curtain': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'frosted-veil': { eventDateIso: '2027-06-12', eventTime24: '19:00' },
  'nikah-eucalyptus': { eventDateIso: '2027-05-18', eventTime24: '15:30' },
  'nikah-seal': { eventDateIso: '2027-07-25', eventTime24: '16:00' },
  'baby-shower': { eventDateIso: '2027-02-20', eventTime24: '14:00' },
  'cloud-baby-shower': { eventDateIso: '2027-02-20', eventTime24: '14:00' },
  'gift-box-baby': { eventDateIso: '2027-02-20', eventTime24: '14:00' },
  'birthday-garden': { eventDateIso: '2027-08-14', eventTime24: '16:00' },
  'polaroid-birthday': { eventDateIso: '2027-08-14', eventTime24: '19:30' },
  'puppy-chick-birthday': { eventDateIso: '2027-08-14', eventTime24: '15:00' },
  'cinema-gala-birthday': { eventDateIso: '2027-10-22', eventTime24: '20:30' },
  'custom-cinema-shimmer': { eventDateIso: '2027-06-19', eventTime24: '20:00' },
  'custom-monogram-envelope': { eventDateIso: '2027-09-12', eventTime24: '19:30' },
};

/**
 * Type-safe sample texts for all 23 templates across the six non-Turkish locales.
 * Turkish ('tr') always returns the untouched original `template.defaults` verbatim.
 */
const LOCALIZED_SAMPLE_COPY: Record<
  NonTurkishLocale,
  Record<TemplateId, LocalizedSampleCopy>
> = {
  en: {
    'bosphorus-cinema-wedding': {
      names: 'Emily & James',
      subtitle: 'Join us as the golden sunset glows over the Bosphorus on this unforgettable evening.',
      venue: 'Ortaköy Waterfront Terrace - Istanbul',
    },
    'villa-candlelight-wedding': {
      names: 'Claire & Oliver',
      subtitle: 'Beneath hundreds of glowing candles and timeless music, we invite you to share our special night.',
      venue: 'Belvedere Stone Courtyard - Bath',
    },
    'cream-butterfly': {
      names: 'Emily & James',
      subtitle: 'We would love to share the happiest day of our lives with the people we cherish most.',
      venue: 'Kew Conservatory Gardens - London',
    },
    'silk-ribbon-letter': {
      names: 'Emily & James',
      subtitle: 'It would bring us great joy to celebrate the beginning of our forever around the same table.',
      venue: 'Syon Manor Orangery - London',
    },
    'polaroid-wedding': {
      names: 'Emily & James',
      subtitle: 'We cannot wait to add our favorite chapter yet to the memories we have collected together.',
      venue: 'Richmond Terrace Garden - London',
    },
    'starry-lantern-wedding': {
      names: 'Emily & James',
      subtitle: 'Beneath a canopy of stars and warm lanterns, you are warmly invited to our magical evening.',
      venue: 'Thames Pavilion Lawn - Henley',
    },
    'destination-passport': {
      names: 'Emily & James',
      subtitle: 'As we set off on a new journey together, having you at our very first stop means the world to us.',
      venue: 'Olive Grove Estate - Cotswolds',
    },
    'side-choice-wedding': {
      names: 'Emily & James',
      subtitle: 'Choose your side and celebrate this joyful day right beside us.',
      venue: 'Pembroke Garden Pavilion - London',
    },
    'eucalyptus-envelope': {
      names: 'Emily & James',
      subtitle: 'We would be honored to have you by our side as we take our first step into a new life together.',
      venue: 'Chelsea Botanical Hall - London',
    },
    'wrought-iron-arch': {
      names: 'Emily & James',
      subtitle: 'It would mean so much to celebrate the most wonderful day of our lives with you.',
      venue: 'Rosewood Manor Gardens - Surrey',
    },
    'stage-curtain': {
      names: 'Emily & James',
      subtitle: 'Let us celebrate this extraordinary evening together surrounded by warm lights and music.',
      venue: 'Savoy Garden Salon - London',
    },
    'frosted-veil': {
      names: 'Emily & James',
      subtitle: 'We would be delighted to have you with us as we say “I do” to our shared future.',
      venue: 'Old Marylebone Town Hall - London',
    },
    'nikah-eucalyptus': {
      names: 'Hannah & Daniel',
      subtitle: 'We warmly invite you to witness our vows as we say “I do” and begin our life together.',
      venue: 'Kensington Registry Hall - London',
    },
    'nikah-seal': {
      names: 'Sophie & Liam',
      subtitle: 'We would love to share our joy with you on the day we sign our marriage vows.',
      venue: 'Greenwich Pavilion House - London',
    },
    'baby-shower': {
      names: 'Chloe & Noah',
      subtitle: 'The stork is bringing sweet news to our door! Join us as we celebrate our little arrival.',
      venue: 'Notting Hill Garden Café - London',
    },
    'cloud-baby-shower': {
      names: 'Chloe & Noah',
      subtitle: 'Let us gather beneath soft clouds and stars to welcome our tiny miracle.',
      venue: 'Hampstead Tea Conservatory - London',
    },
    'gift-box-baby': {
      names: 'Chloe & Noah',
      subtitle: 'Our ribboned gift box is opening for a sweet afternoon filled with joyful surprises.',
      venue: 'Primrose Hill Garden Lounge - London',
    },
    'birthday-garden': {
      names: 'Lily · Turning 1',
      subtitle: 'We are celebrating our very first birthday with a cheerful garden gathering. Come join the fun!',
      venue: 'Hyde Park Meadow Café - London',
    },
    'polaroid-birthday': {
      names: 'Maya · Turning 25',
      subtitle: 'Music, fairy lights, and plenty of laughter — let us celebrate my new chapter together.',
      venue: 'Shoreditch Rooftop Garden - London',
    },
    'puppy-chick-birthday': {
      names: 'Milo · Turning 3',
      subtitle: 'Balloons, birthday cake, and our adorable little animal friends are ready for a day full of giggles.',
      venue: 'Wimbledon Garden House - London',
    },
    'cinema-gala-birthday': {
      names: 'Ethan · Turning 30',
      subtitle: 'The spotlights are on — your seat is reserved for this special milestone gala evening.',
      venue: 'Soho Terrace Ballroom - London',
    },
    'custom-cinema-shimmer': {
      names: 'Emily & James',
      subtitle: 'We hope you will join us on this shimmering evening as we celebrate our most treasured memories.',
      venue: 'Bosphorus Terrace Lounge - Istanbul',
    },
    'custom-monogram-envelope': {
      names: 'Claire & Oliver',
      subtitle: 'Open this keepsake envelope prepared just for you and share in our happiness.',
      venue: 'Heritage Manor Gardens - Oxford',
    },
  },
  de: {
    'bosphorus-cinema-wedding': {
      names: 'Anna & Lukas',
      subtitle: 'Wir laden euch herzlich ein, diesen unvergesslichen Abend bei goldenem Sonnenuntergang am Bosporus mit uns zu feiern.',
      venue: 'Bosporus-Terrasse Ortaköy - Istanbul',
    },
    'villa-candlelight-wedding': {
      names: 'Clara & Jonas',
      subtitle: 'Im warmen Schein hunderter Kerzen und festlicher Musik möchten wir diese besondere Nacht mit euch teilen.',
      venue: 'Historischer Steinhof - Heidelberg',
    },
    'cream-butterfly': {
      names: 'Anna & Lukas',
      subtitle: 'Wir möchten den schönsten Tag unseres Lebens mit unseren liebsten Menschen teilen.',
      venue: 'Orangerie im Schlosspark - München',
    },
    'silk-ribbon-letter': {
      names: 'Anna & Lukas',
      subtitle: 'Es wäre uns eine große Freude, unseren schönsten Neubeginn gemeinsam mit euch an einer Tafel zu feiern.',
      venue: 'Gutshof am See - Starnberg',
    },
    'polaroid-wedding': {
      names: 'Anna & Lukas',
      subtitle: 'Wir freuen uns darauf, unseren gemeinsamen Erinnerungen den allerschönsten Tag hinzuzufügen.',
      venue: 'Elbterrasse Blankenese - Hamburg',
    },
    'starry-lantern-wedding': {
      names: 'Anna & Lukas',
      subtitle: 'Unter dem Sternenhimmel und warmen Laternen laden wir euch herzlich zu diesem magischen Abend ein.',
      venue: 'Seepavillon am Wannsee - Berlin',
    },
    'destination-passport': {
      names: 'Anna & Lukas',
      subtitle: 'Auf dem Weg in unser gemeinsames Abenteuer bedeutet es uns alles, euch an unserer ersten Station dabei zu haben.',
      venue: 'Weingut Olivenhain - Freiburg',
    },
    'side-choice-wedding': {
      names: 'Anna & Lukas',
      subtitle: 'Wählt eure Seite und feiert diesen glücklichen Tag gemeinsam mit uns.',
      venue: 'Palaisgarten Pavillon - München',
    },
    'eucalyptus-envelope': {
      names: 'Anna & Lukas',
      subtitle: 'Wir wünschen uns von Herzen, dass ihr bei unserem ersten Schritt ins gemeinsame Leben an unserer Seite seid.',
      venue: 'Botanischer Gartensaal - Köln',
    },
    'wrought-iron-arch': {
      names: 'Anna & Lukas',
      subtitle: 'Es macht uns überglücklich, euch am schönsten Tag unseres Lebens in unserer Mitte zu begrüßen.',
      venue: 'Schlossgarten Villa Flora - Wien',
    },
    'stage-curtain': {
      names: 'Anna & Lukas',
      subtitle: 'Lasst uns diesen festlichen Abend im Glanz der Lichter und Musik gemeinsam feiern.',
      venue: 'Kaisersaal Gartenterrasse - Dresden',
    },
    'frosted-veil': {
      names: 'Anna & Lukas',
      subtitle: 'Wir würden uns sehr freuen, wenn ihr dabei seid, wenn wir einander unser Ja-Wort geben.',
      venue: 'Standesamt Charlottenburg - Berlin',
    },
    'nikah-eucalyptus': {
      names: 'Marie & Felix',
      subtitle: 'Begleitet uns an dem Tag, an dem wir einander feierlich das Ja-Wort geben.',
      venue: 'Altes Rathaus Trausaal - München',
    },
    'nikah-seal': {
      names: 'Laura & Leon',
      subtitle: 'Wir möchten die Freude über diesen bedeutungsvollen Moment von Herzen mit euch teilen.',
      venue: 'Parkvilla am Ufer - Zürich',
    },
    'baby-shower': {
      names: 'Sophie & Paul',
      subtitle: 'Der Storch bringt wundervolle Neuigkeiten! Lasst uns gemeinsam die Vorfreude auf unser kleines Wunder feiern.',
      venue: 'Gartencafé Schwabing - München',
    },
    'cloud-baby-shower': {
      names: 'Sophie & Paul',
      subtitle: 'Lasst uns unter sanften Wolken und Sternen zusammenkommen, um unser kleines Wunder willkommen zu heißen.',
      venue: 'Wintergarten Café - Hamburg',
    },
    'gift-box-baby': {
      names: 'Sophie & Paul',
      subtitle: 'Unsere Geschenkbox öffnet sich für einen liebevollen Nachmittag voller süßer Überraschungen.',
      venue: 'Blumencafé Mitte - Berlin',
    },
    'birthday-garden': {
      names: 'Mia · Wird 1',
      subtitle: 'Wir feiern das allererste Lebensjahr mit einem fröhlichen Gartenfest und freuen uns auf euch.',
      venue: 'Parkcafé im Rosengarten - München',
    },
    'polaroid-birthday': {
      names: 'Lena · Wird 25',
      subtitle: 'Musik, Lichterketten und jede Menge Lachen – lasst uns mein neues Lebensjahr gemeinsam feiern.',
      venue: 'Dachterrasse am Fluss - Frankfurt',
    },
    'puppy-chick-birthday': {
      names: 'Emil · Wird 3',
      subtitle: 'Luftballons, Torte und unsere niedlichen Tierfreunde warten auf einen Tag voller Kinderlachen.',
      venue: 'Gartenhaus am See - Potsdam',
    },
    'cinema-gala-birthday': {
      names: 'Julian · Wird 30',
      subtitle: 'Scheinwerfer an – euer Platz für diese festliche Geburtstagsgala ist bereits reserviert.',
      venue: 'Terrassensalon Kurfürstendamm - Berlin',
    },
    'custom-cinema-shimmer': {
      names: 'Anna & Lukas',
      subtitle: 'Wir hoffen, dass ihr diesen glanzvollen Abend voller schönster Erinnerungen mit uns teilt.',
      venue: 'Panoramaterrasse am Wasser - Zürich',
    },
    'custom-monogram-envelope': {
      names: 'Clara & Jonas',
      subtitle: 'Öffnet diesen persönlich vorbereiteten Umschlag und teilt unser großes Glück mit uns.',
      venue: 'Historischer Villengarten - Salzburg',
    },
  },
  es: {
    'bosphorus-cinema-wedding': {
      names: 'Sofía & Mateo',
      subtitle: 'Os esperamos en esta velada inolvidable mientras el atardecer brilla sobre las aguas del Bósforo.',
      venue: 'Terraza Ortaköy del Bósforo - Estambul',
    },
    'villa-candlelight-wedding': {
      names: 'Lucía & Daniel',
      subtitle: 'Bajo la magia de cientos de velas y música en directo, queremos compartir con vosotros esta noche única.',
      venue: 'Patio Histórico de Piedra - Sevilla',
    },
    'cream-butterfly': {
      names: 'Sofía & Mateo',
      subtitle: 'Queremos compartir el día más feliz de nuestras vidas con las personas que más queremos.',
      venue: 'Jardines del Mirador - Madrid',
    },
    'silk-ribbon-letter': {
      names: 'Sofía & Mateo',
      subtitle: 'Nos hará inmensamente felices celebrar el comienzo de nuestra historia alrededor de la misma mesa.',
      venue: 'Finca Los Olivos - Toledo',
    },
    'polaroid-wedding': {
      names: 'Sofía & Mateo',
      subtitle: 'Os esperamos para sumar nuestro recuerdo más especial a todos los momentos vividos juntos.',
      venue: 'Terraza del Jardín - Valencia',
    },
    'starry-lantern-wedding': {
      names: 'Sofía & Mateo',
      subtitle: 'Bajo las estrellas y la cálida luz de los farolillos, estáis invitados a una noche mágica.',
      venue: 'Jardín del Embarcadero - Málaga',
    },
    'destination-passport': {
      names: 'Sofía & Mateo',
      subtitle: 'Emprendemos un nuevo viaje y nos emociona contar con vosotros en nuestra primera gran parada.',
      venue: 'Hacienda del Olivar - Mallorca',
    },
    'side-choice-wedding': {
      names: 'Sofía & Mateo',
      subtitle: 'Elegid vuestro equipo y acompañadnos a celebrar este día tan feliz.',
      venue: 'Pabellón de los Jardines - Madrid',
    },
    'eucalyptus-envelope': {
      names: 'Sofía & Mateo',
      subtitle: 'Nos encantaría teneros a nuestro lado al dar el primer paso de nuestra nueva vida juntos.',
      venue: 'Invernadero Botánico - Barcelona',
    },
    'wrought-iron-arch': {
      names: 'Sofía & Mateo',
      subtitle: 'Será una enorme alegría veros entre nosotros en el día más bonito de nuestras vidas.',
      venue: 'Palacio de los Rosales - Granada',
    },
    'stage-curtain': {
      names: 'Sofía & Mateo',
      subtitle: 'Celebremos juntos esta noche tan especial rodeados de luces, música y emoción.',
      venue: 'Salón Jardín Real - Madrid',
    },
    'frosted-veil': {
      names: 'Sofía & Mateo',
      subtitle: 'Deseamos que nos acompañéis en el instante en que nos demos el «sí, quiero».',
      venue: 'Casa Consistorial - Madrid',
    },
    'nikah-eucalyptus': {
      names: 'Elena & Pablo',
      subtitle: 'Nos hará muy felices contar con vuestra presencia el día en que nos demos el «sí, quiero».',
      venue: 'Salón de Ceremonias del Retiro - Madrid',
    },
    'nikah-seal': {
      names: 'Clara & Hugo',
      subtitle: 'Queremos compartir con vosotros la emoción de firmar este compromiso tan especial.',
      venue: 'Quinta de los Naranjos - Valencia',
    },
    'baby-shower': {
      names: 'Paula & Lucas',
      subtitle: '¡La cigüeña trae una dulce noticia! Reunámonos para celebrar la llegada de nuestro bebé.',
      venue: 'Café Jardín Chamberí - Madrid',
    },
    'cloud-baby-shower': {
      names: 'Paula & Lucas',
      subtitle: 'Encontrémonos bajo nubes suaves y estrellas para dar la bienvenida a nuestro pequeño milagro.',
      venue: 'Invernadero del Parque - Barcelona',
    },
    'gift-box-baby': {
      names: 'Paula & Lucas',
      subtitle: 'Nuestra caja de regalo se abre para compartir una tarde llena de dulzura y sorpresas.',
      venue: 'Salón Jardín Salamanca - Madrid',
    },
    'birthday-garden': {
      names: 'Valeria · Cumple 1 año',
      subtitle: 'Celebramos su primer añito con una alegre merienda en el jardín. ¡Os esperamos!',
      venue: 'Café del Parque del Oeste - Madrid',
    },
    'polaroid-birthday': {
      names: 'Camila · Cumple 25',
      subtitle: 'Música, guirnaldas de luz y muchas risas para brindar juntos por esta nueva vuelta al sol.',
      venue: 'Terraza Jardín Eixample - Barcelona',
    },
    'puppy-chick-birthday': {
      names: 'Leo · Cumple 3 años',
      subtitle: 'Globos, tarta y nuestros pequeños amigos animalitos nos esperan para un día lleno de risas.',
      venue: 'Casa Jardín de la Alameda - Sevilla',
    },
    'cinema-gala-birthday': {
      names: 'Adrián · Cumple 30',
      subtitle: 'Se encienden los focos: tu asiento está reservado para esta gala tan especial.',
      venue: 'Salón Terraza Gran Vía - Madrid',
    },
    'custom-cinema-shimmer': {
      names: 'Sofía & Mateo',
      subtitle: 'Nos encantaría compartir con vosotros esta velada brillante en la que celebramos nuestros mejores recuerdos.',
      venue: 'Terraza Mirador del Mar - Barcelona',
    },
    'custom-monogram-envelope': {
      names: 'Lucía & Daniel',
      subtitle: 'Abrid este sobre preparado especialmente para vosotros y compartid nuestra felicidad.',
      venue: 'Jardines de la Villa Histórica - Sevilla',
    },
  },
  it: {
    'bosphorus-cinema-wedding': {
      names: 'Giulia & Marco',
      subtitle: 'Vi aspettiamo per condividere questa serata indimenticabile mentre il tramonto illumina le acque del Bosforo.',
      venue: 'Terrazza Ortaköy sul Bosforo - Istanbul',
    },
    'villa-candlelight-wedding': {
      names: 'Chiara & Lorenzo',
      subtitle: 'Nella magia della luce di cento candele e della musica, desideriamo vivere questa notte speciale con voi.',
      venue: 'Corte Storica in Pietra - Firenze',
    },
    'cream-butterfly': {
      names: 'Giulia & Marco',
      subtitle: 'Desideriamo condividere il giorno più felice della nostra vita con le persone a noi più care.',
      venue: 'Villa dei Giardini - Como',
    },
    'silk-ribbon-letter': {
      names: 'Giulia & Marco',
      subtitle: 'Saremo felici di festeggiare insieme a voi l’inizio della nostra storia attorno alla stessa tavola.',
      venue: 'Tenuta degli Ulivi - Siena',
    },
    'polaroid-wedding': {
      names: 'Giulia & Marco',
      subtitle: 'Vi aspettiamo per aggiungere il giorno più speciale a tutti i ricordi custoditi insieme.',
      venue: 'Terrazza sul Giardino - Roma',
    },
    'starry-lantern-wedding': {
      names: 'Giulia & Marco',
      subtitle: 'Sotto un cielo stellato e calde lanterne luminose, siete invitati alla nostra serata magica.',
      venue: 'Giardino sul Lago - Bellagio',
    },
    'destination-passport': {
      names: 'Giulia & Marco',
      subtitle: 'Mentre partiamo per un nuovo viaggio insieme, avervi con noi nella nostra prima tappa ci riempie di gioia.',
      venue: 'Borgo degli Ulivi - Val d’Orcia',
    },
    'side-choice-wedding': {
      names: 'Giulia & Marco',
      subtitle: 'Scegliete la vostra squadra e festeggiate con noi questo giorno meraviglioso.',
      venue: 'Padiglione dei Cipressi - Firenze',
    },
    'eucalyptus-envelope': {
      names: 'Giulia & Marco',
      subtitle: 'Saremmo felicissimi di avervi accanto mentre muoviamo il primo passo della nostra nuova vita.',
      venue: 'Serra Botanica - Milano',
    },
    'wrought-iron-arch': {
      names: 'Giulia & Marco',
      subtitle: 'Sarà una gioia immensa avervi tra noi nel giorno più bello della nostra vita.',
      venue: 'Villa delle Rose - Verona',
    },
    'stage-curtain': {
      names: 'Giulia & Marco',
      subtitle: 'Festeggiamo insieme questa serata speciale tra luci soffuse, musica ed emozioni.',
      venue: 'Salone dei Giardini - Torino',
    },
    'frosted-veil': {
      names: 'Giulia & Marco',
      subtitle: 'Desideriamo avervi accanto nel momento in cui pronunceremo il nostro «sì».',
      venue: 'Palazzo Civico - Milano',
    },
    'nikah-eucalyptus': {
      names: 'Elena & Matteo',
      subtitle: 'Vi invitiamo con gioia a condividere il momento in cui diremo «sì» al nostro futuro insieme.',
      venue: 'Sala Matrimoni di Palazzo Reale - Milano',
    },
    'nikah-seal': {
      names: 'Sara & Davide',
      subtitle: 'Vogliamo condividere con voi l’emozione di questa firma così importante per la nostra vita.',
      venue: 'Villa Belvedere - Bologna',
    },
    'baby-shower': {
      names: 'Federica & Luca',
      subtitle: 'La cicogna sta portando una splendida notizia! Festeggiamo insieme l’attesa del nostro piccolo arrivo.',
      venue: 'Caffè Giardino Brera - Milano',
    },
    'cloud-baby-shower': {
      names: 'Federica & Luca',
      subtitle: 'Ritroviamoci tra dolci nuvole e stelle per dare il benvenuto al nostro piccolo miracolo.',
      venue: 'Giardino d’Inverno - Firenze',
    },
    'gift-box-baby': {
      names: 'Federica & Luca',
      subtitle: 'La nostra scatola regalo si apre per un pomeriggio dolcissimo pieno di sorprese.',
      venue: 'Salotto nel Giardino - Roma',
    },
    'birthday-garden': {
      names: 'Sofia · Compie 1 anno',
      subtitle: 'Festeggiamo il suo primo anno con una gioiosa merenda in giardino. Vi aspettiamo!',
      venue: 'Caffè di Villa Borghese - Roma',
    },
    'polaroid-birthday': {
      names: 'Martina · Compie 25 anni',
      subtitle: 'Musica, lucine calde e tante risate per brindare insieme a questo nuovo capitolo.',
      venue: 'Terrazza Giardino Navigli - Milano',
    },
    'puppy-chick-birthday': {
      names: 'Leo · Compie 3 anni',
      subtitle: 'Palloncini, torta e i nostri dolcissimi amici animali ci aspettano per un pomeriggio di festa.',
      venue: 'Casina nel Giardino - Bologna',
    },
    'cinema-gala-birthday': {
      names: 'Alessandro · Compie 30 anni',
      subtitle: 'I riflettori si accendono: il vostro posto per questa speciale serata di gala è riservato.',
      venue: 'Salone Terrazza Duomo - Milano',
    },
    'custom-cinema-shimmer': {
      names: 'Giulia & Marco',
      subtitle: 'Vi aspettiamo per vivere insieme questa serata luminosa dedicata ai nostri ricordi più belli.',
      venue: 'Terrazza Panoramica sul Golfo - Napoli',
    },
    'custom-monogram-envelope': {
      names: 'Chiara & Lorenzo',
      subtitle: 'Aprite questa busta preparata apposta per voi e condividete con noi la nostra felicità.',
      venue: 'Giardini di Villa Antica - Firenze',
    },
  },
  ar: {
    'bosphorus-cinema-wedding': {
      names: 'ليلى وكريم',
      subtitle: 'يسعدنا حضوركم معنا في هذه الأمسية الساحرة حيث تتلألأ شمس الغروب على مياه البوسفور.',
      venue: 'تراس أورتاكوي على البوسفور - إسطنبول',
    },
    'villa-candlelight-wedding': {
      names: 'نور وطارق',
      subtitle: 'على أضواء الشموع الساحرة وأنغام الموسيقى، نتشرف بمشاركتكم فرحة ليلتنا الاستثنائية.',
      venue: 'الفناء الحجري التاريخي - عمّان',
    },
    'cream-butterfly': {
      names: 'ليلى وكريم',
      subtitle: 'تكتمل فرحة أجمل أيام حياتنا بوجودكم معنا ومشاركتكم هذه اللحظات الغالية.',
      venue: 'حديقة الياسمين الملكية - دبي',
    },
    'silk-ribbon-letter': {
      names: 'ليلى وكريم',
      subtitle: 'يسعدنا أن نحتفل ببداية رحلتنا الجديدة معًا على مائدة واحدة تضم أحب الناس إلينا.',
      venue: 'قصر النخيل للضيافة - الرياض',
    },
    'polaroid-wedding': {
      names: 'ليلى وكريم',
      subtitle: 'ننتظركم لنضيف أجمل ذكرى في حياتنا إلى اللحظات السعيدة التي جمعتنا معًا.',
      venue: 'تراس الحديقة - دبي',
    },
    'starry-lantern-wedding': {
      names: 'ليلى وكريم',
      subtitle: 'تحت سماء مرصعة بالنجوم وضوء الفوانيس الدافئ، أنتم مدعوون إلى أمسية لا تُنسى.',
      venue: 'حديقة المرسى - أبوظبي',
    },
    'destination-passport': {
      names: 'ليلى وكريم',
      subtitle: 'ونحن ننطلق في رحلة جديدة معًا، يسعدنا أن تكونوا معنا في أولى محطاتنا السعيدة.',
      venue: 'بستان الزيتون - العلا',
    },
    'side-choice-wedding': {
      names: 'ليلى وكريم',
      subtitle: 'اختاروا فريقكم وشاركونا أجواء البهجة في هذا اليوم السعيد.',
      venue: 'قاعة الحديقة الملكية - دبي',
    },
    'eucalyptus-envelope': {
      names: 'ليلى وكريم',
      subtitle: 'يسرنا كثيرًا حضوركم بجانبنا ونحن نخطو أولى خطواتنا نحو حياة جديدة معًا.',
      venue: 'القاعة النباتية - الدوحة',
    },
    'wrought-iron-arch': {
      names: 'ليلى وكريم',
      subtitle: 'تسعد قلوبنا بحضوركم بيننا في أجمل أيام عمرنا لنحتفل معًا بهذه المناسبة السعيدة.',
      venue: 'حدائق قصر الورد - الرياض',
    },
    'stage-curtain': {
      names: 'ليلى وكريم',
      subtitle: 'لنحتفل معًا بهذه الأمسية المميزة وسط الأضواء الدافئة وأنغام الموسيقى.',
      venue: 'قاعة الحدائق الكبرى - دبي',
    },
    'frosted-veil': {
      names: 'ليلى وكريم',
      subtitle: 'نتمنى حضوركم معنا في اللحظة المباركة التي نبدأ فيها مسيرتنا الزوجية معًا.',
      venue: 'قاعة المراسم الهادئة - أبوظبي',
    },
    'nikah-eucalyptus': {
      names: 'سارة وعمر',
      subtitle: 'يسعدنا تشريفكم وحضوركم معنا في مراسم عقد قراننا ومشاركتنا هذه الفرحة.',
      venue: 'قاعة الياسمين لعقد القران - الرياض',
    },
    'nikah-seal': {
      names: 'مريم ويوسف',
      subtitle: 'نود أن نشارككم بهجة هذه اللحظة المباركة ونحن نعقد قراننا بحضور أحبتنا.',
      venue: 'حديقة القصر الهادئ - دبي',
    },
    'baby-shower': {
      names: 'رنا وسامي',
      subtitle: 'اللقلق يحمل لنا أجمل بشرى! شاركونا فرحة انتظار ضيفنا الصغير في لقاء دافئ.',
      venue: 'مقهى الحديقة - جميرا، دبي',
    },
    'cloud-baby-shower': {
      names: 'رنا وسامي',
      subtitle: 'لنجتمع تحت الغيوم اللطيفة والنجوم لنرحب بقدوم معجزتنا الصغيرة.',
      venue: 'حديقة الزهور الهادئة - الرياض',
    },
    'gift-box-baby': {
      names: 'رنا وسامي',
      subtitle: 'يُفتح صندوق هديتنا ليجمعنا بكم في نهار لطيف مليء بالمفاجآت السعيدة.',
      venue: 'صالة الحديقة - الدوحة',
    },
    'birthday-garden': {
      names: 'لين · عامها الأول',
      subtitle: 'نحتفل بعامها الأول في لقاء مبهج داخل الحديقة، ويسعدنا حضوركم معنا.',
      venue: 'مقهى حديقة الورد - دبي',
    },
    'polaroid-birthday': {
      names: 'دانا · تبلغ 25 عامًا',
      subtitle: 'موسيقى وأضواء دافئة وضحكات من القلب — لنحتفل معًا ببداية عام جديد جميل.',
      venue: 'تراس الحديقة - عمّان',
    },
    'puppy-chick-birthday': {
      names: 'تيم · يبلغ 3 أعوام',
      subtitle: 'البالونات والكعكة وأصدقاؤنا الصغار اللطفاء بانتظاركم ليوم مليء بالمرح والضحك.',
      venue: 'بيت الحديقة - الرياض',
    },
    'cinema-gala-birthday': {
      names: 'رامي · يبلغ 30 عامًا',
      subtitle: 'الأضواء تشتعل ومقعدكم محجوز في هذه الأمسية الاحتفالية الخاصة.',
      venue: 'تراس الصالة الكبرى - دبي',
    },
    'custom-cinema-shimmer': {
      names: 'ليلى وكريم',
      subtitle: 'نتمنى أن تشاركونا هذه الأمسية المتألقة التي نتوّج فيها أجمل ذكرياتنا معًا.',
      venue: 'تراس الإطلالة البحرية - دبي',
    },
    'custom-monogram-envelope': {
      names: 'نور وطارق',
      subtitle: 'افتحوا هذا الظرف المُعد خصيصًا لكم وشاركونا أجمل لحظات السعادة.',
      venue: 'حديقة القصر التراثي - الرياض',
    },
  },
  ru: {
    'bosphorus-cinema-wedding': {
      names: 'Анна и Дмитрий',
      subtitle: 'Будем счастливы видеть вас в этот незабываемый вечер, когда закатное солнце озаряет воды Босфора.',
      venue: 'Терраса Ортакёй на Босфоре - Стамбул',
    },
    'villa-candlelight-wedding': {
      names: 'Елена и Алексей',
      subtitle: 'В тёплом сиянии сотен свечей и живой музыки мы приглашаем вас разделить с нами этот особенный вечер.',
      venue: 'Исторический каменный дворик - Санкт-Петербург',
    },
    'cream-butterfly': {
      names: 'Анна и Дмитрий',
      subtitle: 'Мы хотим разделить самый счастливый день нашей жизни с самыми близкими и дорогими людьми.',
      venue: 'Усадьба «Летний сад» - Москва',
    },
    'silk-ribbon-letter': {
      names: 'Анна и Дмитрий',
      subtitle: 'Для нас будет огромной радостью отметить начало нашей семейной истории за одним праздничным столом.',
      venue: 'Оранжерея у пруда - Санкт-Петербург',
    },
    'polaroid-wedding': {
      names: 'Анна и Дмитрий',
      subtitle: 'Ждём вас, чтобы добавить наш самый главный день к тёплым воспоминаниям, которые мы храним вместе.',
      venue: 'Терраса в саду - Москва',
    },
    'starry-lantern-wedding': {
      names: 'Анна и Дмитрий',
      subtitle: 'Под звёздным небом и мягким светом фонариков приглашаем вас на наш волшебный вечер.',
      venue: 'Садовый павильон у реки - Санкт-Петербург',
    },
    'destination-passport': {
      names: 'Анна и Дмитрий',
      subtitle: 'Мы отправляемся в новое путешествие и будем счастливы видеть вас на нашей первой остановке.',
      venue: 'Оливковая усадьба - Сочи',
    },
    'side-choice-wedding': {
      names: 'Анна и Дмитрий',
      subtitle: 'Выберите свою сторону и разделите с нами радость этого светлого дня.',
      venue: 'Парковый павильон - Москва',
    },
    'eucalyptus-envelope': {
      names: 'Анна и Дмитрий',
      subtitle: 'Нам очень важно, чтобы вы были рядом в день, когда мы делаем первый шаг в новую жизнь вместе.',
      venue: 'Ботанический зал - Москва',
    },
    'wrought-iron-arch': {
      names: 'Анна и Дмитрий',
      subtitle: 'Будем искренне рады видеть вас среди гостей в самый прекрасный день нашей жизни.',
      venue: 'Усадьба «Розовый сад» - Подмосковье',
    },
    'stage-curtain': {
      names: 'Анна и Дмитрий',
      subtitle: 'Давайте вместе отпразднуем этот особенный вечер в сиянии огней и прекрасной музыки.',
      venue: 'Садовый зал «Метрополь» - Москва',
    },
    'frosted-veil': {
      names: 'Анна и Дмитрий',
      subtitle: 'Будем счастливы, если вы разделите с нами трогательный момент, когда мы скажем друг другу «да».',
      venue: 'Дворец бракосочетания № 1 - Санкт-Петербург',
    },
    'nikah-eucalyptus': {
      names: 'Мария и Сергей',
      subtitle: 'Приглашаем вас быть рядом в тот светлый день, когда мы скажем друг другу «да».',
      venue: 'Грибоедовский зал - Москва',
    },
    'nikah-seal': {
      names: 'Ольга и Михаил',
      subtitle: 'Хотим разделить с вами радость этого важного и трогательного момента нашей жизни.',
      venue: 'Особняк у парка - Санкт-Петербург',
    },
    'baby-shower': {
      names: 'Дарья и Иван',
      subtitle: 'Аист несёт нам добрую весть! Соберёмся вместе, чтобы отпраздновать скорое появление нашего малыша.',
      venue: 'Садовое кафе на Патриарших - Москва',
    },
    'cloud-baby-shower': {
      names: 'Дарья и Иван',
      subtitle: 'Встретимся под нежными облаками и звёздами, чтобы поприветствовать наше маленькое чудо.',
      venue: 'Зимний сад-кафе - Санкт-Петербург',
    },
    'gift-box-baby': {
      names: 'Дарья и Иван',
      subtitle: 'Наша подарочная коробочка открывается ради тёплого и радостного дня, полного сюрпризов.',
      venue: 'Цветочная гостиная - Москва',
    },
    'birthday-garden': {
      names: 'София · 1 годик',
      subtitle: 'Отмечаем наш самый первый день рождения весёлой встречей в саду и очень ждём вас.',
      venue: 'Кафе в Аптекарском огороде - Москва',
    },
    'polaroid-birthday': {
      names: 'Алиса · 25 лет',
      subtitle: 'Музыка, гирлянды и море смеха — давайте вместе отпразднуем мой новый яркий год.',
      venue: 'Летняя терраса на крыше - Москва',
    },
    'puppy-chick-birthday': {
      names: 'Артём · 3 годика',
      subtitle: 'Воздушные шары, торт и наши милые зверята уже ждут вас на день, полный улыбок и смеха.',
      venue: 'Садовый домик в парке - Санкт-Петербург',
    },
    'cinema-gala-birthday': {
      names: 'Максим · 30 лет',
      subtitle: 'Софиты зажигаются — ваше место на этом особенном праздничном гала-вечере уже ждёт вас.',
      venue: 'Терраса-салон в центре - Москва',
    },
    'custom-cinema-shimmer': {
      names: 'Анна и Дмитрий',
      subtitle: 'Будем рады видеть вас на этом сияющем вечере, посвящённом нашим самым дорогим воспоминаниям.',
      venue: 'Панорамная терраса у воды - Санкт-Петербург',
    },
    'custom-monogram-envelope': {
      names: 'Елена и Алексей',
      subtitle: 'Откройте этот конверт, подготовленный специально для вас, и разделите с нами наше счастье.',
      venue: 'Сад исторической усадьбы - Москва',
    },
  },
};

const TEMPLATE_BY_ID: Record<TemplateId, TemplateDefinition> = TEMPLATES.reduce(
  (acc, tpl) => {
    acc[tpl.id] = tpl;
    return acc;
  },
  {} as Record<TemplateId, TemplateDefinition>
);

const CAPITALIZE_LOCALE_TAG: Record<InvitationLocale, string> = {
  tr: 'tr-TR',
  en: 'en-GB',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  ar: 'ar',
  ru: 'ru-RU',
};

function capitalizeLeadingLetter(text: string, locale: InvitationLocale): string {
  if (!text) return text;
  const chars = Array.from(text);
  chars[0] = chars[0].toLocaleUpperCase(CAPITALIZE_LOCALE_TAG[locale]);
  return chars.join('');
}

function formatLocalizedSampleDate(isoDate: string, locale: NonTurkishLocale): string {
  const parsed = parseIsoDate(isoDate);
  if (parsed.status !== 'valid') return isoDate;
  if (locale === 'en') {
    // Natural international invitation date ("19 June 2027") that splits cleanly into day + month/year
    return `${formatDayNumber(parsed.date, 'en')} ${formatMonthYear(parsed.date, 'en')}`;
  }
  return formatFullDate(parsed.date, locale);
}

function formatLocalizedSampleTime(
  isoDate: string,
  isoTime24: string,
  locale: NonTurkishLocale
): string {
  const parsedDate = parseIsoDate(isoDate);
  const parsedTime = parseIsoTime24(isoTime24);
  if (parsedDate.status !== 'valid' || parsedTime.status !== 'valid') {
    return isoTime24;
  }
  const weekday = capitalizeLeadingLetter(formatWeekday(parsedDate.date, locale), locale);
  const clock = formatClockTime(parsedTime.time, locale);
  return `${weekday} ${clock}`.trim();
}

/**
 * Returns localized default sample content for any of the 23 templates in any
 * of the 7 supported invitation locales.
 *
 * - Turkish (`'tr'`) ALWAYS returns the original `template.defaults` texts verbatim.
 * - Non-Turkish locales format the exact same Gregorian date and 24-hour clock
 *   time via the existing `formatters.ts` infrastructure.
 */
export function getTemplateSampleContent(
  templateId: TemplateId,
  locale?: unknown
): TemplateSampleContent {
  const resolvedLocale = resolveInvitationLocale(locale);
  const template = TEMPLATE_BY_ID[templateId] ?? TEMPLATES[0];
  const schedule = TEMPLATE_SAMPLE_SCHEDULES[template.id];

  if (resolvedLocale === 'tr') {
    return {
      names: template.defaults.names,
      subtitle: template.defaults.subtitle,
      date: template.defaults.date,
      time: template.defaults.time,
      venue: template.defaults.venue,
      canonicalDateIso: schedule.eventDateIso,
      canonicalTime24: schedule.eventTime24,
      locale: 'tr',
    };
  }

  const copy = LOCALIZED_SAMPLE_COPY[resolvedLocale][template.id];
  return {
    names: copy.names,
    subtitle: copy.subtitle,
    date: formatLocalizedSampleDate(schedule.eventDateIso, resolvedLocale),
    time: formatLocalizedSampleTime(schedule.eventDateIso, schedule.eventTime24, resolvedLocale),
    venue: copy.venue,
    canonicalDateIso: schedule.eventDateIso,
    canonicalTime24: schedule.eventTime24,
    locale: resolvedLocale,
  };
}

/**
 * Builds an immutable catalog preview `InvitationData` object for an unedited,
 * uncommitted template in the requested locale without creating or mutating any draft.
 */
export function getCatalogPreviewInvitationData(
  template: TemplateDefinition,
  locale?: unknown
): InvitationData {
  const resolvedLocale = resolveInvitationLocale(locale);
  const sample = getTemplateSampleContent(template.id, resolvedLocale);
  return {
    ...template.defaults,
    names: sample.names,
    subtitle: sample.subtitle,
    date: sample.date,
    time: sample.time,
    venue: sample.venue,
    invitationLocale: resolvedLocale,
  };
}
