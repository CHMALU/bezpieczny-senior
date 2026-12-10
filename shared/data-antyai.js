// Teksty scenariusza „Tryb Anty-AI: film-reklama na Facebooku” (osobny moduł obok COPY z data.js). Testy biorą je stąd.
// Wszystko fikcyjne i rysowane: osoby, grupa, strona reklamy, „prezenter z telewizji” (bez prawdziwych osób); link
// wymyślony i nigdy nie jest elementem a[href]. Aplikacja z tablicą tylko przypomina Facebooka (bez jego logo w środku).

// Poziomy Trybu Anty-AI (domyślnie „Ostrzegaj”). short: stan na kafelku „Tryb Anty-AI” na ekranie aplikacji.
export const AI_LEVELS = [
  { id: 'off', name: 'Wyłączony', short: 'Wyłączony', text: 'Nie sprawdzamy obrazków ani filmów.' },
  { id: 'warn', name: 'Ostrzegaj', short: 'Ostrzega', text: 'Film widać, ale z ostrzeżeniem i powodami.' },
  { id: 'block', name: 'Blokuj', short: 'Blokuje', text: 'Podejrzana reklama jest zasłonięta. Można ją odsłonić.' },
];

export const AI_DEFAULT_LEVEL = 'warn';

// Tablica w aplikacji społecznościowej (ikona „Facebook” na pulpicie). initials: kółko z inicjałami zamiast zdjęcia.
export const FEED = {
  appName: 'Facebook',
  title: 'Aktualności',
  composer: 'Co słychać, Halino?',
  createStory: 'Utwórz relację',
  stories: [
    { name: 'Krystyna Lis', initials: 'KL' },
    { name: 'Zbigniew Wójcik', initials: 'ZW' },
    { name: 'Teresa Mazur', initials: 'TM' },
    { name: 'Ania Kowalska', initials: 'AK' },
  ],
  like: 'Lubię to!', comment: 'Komentarz', share: 'Udostępnij', sponsored: 'Sponsorowane',
  posts: {
    cake: {
      author: 'Basia Nowak', initials: 'BN', meta: '2 godz.',
      text: 'Upiekłam szarlotkę dla wnuków. Przepis po mojej babci!', likes: '48', comments: '12 komentarzy',
    },
    pumpkin: {
      author: 'Działkowcy z Wrocławia', initials: 'DW', by: 'Zenon Kaczmarek', meta: '5 godz.',
      text: 'Zobaczcie, jaka dynia urosła u sąsiada! Kot pilnuje, żeby nikt nie ukradł.',
      likes: '1,2 tys.', comments: '310 komentarzy',
    },
    ad: {
      author: 'Szybki Zysk 24', initials: 'SZ',
      text: 'Jan Wiśniewski z telewizji zdradza, jak zarabia z domu. Obejrzyj, zanim usuną!',
      presenter: 'Jan Wiśniewski z telewizji',
      captions: ['Zainwestowałem 1 000 zł, a dziś mam 50 000 zł.', 'Bank tego nie chce…',
        'Zapisy tylko dziś!'],
      domain: 'SZYBKI-ZYSK24.TOP', headline: 'Zarabiaj z domu od 1 000 zł', cta: 'Dowiedz się więcej',
      likes: '3,8 tys.', comments: '1,2 tys. komentarzy',
    },
    walk: {
      author: 'Ania Kowalska', initials: 'AK', meta: 'wczoraj',
      text: 'Spacer nad Odrą z Burkiem. Piękna pogoda!', likes: '23', comments: '4 komentarze',
    },
    notice: {
      author: 'Rada Osiedla Krzyki', initials: 'RO', meta: 'wczoraj',
      text: 'W sobotę o 10:00 sprzątanie skweru przy ul. Lipowej. Rękawice i worki zapewniamy. Zapraszamy!',
      likes: '15', comments: '2 komentarze',
    },
  },
};

export const AI_COPY = {
  homeCard: 'Tryb Anty-AI',
  brand: 'Bezpieczny Senior',
  // Miękka etykieta przy obrazku z AI (bez ostrzeżenia); markę Bezpiecznego Seniora niesie tarcza obok napisu.
  soft: 'Może być zrobione przez AI',
  softText: 'Obrazek ma znacznik AI. Nic groźnego, ale nie wszystko w internecie jest prawdziwe.',
  // Nakładka Bezpiecznego Seniora na filmie-reklamie.
  warnTitle: 'Uwaga: ten film może być fałszywy.',
  warnText: 'Prawdopodobnie zrobił go komputer (AI).',
  speech: 'Uwaga. Ten film może być fałszywy. Prawdopodobnie zrobił go komputer. Proszę nie klikać i zapytać rodzinę.',
  btnWhy: 'Dlaczego?',
  whyTitle: 'Dlaczego tak uważamy?',
  reasons: ['W pliku jest znacznik AI.', 'Znana twarz namawia do inwestycji.', 'Strona z reklamy powstała wczoraj.',
    'Głos nie pasuje do ruchu ust.'],
  btnAsk: 'Zapytaj rodzinę',
  asked: 'Zapytanie wysłane do Anny. Odpisze, czy to prawda.',
  btnHide: 'Ukryj reklamę',
  hidden: 'Reklama ukryta przez Bezpiecznego Seniora.',
  // Nazwa Bezpiecznego Seniora jest już w pasku nad tytułem.
  blocked: 'Zablokowana reklama, prawdopodobnie zrobiona przez AI',
  btnShow: 'Pokaż mimo to',
  // Ekran ustawień
  settingsTitle: 'Tryb Anty-AI',
  settingsLead: 'Oznacza obrazki, filmy i nagrania, które mogą być zrobione przez komputer (AI). Nie wykryje wszystkiego.',
  levelsLabel: 'Poziom ochrony',
  passwordTitle: 'Hasło rodzinne: ustawione',
  passwordText: 'Komputer potrafi podrobić głos bliskiej osoby. Gdy ktoś dzwoni i prosi o pieniądze, proszę zapytać '
    + 'o hasło rodzinne. Oszust go nie zna.',
  // Widok demo: przycisk startu (na przycisku krótka nazwa, pełną słyszy czytnik ekranu) i etykiety kroków.
  demoStart: 'Tryb Anty-AI: film na Facebooku', demoStartShort: 'Tryb Anty-AI',
  steps: {
    'ai-pulpit': 'Pulpit', 'ai-feed': 'Facebook', 'ai-soft': 'Obrazek AI (miękka etykieta)',
    'ai-video': 'Film-reklama (ostrzeżenie)', 'ai-why': 'Dlaczego?', 'ai-asked': 'Zapytaj rodzinę',
    'ai-settings': 'Ustawienia',
  },
};
