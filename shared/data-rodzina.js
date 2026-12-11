// Teksty aplikacji rodziny (telefon Anny, rodzina/). Testy biorą teksty stąd. Dane fikcyjne: Halina (mama), Anna.
// Powiadomienia mówią tylko, co się stało i jakiego rodzaju było oszustwo: nigdy treść SMS-a ani numer nadawcy.

// Kontakt tak, jak Anna ma go w telefonie: „Mama” (imię Haliny jest w podpisie telefonu na scenie demo).
export const MAMA = { name: 'Mama', initial: 'M' };

// Rodzaj oszustwa ze zdarzenia (scamType) → nazwa w powiadomieniu.
export const SCAM_LABELS = { 'doplata-do-paczki': 'dopłata do paczki' };
export const scamLabel = (scamType) => SCAM_LABELS[scamType] ?? 'oszustwo';

// Podsumowanie tygodnia na starcie (dane fikcyjne); zdarzenia na żywo je zwiększają.
export const WEEK_START = { checked: 47, stopped: 2, helper: 6 };

// Polska odmiana po liczbie: forms = [1, 2–4 (bez 12–14), pozostałe], np. „1 pytanie”, „3 pytania”, „5 pytań”,
// „22 pytania”, „12 pytań”.
export function plural(n, [one, few, many]) {
  if (n === 1) return one;
  const tens = n % 100;
  const units = n % 10;
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? few : many;
}

export const FAMILY_COPY = {
  title: 'Telefon Anny',
  appName: 'Bezpieczny Senior',
  // Stan Tarczy pod imieniem mamy: te same słowa co na ekranie aplikacji mamy („Telefon jest chroniony”), pod nimi
  // linia stanu; po zatrzymanym oszustwie (powiadomienie o SMS-ie, linku albo zgłoszeniu) mówi o nim, jak u mamy.
  shieldTitle: 'Telefon jest chroniony',
  protected: 'Sprawdzone przed chwilą',
  shieldStopped: 'Dziś zatrzymano 1 oszustwo',
  btnCallMama: 'Zadzwoń',
  btnRemote: 'Zdalna pomoc',
  btnRemoteSent: 'Prośba wysłana',
  // Czekanie na zgodę mamy: stan neutralny (jeszcze nic się nie udało).
  remoteSent: 'Czekam na zgodę mamy…',
  remoteHint: 'Połączymy się, gdy mama zgodzi się na swoim telefonie.',
  weekTitle: 'Ten tydzień',
  // Formy do plural(): „47 sprawdzonych wiadomości”, „2 zatrzymane oszustwa”, „6 pytań do Pomocnika”. Pod liczbą
  // sprawdzonych wiadomości kropka za każdą (zatrzymane oszustwa na czerwono, na końcu).
  weekChecked: ['sprawdzona wiadomość', 'sprawdzone wiadomości', 'sprawdzonych wiadomości'],
  weekStopped: ['zatrzymane oszustwo', 'zatrzymane oszustwa', 'zatrzymanych oszustw'],
  weekHelper: ['pytanie do Pomocnika', 'pytania do Pomocnika', 'pytań do Pomocnika'],
  noticesTitle: 'Powiadomienia',
  noticesToday: 'Dziś',
  // Pusty stan listy (wiersz w karcie „Dziś”): spokój, nie brak treści; opis mówi, co tu się pojawi.
  noticesEmptyTitle: 'Nic podejrzanego',
  noticesEmpty: 'Damy znać od razu, gdy Tarcza coś zatrzyma albo mama o coś zapyta.',
  privacy: 'Nie widzisz treści wiadomości mamy, tylko rodzaj zdarzenia.',
  justNow: 'teraz',
  // Połączenie: mama dzwoni (po „Zadzwoń do Anny” u seniorki) albo Anna dzwoni do mamy. Nazwa na ekranie zawsze
  // „Mama” (jak w systemowym ekranie połączenia); zmienia się tylko napis pod nią.
  callIncoming: 'Połączenie przychodzące',
  callAfterScam: (label) => `Dzwoni po ostrzeżeniu o podejrzanym SMS-ie (${label})`,
  callConnecting: 'Łączenie…',
  btnAnswer: 'Odbierz',
  btnHangUp: 'Rozłącz',
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Powiadomienie według rodzaju (kind): tytuł (pogrubiony) i opis (szary). label: nazwa rodzaju oszustwa; aiKind:
// rodzaj zdarzenia Anty-AI ('film-fb': film-reklama na tablicy; bez rodzaju ogólnie o reklamie).
export const NOTICE_TITLE = {
  sms: () => 'Podejrzany SMS u mamy',
  link: () => 'Link oszustów zablokowany',
  reported: () => 'Wiadomość zgłoszona',
  antyai: (_, aiKind) => (aiKind === 'film-fb' ? 'Mama pyta o film' : 'Mama pyta o reklamę'),
  photo: () => 'Zdjęcie od mamy',
};

export const NOTICE_TEXT = {
  sms: (label) => `${capitalize(label)}. Ostrzegliśmy mamę.`,
  link: () => 'Mama próbowała otworzyć stronę z SMS-a.',
  reported: () => 'Mama usunęła SMS i zgłosiła go do CERT Polska.',
  antyai: (_, aiKind) => (aiKind === 'film-fb' ? 'Czy film na Facebooku jest prawdziwy?'
    : 'Czy reklama jest prawdziwa?'),
  photo: () => 'Wysłane z pomocą Pomocnika.',
};
