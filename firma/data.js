// Panel firmy (back-office): wyłącznie dane fikcyjne. Ekonomika zgodna z docs/co_wiemy.md (sekcja „Ekonomika”,
// wszystko netto, miesięcznie, pakiet Spokój); jakość według „Jakość mierzymy”. Teksty stałe panelu też tutaj.

export const FIRMA_COPY = {
  title: 'Panel firmy · Bezpieczny Senior',
  brand: 'Bezpieczny Senior',
  heading: 'Panel firmy',
  asOf: 'Stan na 10 grudnia 2026, 11:40',
  fictional: 'Dane fikcyjne',
  navLabel: 'Sekcje panelu',
  footer: 'Prototyp edukacyjny na zajęcia, niezwiązany z InPost ani Meta. Wszystkie dane w panelu są fikcyjne.',
};

// Ekonomika pakietu Spokój (co_wiemy.md): 25 zł brutto = 20,33 zł netto, po prowizji Google Play 15% zostaje 17,28 zł.
// Marketing 5 000 zł/mies. jest częścią kosztów stałych.
export const ECON = {
  priceGross: 25,
  netAfterStore: 17.28,
  variableCost: 6,
  margin: 11.28,
  fixedCosts: 22500,
  marketing: 5000,
  supportMinutes: 5,
};

// Plan z biznesplanu (co_wiemy.md: „Ekonomika” i „Pierwszy rok”), z którym panel porównuje wykonanie.
export const PLAN = {
  cac: 60,
  paybackMonths: 5.3,
  churnRate: 0.05,
  firstYearFamilies: 1000,
};

// 22 500 ÷ 11,28 ≈ 1 994,7, czyli 1 995 płacących rodzin.
export const BREAK_EVEN = Math.round(ECON.fixedCosts / ECON.margin);

// Spokój+ 50 zł brutto: 50 ÷ 1,23 × 0,85 ≈ 34,55 zł netto po prowizji.
export const PLUS_NET = 34.55;

// Płacące rodziny na koniec miesiąca i nowe rodziny w miesiącu; rezygnacje = poprzedni stan + nowe − obecny stan.
// Rezygnacje wahają się od 7,3% (luty) do 4,6% (listopad); plan zakłada 5%. Pierwszy rok to grudzień–listopad.
export const MONTHS = [
  { short: 'gru', full: 'grudzień 2025', families: 59, added: 59 },
  { short: 'sty', full: 'styczeń 2026', families: 206, added: 151 },
  { short: 'lut', full: 'luty 2026', families: 356, added: 165 },
  { short: 'mar', full: 'marzec 2026', families: 507, added: 173 },
  { short: 'kwi', full: 'kwiecień 2026', families: 642, added: 164 },
  { short: 'maj', full: 'maj 2026', families: 760, added: 157 },
  { short: 'cze', full: 'czerwiec 2026', families: 862, added: 143 },
  { short: 'lip', full: 'lipiec 2026', families: 954, added: 140 },
  { short: 'sie', full: 'sierpień 2026', families: 1034, added: 129 },
  { short: 'wrz', full: 'wrzesień 2026', families: 1112, added: 128 },
  { short: 'paź', full: 'październik 2026', families: 1181, added: 127 },
  { short: 'lis', full: 'listopad 2026', families: 1240, added: 113 },
];

export const churned = (i) => (i === 0 ? 0 : MONTHS[i - 1].families + MONTHS[i].added - MONTHS[i].families);

// Pakiety na koniec listopada: płacące Spokój + Spokój+ = 1 240; net = przychód netto na rodzinę po prowizji.
export const PACKAGES = [
  { id: 'spokoj', name: 'Spokój', price: '25 zł/mies.', families: 1168, paying: true, net: ECON.netAfterStore },
  { id: 'spokoj-plus', name: 'Spokój+', price: '50 zł/mies.', families: 72, paying: true, net: PLUS_NET },
  { id: 'pomocnik', name: 'Pomocnik', price: 'bezpłatny', families: 3960, paying: false, net: 0 },
  { id: 'proba', name: 'Okres próbny', price: '30 dni za darmo', families: 164, paying: false, net: 0 },
];
export const SETUP_SERVICE = { name: 'Zdalna konfiguracja', price: '79 zł', count: 23 };

const paying = PACKAGES.filter((p) => p.paying);
export const PAYING = paying.reduce((sum, p) => sum + p.families, 0);
// Wszystkie rodziny w usłudze (płacące, bezpłatne i w okresie próbnym): 5 364.
export const ALL_FAMILIES = PACKAGES.reduce((sum, p) => sum + p.families, 0);
// Spokój 20 183,04 + Spokój+ 2 487,60 = 22 670,64 zł.
export const MRR = PACKAGES.reduce((sum, p) => sum + p.families * p.net, 0);

// Zatrzymane oszustwa według rodzaju: dziś (do 11:40) i w ostatnich 7 dniach. 388 w tygodniu to ok. 55 na dobę,
// głównie w dzień, więc do 11:40 ok. 23. Na 1 404 chronione telefony to ok. 1,2 na telefon w 30 dni.
export const FRAUD_TYPES = [
  { name: 'Dopłata do paczki (SMS)', today: 10, week: 168 },
  { name: '„Na wnuczka” i „na policjanta”', today: 2, week: 31 },
  { name: 'Fałszywy bank i AnyDesk', today: 4, week: 72 },
  { name: 'Reklamy z AI (deepfake)', today: 7, week: 117 },
];

// Ostatnio dodane domeny z listy ostrzeżeń (tekst, nigdy link).
export const DOMAINS = [
  { domain: 'inpost-doplata.top', kind: 'Dopłata do paczki', added: 'dziś, 10:31', source: 'Zgłoszenie z aplikacji (3 rodziny)' },
  { domain: 'paczka-oplata-24.top', kind: 'Dopłata do paczki', added: 'dziś, 09:12', source: 'Automatyczne wykrycie' },
  { domain: 'zarabiaj-z-ai-dzis.site', kind: 'Reklama z AI', added: 'dziś, 07:48', source: 'Tryb Anty-AI' },
  { domain: 'weryfikacja-konta-pl.xyz', kind: 'Fałszywy bank', added: 'wczoraj, 18:05', source: 'Lista publiczna' },
  { domain: 'pomoc-zdalna-konto.online', kind: 'Fałszywy bank i AnyDesk', added: 'wczoraj, 14:40', source: 'Zgłoszenie rodziny' },
  { domain: 'odbierz-przesylke-teraz.icu', kind: 'Dopłata do paczki', added: '8 grudnia, 21:17', source: 'Automatyczne wykrycie' },
];

// Zgłoszenia i reklamacje, SLA: odpowiedź w 2 dni robocze (10.12.2026 to czwartek, więc zgłoszenie z dziś ma termin
// w poniedziałek 14.12).
export const TICKETS = [
  { id: 'ZG-1046', kind: 'Odstąpienie od umowy', subject: 'Rezygnacja w ciągu 14 dni', family: 'Sikorscy',
    received: '10.12, 09:20', due: '14.12 (pon.)', status: 'new' },
  { id: 'ZG-1045', kind: 'Fałszywy alarm', subject: 'Zablokowany link do e-recepty', family: 'Wróblewscy',
    received: '10.12, 08:05', due: '14.12 (pon.)', status: 'new' },
  { id: 'ZG-1044', kind: 'Reklamacja', subject: 'Nieudane obciążenie karty za grudzień', family: 'Kaczmarkowie',
    received: '9.12, 16:42', due: '11.12 (pt.)', status: 'waiting' },
  { id: 'ZG-1043', kind: 'Pytanie', subject: 'Jak dodać drugą osobę do alertów?', family: 'Malinowscy',
    received: '9.12, 11:03', due: '11.12 (pt.)', status: 'progress' },
  { id: 'ZG-1042', kind: 'Fałszywy alarm', subject: 'Ostrzeżenie przy SMS-ie z przychodni', family: 'Zielińscy',
    received: '8.12, 14:20', due: '10.12 (dziś)', status: 'today' },
  { id: 'ZG-1041', kind: 'Pytanie', subject: 'Pomocnik: wysyłanie zdjęcia w komunikatorze', family: 'Pawlakowie',
    received: '7.12, 10:15', due: '9.12 (śr.)', status: 'done' },
];

export const TICKET_STATUS = {
  new: { label: 'Nowe', tone: 'neutral' },
  progress: { label: 'W toku', tone: 'neutral' },
  waiting: { label: 'Czeka na Google Play', tone: 'neutral' },
  today: { label: 'Termin dziś', tone: 'warn' },
  done: { label: 'Rozwiązane w terminie', tone: 'ok' },
};

// Jakość (listopad, w nawiasie październik). id pozwala pokazać wybrane mierniki w pasku przeglądu.
export const QUALITY = [
  { id: 'helper', value: '86%', label: 'zadań Pomocnika skończonych bez pomocy człowieka', trend: 'październik: 83%' },
  { id: 'alarms', value: '1,8', label: 'fałszywego alarmu na 100 użytkowników tygodniowo', trend: 'październik: 2,4' },
  { id: 'time', value: '3 min', label: 'mediana od pytania do rozwiązania w Pomocniku', trend: 'czat i mail: 5 godz. 20 min' },
  { id: 'sla', value: '97%', label: 'zgłoszeń i reklamacji rozwiązanych w SLA (2 dni robocze)', trend: 'październik: 95%' },
];

// Lista klientów: fikcyjne rodziny (opiekun płaci, senior korzysta z aplikacji). Stan zwykły (Aktywna) bez koloru.
export const CLIENT_STATUS = {
  active: { label: 'Aktywna', tone: null },
  trial: { label: 'Okres próbny', tone: 'neutral' },
  overdue: { label: 'Zaległa płatność', tone: 'warn' },
  cancelled: { label: 'Rezygnacja', tone: 'muted' },
};

// stopped: zatrzymane oszustwa w 30 dni (średnio ok. 1,2 na telefon); null w Pomocniku, który nie ma Tarczy.
export const CLIENTS = [
  { family: 'Zielińscy', carer: 'Marta (córka)', senior: 'Krystyna, 74', pkg: 'spokoj', status: 'active', since: '03.2026', stopped: 2 },
  { family: 'Malinowscy', carer: 'Piotr (syn)', senior: 'Józef, 79', pkg: 'spokoj-plus', status: 'active', since: '01.2026', stopped: 1 },
  { family: 'Kaczmarkowie', carer: 'Ewa (córka)', senior: 'Teresa, 71', pkg: 'spokoj', status: 'overdue', since: '05.2026', stopped: 0 },
  { family: 'Wróblewscy', carer: 'Tomasz (syn)', senior: 'Zofia, 82', pkg: 'spokoj', status: 'active', since: '02.2026', stopped: 4 },
  { family: 'Sikorscy', carer: 'Agnieszka (córka)', senior: 'Stanisław, 77', pkg: 'spokoj', status: 'cancelled', since: '11.2026', stopped: 0 },
  { family: 'Pawlakowie', carer: 'Kamil (wnuk)', senior: 'Danuta, 69', pkg: 'pomocnik', status: 'active', since: '08.2026', stopped: null },
  { family: 'Michalscy', carer: 'Joanna (córka)', senior: 'Barbara, 75', pkg: 'spokoj', status: 'trial', since: '11.2026', stopped: 1 },
  { family: 'Jasińscy', carer: 'Robert (syn)', senior: 'Henryk, 80', pkg: 'spokoj-plus', status: 'active', since: '04.2026', stopped: 3 },
  { family: 'Krawczykowie', carer: 'Monika (córka)', senior: 'Irena, 73', pkg: 'spokoj', status: 'active', since: '06.2026', stopped: 1 },
  { family: 'Dudowie', carer: 'Łukasz (syn)', senior: 'Wiesława, 78', pkg: 'pomocnik', status: 'active', since: '09.2026', stopped: null },
  { family: 'Ostrowscy', carer: 'Katarzyna (córka)', senior: 'Jerzy, 72', pkg: 'spokoj', status: 'trial', since: '12.2026', stopped: 0 },
  { family: 'Baranowie', carer: 'Paweł (syn)', senior: 'Leokadia, 76', pkg: 'spokoj', status: 'active', since: '12.2025', stopped: 2 },
  { family: 'Górscy', carer: 'Magdalena (córka)', senior: 'Ryszard, 81', pkg: 'spokoj', status: 'overdue', since: '07.2026', stopped: 1 },
  { family: 'Rutkowscy', carer: 'Natalia (wnuczka)', senior: 'Genowefa, 85', pkg: 'spokoj-plus', status: 'trial', since: '11.2026', stopped: 1 },
  { family: 'Sadowscy', carer: 'Michał (syn)', senior: 'Elżbieta, 70', pkg: 'pomocnik', status: 'cancelled', since: '10.2026', stopped: null },
  { family: 'Czerwińscy', carer: 'Beata (córka)', senior: 'Marianna, 83', pkg: 'spokoj', status: 'active', since: '02.2026', stopped: 0 },
];
