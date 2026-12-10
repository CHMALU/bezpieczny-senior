// Teksty scenariusza „Tryb Anty-AI: reklama z celebrytą” (osobny moduł obok COPY z data.js). Testy biorą je stąd.
// Wszystko fikcyjne: „prezenter z telewizji” jest wymyślony i rysowany (bez prawdziwej osoby), grupa i sąsiadka też;
// link wymyślony i nigdy nie jest elementem a[href].

// Poziomy Trybu Anty-AI (domyślnie „Ostrzegaj”). short: na karcie ekranu aplikacji („Tryb Anty-AI: ostrzegaj”).
export const AI_LEVELS = [
  { id: 'off', name: 'Wyłączony', short: 'wyłączony', text: 'Nie sprawdzamy obrazków ani filmów.' },
  { id: 'warn', name: 'Ostrzegaj', short: 'ostrzegaj', text: 'Obrazek widać, ale z ostrzeżeniem i powodami.' },
  { id: 'block', name: 'Blokuj', short: 'blokuj', text: 'Podejrzany obrazek jest zasłonięty. Można go odsłonić.' },
];

export const AI_DEFAULT_LEVEL = 'warn';

// Wiadomość w grupie WhatsApp z przekazanym obrazkiem-reklamą.
export const AI_MESSAGE = {
  id: 'sasiedzi', group: 'Sąsiedzi z osiedla', source: 'WhatsApp', time: 'teraz',
  author: 'Basia (sąsiadka)', intro: 'Zobaczcie, ten z telewizji poleca!',
  presenter: 'Jan Wiśniewski z telewizji',
  headline: 'Zarabiam 5\u00A0000 zł tygodniowo.', // twarda spacja: „5 000” w jednej linii
  cta: 'Sprawdź, zanim usuną!',
  link: 'szybki-zysk24.top/jan',
  preview: 'Basia: Zobaczcie, ten z telewizji poleca!',
};

export const AI_COPY = {
  homeCard: 'Tryb Anty-AI',
  tag: 'Może być nieprawdziwe',
  bar: 'Tryb Anty-AI: to może być nieprawdziwe, zrobione przez komputer',
  whyTitle: 'Dlaczego?',
  // Powody krótko (po jednej linii na 390 px): znacznik AI w danych pliku, twarz znanej osoby w reklamie pieniędzy,
  // strona z linku założona wczoraj.
  reasons: ['Obrazek ma znacznik AI.', 'Znana twarz reklamuje zarobek.', 'Strona z linku powstała wczoraj.'],
  btnAsk: 'Zapytaj rodzinę',
  asked: 'Zapytanie wysłane do Anny. Odpisze, czy to prawda.',
  btnDelete: 'Usuń',
  deleted: 'Wiadomość usunięta.',
  blocked: 'Zablokowane: prawdopodobnie zrobione przez komputer',
  btnShow: 'Pokaż mimo to',
  // Ekran ustawień
  settingsTitle: 'Tryb Anty-AI',
  settingsLead: 'Oznacza obrazki, filmy i nagrania, które mogą być zrobione przez komputer (AI). Nie wykryje wszystkiego.',
  levelsLabel: 'Poziom ochrony',
  passwordTitle: 'Hasło rodzinne: ustawione',
  passwordText: 'Komputer potrafi podrobić głos bliskiej osoby. Gdy ktoś dzwoni i prosi o pieniądze, proszę zapytać '
    + 'o hasło rodzinne. Oszust go nie zna.',
  // Widok demo: przycisk startu z klawiszem (kbd w przycisku) i etykiety kroków (kolejność jak AI_STEPS).
  // Na przycisku widać krótką nazwę, pełną słyszy czytnik ekranu (w panelu brak miejsca).
  demoStart: 'Tryb Anty-AI: reklama z celebrytą', demoStartShort: 'Tryb Anty-AI',
  demoKey: { keys: ['3'], label: 'Anty-AI' },
  steps: {
    'ai-new': 'Nowa wiadomość WhatsApp', 'ai-inbox': 'Lista wiadomości', 'ai-warn': 'Oznaczenie Anty-AI',
    'ai-asked': 'Zapytanie do Anny', 'ai-settings': 'Ustawienia Anty-AI', 'ai-level': 'Poziom „Blokuj”',
    'ai-blocked': 'Obrazek zasłonięty', 'ai-deleted': 'Wiadomość usunięta',
  },
};
