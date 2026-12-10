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
  // Nasze Wiadomości (ikona w doku pulpitu): SMS i WhatsApp w jednej liście.
  inboxTitle: 'Wiadomości', inboxSources: 'SMS i WhatsApp w jednym miejscu',
  // Licznik na ikonie Wiadomości czyta się „1 nieprzeczytana”; czas świeżej wiadomości w powiadomieniu i na liście.
  unread: 'nieprzeczytana', justNow: 'teraz',
  helperTitle: 'Pomocnik',
  helperText: 'Tu Pomocnik poprowadzi Panią krok po kroku. Ta część prototypu jest w przygotowaniu.',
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
  footer: 'Prototyp edukacyjny na zajęcia, niezwiązany z InPost.',
  // Widok demo (projektor): tytuł strony (też <title> w index.html), tytuł ramki (atrybut title w index.html),
  // panel prezentera i podpowiedź klawiszy.
  demoTitle: 'Bezpieczny Senior: prototyp',
  demoPhoneSenior: 'Telefon seniora',
  demoStart: 'Fałszywy SMS (InPost)', demoPrev: 'Wstecz', demoNext: 'Dalej', demoReset: 'Od nowa',
  demoSteps: 'Kroki scenariusza',
  demoVoice: 'Głos', demoVoiceHint: 'czyta ostrzeżenie', demoNoVoice: 'brak polskiego głosu w tej przeglądarce',
  // Notka w panelu, gdy service worker ma już komplet plików (pokaz przetrwa brak sieci).
  demoOffline: 'Gotowe do pracy bez internetu',
  demoKeysTitle: 'Klawisze',
  demoKeys: [
    { keys: ['→', 'PageDown', 'spacja'], label: 'dalej' },
    { keys: ['←', 'PageUp'], label: 'wstecz' },
    { keys: ['1'], label: 'start' },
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

// Rozmowy w Wiadomościach; source: skąd przyszła wiadomość ('SMS' albo 'WhatsApp', etykieta tekstowa bez logo).
export const THREADS = [
  { id: 'anna', name: 'Anna (córka)', source: 'WhatsApp', text: 'Mamo, będę w niedzielę ok. 14', time: 'wczoraj' },
  { id: 'przychodnia', name: 'Przychodnia Zdrowie', source: 'SMS', text: 'Przypominamy o wizycie 12.12 o 10:30.',
    time: 'pon.' },
];
