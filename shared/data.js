// Wszystkie stałe teksty prototypu. Testy biorą teksty stąd.
// Dane są fikcyjne: Halina, Anna, numer z puli Ofcom zarezerwowanej do filmów, wymyślony link.

// Powody w karcie ostrzeżenia; to też wyniki trzech sprawdzeń (COPY.checks).
const REASONS = ['Link nie prowadzi do strony InPostu.', 'Ta strona jest na liście ostrzeżeń CERT Polska.',
  'Wiadomość ponagla i chce pieniędzy.'];

export const COPY = {
  appName: 'Bezpieczny Senior',
  // Ogólne ikony udawanego pulpitu Androida (klucz = nazwa ikony w senior/parts/icons.js).
  launcherApps: { phone: 'Telefon', camera: 'Aparat', photos: 'Zdjęcia', calendar: 'Kalendarz', clock: 'Zegar',
                  settings: 'Ustawienia' },
  // Data na zegarze pulpitu („środa, 9 grudnia”): dni od niedzieli (jak Date.getDay), miesiące w dopełniaczu.
  weekdays: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'],
  monthsGenitive: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września',
    'października', 'listopada', 'grudnia'],
  greetingDay: 'Dzień dobry', greetingEvening: 'Dobry wieczór',
  protected: 'Telefon chroniony',
  btnHelp: 'Pomóż mi', btnMessages: 'Wiadomości', btnCallAnna: 'Zadzwoń do Anny',
  // Licznik na „Wiadomości” czyta się „1 nieprzeczytana”; czas świeżej wiadomości na banerze i liście.
  unread: 'nieprzeczytana', justNow: 'teraz',
  helperTitle: 'Pomocnik',
  helperText: 'Tu Pomocnik poprowadzi Panią krok po kroku. Ta część prototypu jest w przygotowaniu.',
  bannerScanning: 'Tarcza sprawdza wiadomość…', bannerTitle: 'Podejrzana wiadomość', suspiciousLabel: 'Podejrzana',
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
  id: 'scam-inpost', from: '+44 7700 900461', scamType: 'doplata-do-paczki', link: 'inpost-doplata.top/p/8213',
  text: 'InPost: Twoja paczka zostala wstrzymana z powodu nieoplaconej doplaty 1,99 zl. Oplac do dzis: inpost-doplata.top/p/8213',
};

export const THREADS = [
  { id: 'anna', name: 'Anna (córka)', text: 'Mamo, będę w niedzielę ok. 14', time: 'wczoraj' },
  { id: 'przychodnia', name: 'Przychodnia Zdrowie', text: 'Przypominamy o wizycie 12.12 o 10:30.', time: 'pon.' },
];
