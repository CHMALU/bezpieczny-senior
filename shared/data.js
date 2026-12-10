// Wszystkie stałe teksty prototypu. Testy biorą teksty stąd.
// Dane są fikcyjne: Halina, Anna, numer z puli Ofcom zarezerwowanej do filmów, wymyślony link.

// Powody w karcie ostrzeżenia; to też wyniki trzech sprawdzeń (COPY.checks).
const REASONS = ['Link nie prowadzi do strony InPostu.', 'Ta strona jest na liście ostrzeżeń CERT Polska.',
  'Wiadomość ponagla i chce pieniędzy.'];

export const COPY = {
  appName: 'Bezpieczny Senior',
  // Ekran główny aplikacji: powitanie, karta Tarczy z podsumowaniem dnia (po zatrzymaniu oszustwa inne), „Pomóż mi”
  // i drugorzędny wiersz Rodziny z małym „Zadzwoń”. Duże „Zadzwoń do Anny” tylko w ostrzeżeniu i na blokadzie.
  greetingDay: 'Dzień dobry', greetingEvening: 'Dobry wieczór',
  protected: 'Telefon chroniony',
  shieldSummary: 'Dziś sprawdzono 12 wiadomości i 4 strony.', shieldStopped: 'Dziś zatrzymano 1 oszustwo.',
  btnHelp: 'Pomóż mi', btnCallAnna: 'Zadzwoń do Anny',
  familyRow: 'Rodzina: Anna (córka)', familyHint: 'dostaje powiadomienia o oszustwach', btnCallShort: 'Zadzwoń',
  // Nasze Wiadomości (ikona w doku pulpitu): SMS i WhatsApp w jednej liście, nad nią informacja o Tarczy.
  inboxTitle: 'Wiadomości', inboxSources: 'SMS i WhatsApp w jednym miejscu', inboxShield: 'Chronione przez Tarczę',
  // Rozmowa jak w zwykłej aplikacji do SMS-ów: pod nazwą nadawcy źródło (i „nie ma w kontaktach”), separator dnia,
  // a zamiast pola do pisania przyciski albo zdanie, że odpowiedzieć się nie da.
  notInContacts: 'Nie ma w kontaktach', today: 'Dziś', noReply: 'Na tę wiadomość nie można odpowiedzieć.',
  warningFrom: 'Tarcza',
  // Licznik na ikonie Wiadomości czyta się „1 nieprzeczytana”; czas świeżej wiadomości w powiadomieniu i na liście.
  unread: 'nieprzeczytana', justNow: 'teraz',
  // Pomocnik (asystent AI): zawsze przedstawia się jako AI (znaczek i pierwsze zdanie) i nic nie klika sam. Pytanie
  // głosem (udawane: bez mikrofonu, tylko „Słucham…”) albo podpowiedzią; potem prowadzenie po prawdziwych ekranach.
  helperTitle: 'Pomocnik', aiBadge: 'AI',
  helperIntro: 'Jestem asystentem AI. Pokażę, gdzie dotknąć, ale nic nie kliknę za Panią.',
  btnListen: 'Powiedz, w czym pomóc', helperQuestion: 'Jak wysłać zdjęcie Annie?', helperListening: 'Słucham…',
  helperAnswer: 'Dobrze. Pokażę Pani krok po kroku. Proszę dotykać tego, co podświetlę.',
  btnStartGuide: 'Zaczynamy',
  // Rozmowa z Pomocnikiem dla czytnika ekranu: kto mówi.
  chatYou: 'Pani:', chatAi: 'Pomocnik AI:',
  // Karta prowadzenia (parts/guide.js): numer kroku, polecenie, łagodna podpowiedź po dotknięciu obok celu, koniec.
  guideCount: (n, total) => `Krok ${n} z ${total}`,
  guideSteps: {
    messages: 'Proszę dotknąć ikony Wiadomości.',
    anna: 'Proszę dotknąć rozmowy z Anną.',
    add: 'Proszę dotknąć przycisku „Dodaj zdjęcie”.',
    gallery: 'Proszę wybrać zdjęcie kwiatów z działki.',
    send: 'Proszę dotknąć „Wyślij”.',
  },
  guideMiss: 'Proszę dotknąć podświetlonego miejsca.',
  guideDone: 'Gotowe! Zdjęcie poszło do Anny. Następnym razem da Pani radę sama.',
  btnEndGuide: 'Zakończ pomoc', btnFinish: 'Zakończ',
  // Rozmowa z Anną: „Dodaj zdjęcie” (bez pól tekstowych), galeria, podgląd z „Wyślij”, wysłane zdjęcie w dymku.
  btnAddPhoto: 'Dodaj zdjęcie', galleryTitle: 'Zdjęcia', galleryHint: 'Proszę dotknąć zdjęcia.',
  previewTo: 'Do: Anna (córka)', btnSend: 'Wyślij', photoSent: 'Wysłane', photoAlt: 'Zdjęcie:',
  photoPreview: 'Ty: zdjęcie',
  // Powiadomienie o SMS-ie: pasek Tarczy najpierw sprawdza, potem znacznik oszustwa z podpowiedzią.
  bannerScanning: 'Tarcza sprawdza wiadomość…', bannerTitle: 'Podejrzana wiadomość',
  bannerHint: 'Proszę nie otwierać linku.', suspiciousLabel: 'Podejrzana',
  warningTitle: 'To wygląda na oszustwo. Proszę nie otwierać linku.',
  reasons: REASONS,
  // Sprawdzenia odsłaniane po kolei w karcie ostrzeżenia: najpierw „sprawdzam…”, potem wynik.
  checks: [
    { pending: 'Sprawdzam link…', done: REASONS[0] },
    { pending: 'Sprawdzam listę ostrzeżeń CERT…', done: REASONS[1] },
    { pending: 'Sprawdzam treść wiadomości…', done: REASONS[2] },
  ],
  btnDeleteReport: 'Usuń i zgłoś', btnSpeak: 'Przeczytaj', btnBack: 'Wróć',
  blockTitle: 'Stop. To oszustwo.',
  blockText: 'Ta strona udaje InPost i chce wyłudzić pieniądze z Pani konta. Proszę nie podawać na niej żadnych danych.',
  callConnecting: 'Łączenie…', btnHangUp: 'Rozłącz',
  reportedText: 'Wiadomość usunięta i zgłoszona do CERT Polska (8080). Dziękujemy, pomaga Pani chronić innych.',
  showAgain: 'Pokaż jeszcze raz',
  // Pasek nawigacji Androida na dole telefonu (imitacja paska systemu: przyciski z samą ikoną, nazwy dla czytnika).
  navLabel: 'Nawigacja', navHome: 'Ekran główny', navBack: 'Wstecz',
  startLead: 'Prototyp aplikacji Bezpieczny Senior', btnLaunch: 'Uruchom', btnSkip: 'Pomiń',
  iosHint: 'Na pełnym ekranie: Udostępnij → Do ekranu początkowego.',
  footer: 'Prototyp edukacyjny na zajęcia, niezwiązany z InPost ani Meta.',
  // Widok demo (projektor): tytuł strony (też <title> w index.html), tytuł ramki (atrybut title w index.html),
  // panel prezentera i podpowiedź klawiszy.
  demoTitle: 'Bezpieczny Senior: prototyp',
  demoPhoneSenior: 'Telefon seniora',
  demoStart: 'Fałszywy SMS (InPost)', demoHelperStart: 'Pomocnik: zdjęcie dla Anny',
  demoPrev: 'Wstecz', demoNext: 'Dalej', demoReset: 'Od nowa',
  demoSteps: 'Kroki scenariusza',
  demoVoice: 'Głos', demoVoiceHint: 'czyta ostrzeżenie i Pomocnika',
  demoNoVoice: 'brak polskiego głosu w tej przeglądarce',
  // Kroki scenariusza Pomocnika w panelu (shared/scenario.js, HELPER_STEPS).
  helperStepLabels: {
    'help-app': 'Ekran aplikacji', 'help-ask': 'Pomocnik: pytanie', 'help-messages': 'Krok 1: Wiadomości',
    'help-anna': 'Krok 2: rozmowa z Anną', 'help-add': 'Krok 3: Dodaj zdjęcie', 'help-gallery': 'Krok 4: galeria',
    'help-send': 'Krok 5: Wyślij', 'help-sent': 'Zdjęcie wysłane',
  },
  // Notka w panelu, gdy service worker ma już komplet plików (pokaz przetrwa brak sieci).
  demoOffline: 'Gotowe do pracy bez internetu',
  // Klawisze startu scenariuszy (1, 2) są na ich przyciskach w panelu, reszta w podpowiedzi pod panelem.
  demoKeysTitle: 'Klawisze',
  demoKeys: [
    { keys: ['→', 'PageDown', 'spacja'], label: 'dalej' },
    { keys: ['←', 'PageUp'], label: 'wstecz' },
    { keys: ['0'], label: 'od nowa' },
  ],
  warningSpeech: 'Uwaga. To wygląda na oszustwo. Proszę nie otwierać linku. Link nie prowadzi do strony InPostu. ' +
    'Ta strona jest na liście ostrzeżeń CERT Polska. Wiadomość ponagla i chce pieniędzy. ' +
    'Jeśli ma Pani wątpliwości, proszę zadzwonić do Anny.',
};

export const SENIOR = { name: 'Pani Halino' };

export const DAUGHTER = { id: 'anna', name: 'Anna', label: 'Anna (córka)' };

// Treść celowo bez polskich znaków, jak w prawdziwych SMS-ach oszustów.
export const SCAM_SMS = {
  id: 'scam-inpost', from: '+44 7700 900461', source: 'SMS', scamType: 'doplata-do-paczki',
  link: 'inpost-doplata.top/p/8213',
  text: 'InPost: Twoja paczka zostala wstrzymana z powodu nieoplaconej doplaty 1,99 zl. Oplac do dzis: inpost-doplata.top/p/8213',
};

// Rozmowy w Wiadomościach; source: skąd przyszła wiadomość ('SMS' albo 'WhatsApp', etykieta tekstowa bez logo);
// time: czas na liście, day i clock: separator dnia i godzina pod dymkiem w rozmowie; tint: kolor kółka z inicjałem.
export const THREADS = [
  { id: 'anna', name: 'Anna (córka)', source: 'WhatsApp', text: 'Mamo, będę w niedzielę ok. 14', time: 'wczoraj',
    day: 'Wczoraj', clock: '18:42', tint: 'teal' },
  { id: 'przychodnia', name: 'Przychodnia Zdrowie', source: 'SMS', text: 'Przypominamy o wizycie 12.12 o 10:30.',
    time: 'pon.', day: 'Poniedziałek', clock: '9:15', tint: 'blue' },
];

// Galeria zdjęć seniorki (ilustracje własne, senior/parts/photos.js; bez ludzi). Pomocnik prowadzi do GUIDE_PHOTO.
export const PHOTOS = [
  { id: 'jezioro', label: 'Jezioro' }, { id: 'kwiaty', label: 'Kwiaty z działki' }, { id: 'kot', label: 'Kot' },
  { id: 'tort', label: 'Tort' }, { id: 'pies', label: 'Pies' }, { id: 'drzewo', label: 'Drzewo' },
];
export const GUIDE_PHOTO = 'kwiaty';
