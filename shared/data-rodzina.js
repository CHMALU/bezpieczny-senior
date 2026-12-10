// Teksty aplikacji rodziny (telefon Anny, rodzina/). Testy biorą teksty stąd. Dane fikcyjne: Halina (mama), Anna.
// Powiadomienia mówią tylko, co się stało i jakiego rodzaju było oszustwo: nigdy treść SMS-a ani numer nadawcy.

export const MAMA = { name: 'Mama (Halina)', short: 'Mama', initial: 'H' };

// Rodzaj oszustwa ze zdarzenia (scamType) → nazwa w powiadomieniu.
export const SCAM_LABELS = { 'doplata-do-paczki': 'dopłata do paczki' };
export const scamLabel = (scamType) => SCAM_LABELS[scamType] ?? 'oszustwo';

// Podsumowanie tygodnia na starcie (dane fikcyjne); zdarzenia na żywo je zwiększają.
export const WEEK_START = { checked: 47, stopped: 2, helper: 6 };

export const FAMILY_COPY = {
  title: 'Telefon Anny',
  appName: 'Bezpieczny Senior',
  appRole: 'Rodzina',
  protected: 'Telefon chroniony',
  protectedHint: 'Tarcza działa, ostatnie sprawdzenie: przed chwilą',
  btnCallMama: 'Zadzwoń do mamy',
  btnRemote: 'Zdalna pomoc',
  btnRemoteSent: 'Prośba wysłana',
  remoteSent: 'Wysłano prośbę do mamy o zgodę.',
  remoteHint: 'Połączymy się dopiero, gdy mama się zgodzi na swoim telefonie.',
  weekTitle: 'Ten tydzień',
  weekChecked: 'sprawdzone wiadomości',
  weekStopped: 'zatrzymane oszustwa',
  weekHelper: 'pytania do Pomocnika',
  noticesTitle: 'Powiadomienia',
  noticesEmpty: 'Brak nowych powiadomień. Damy znać, gdy coś się wydarzy.',
  privacy: 'Nie widzisz treści wiadomości mamy, tylko rodzaj zdarzenia.',
  justNow: 'teraz',
  // Połączenie: mama dzwoni (po „Zadzwoń do Anny” u seniorki) albo Anna dzwoni do mamy.
  callIncoming: 'Mama dzwoni',
  callIncomingHint: 'Połączenie przychodzące',
  callAfterScam: (label) => `Dzwoni po ostrzeżeniu o podejrzanym SMS-ie (${label})`,
  callActive: 'Rozmowa z mamą',
  callConnecting: 'Łączenie…',
  btnAnswer: 'Odbierz',
  btnHangUp: 'Rozłącz',
};

// Treść powiadomienia według rodzaju (kind); label: nazwa rodzaju oszustwa.
export const NOTICE_TEXT = {
  sms: (label) => `Mama dostała podejrzanego SMS-a (${label}). Ostrzegliśmy ją.`,
  link: () => 'Mama próbowała otworzyć link oszustów. Zablokowaliśmy go.',
  reported: () => 'Mama usunęła i zgłosiła wiadomość.',
  // Rodzaj z zdarzenia: 'film-fb' (film-reklama na tablicy, Tryb Anty-AI); bez rodzaju ogólnie o reklamie.
  antyai: (_, kind) => (kind === 'film-fb' ? 'Mama pyta, czy film na Facebooku jest prawdziwy.'
    : 'Mama pyta, czy reklama jest prawdziwa.'),
  photo: () => 'Mama wysłała Ci zdjęcie z pomocą Pomocnika.',
};
