// Teksty zdalnej pomocy (shared/remote.js): po stronie seniorki („Pani”) i Anny. Testy biorą teksty stąd.

export const REMOTE_COPY = {
  // Telefon seniorki: zgoda (za każdym razem), pasek w trakcie sesji, znacznik dotknięcia Anny.
  consentTitle: 'Zdalna pomoc',
  // Łączy się tylko rodzina sparowana przy konfiguracji (docs/zdalna-pomoc.md w repo przedmiotu).
  consentWho: 'Anna (córka) – połączona przy konfiguracji',
  consentText: 'Anna chce zobaczyć Pani ekran, żeby pomóc. Będzie widziała wszystko, co jest na ekranie, '
    + 'i może dotykać za Panią. Zgadza się Pani?',
  consentNote: 'Najdłużej 15 minut. Pomoc zakończy Pani w każdej chwili przyciskiem „Zakończ” na górze ekranu.',
  btnAgree: 'Zgadzam się',
  btnNotNow: 'Nie teraz',
  strip: 'Anna widzi Pani ekran',
  // Odliczanie pod napisem paska (shared/remote.js, minutesLeft), z odmianą: 15 minut, 4 minuty, 1 minuta.
  stripLeft: (min) => {
    if (min === 1) return 'Została 1 minuta';
    const few = min % 10 >= 2 && min % 10 <= 4 && (min % 100 < 12 || min % 100 > 14);
    return few ? `Zostały ${min} minuty` : `Zostało ${min} minut`;
  },
  btnEnd: 'Zakończ',
  marker: 'Anna dotyka',

  // Telefon Anny: odpowiedź mamy i ekran podglądu.
  declined: 'Mama nie zgodziła się teraz.',
  declinedHint: 'Możesz zapytać później albo zadzwonić.',
  ended: 'Zdalna pomoc zakończona.',
  title: 'Ekran mamy',
  live: 'Na żywo',
  hint: 'Dotknij ekranu mamy, żeby nacisnąć coś za nią. Mama widzi każde dotknięcie.',
  banks: 'Aplikacje banków są zasłonięte i nie da się w nich klikać.',
  waiting: 'Łączenie z ekranem mamy…',
  btnEndHelp: 'Zakończ pomoc',
};
