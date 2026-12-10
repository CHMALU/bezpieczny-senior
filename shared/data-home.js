// Teksty ekranu aplikacji (senior/screens/home.js) obok COPY z data.js. Testy biorą je stąd.
// Liczby i wpisy „Ostatnio” są wymyślone (prototyp niczego nie sprawdza naprawdę); wpisy z dzisiaj wynikają ze stanu
// scenariuszy (SMS, Tryb Anty-AI, Pomocnik).

// „1 nowa”, „2 nowe”, „5 nowych” (licznik nieprzeczytanych na kafelku Wiadomości).
const nowe = (n) => {
  if (n === 1) return '1 nowa';
  const lastTwo = n % 100;
  return n % 10 >= 2 && n % 10 <= 4 && (lastTwo < 12 || lastTwo > 14) ? `${n} nowe` : `${n} nowych`;
};

export const HOME_COPY = {
  // „Pomóż mi” (Pomocnik): podpis pod nazwą przycisku.
  helpSub: 'Pokażę, gdzie dotknąć.',
  // Kafelki ochrony: Wiadomości (lista) i Tryb Anty-AI (ustawienia; stan to AI_LEVELS[].short z data-antyai.js).
  protectionTitle: 'Ochrona',
  messagesChecked: 'Sprawdzone',
  messagesNew: nowe,
  // Rodzina: Anna z „Zadzwoń” w wierszu i to, co rodzina robi w aplikacji (moduł Rodzina, zdalna pomoc za zgodą,
  // hasło rodzinne z ustawień Trybu Anty-AI).
  familyTitle: 'Moja rodzina',
  relation: 'córka',
  familyFeatures: {
    alerts: 'Dostaje powiadomienia o oszustwach',
    remote: 'Pomaga zdalnie tylko za Pani zgodą',
    password: 'Hasło rodzinne: ustawione',
  },
  // Ostatnio: najnowsze na górze, najwyżej trzy wpisy (dzisiejsze ze stanu, reszta stała).
  recentTitle: 'Ostatnio',
  now: 'Teraz', today: 'Dziś',
  recent: {
    smsNew: 'Podejrzany SMS o dopłacie do paczki. Proszę nie otwierać linku.',
    smsStopped: 'Zatrzymany fałszywy SMS o dopłacie do paczki.',
    smsReported: 'Fałszywy SMS o dopłacie do paczki usunięty i zgłoszony do CERT Polska.',
    aiFlagged: 'Tryb Anty-AI oznaczył podejrzaną reklamę w grupie „Sąsiedzi z osiedla”.',
    // label: podpis zdjęcia z PHOTOS (data.js), np. „Kwiaty z działki”.
    photoSent: (label) => `Wysłano Annie zdjęcie: ${label[0].toLowerCase()}${label.slice(1)}.`,
  },
  recentEarlier: [
    { when: 'Wczoraj', text: 'Sprawdzono 15 wiadomości. Wszystkie były bezpieczne.' },
    { when: '3 dni temu', text: 'Sprawdzono stronę apteki. Jest bezpieczna.' },
  ],
};
