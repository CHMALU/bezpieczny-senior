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
export const ECON = {
  priceGross: 25,
  netAfterStore: 17.28,
  variableCost: 6,
  margin: 11.28,
  fixedCosts: 22500,
  cac: 60,
  paybackMonths: 5.3,
  churnRate: 0.05,
  supportMinutes: 5,
};

// 22 500 ÷ 11,28 ≈ 1 994,7, czyli 1 995 płacących rodzin.
export const BREAK_EVEN = Math.round(ECON.fixedCosts / ECON.margin);

// Spokój+ 50 zł brutto: 50 ÷ 1,23 × 0,85 ≈ 34,55 zł netto po prowizji.
export const PLUS_NET = 34.55;

// Płacące rodziny na koniec miesiąca i nowe rodziny w miesiącu; rezygnacje = poprzedni stan + nowe − obecny stan
// (ok. 5% stanu z poprzedniego miesiąca).
export const MONTHS = [
  { short: 'gru', full: 'grudzień 2025', families: 59, added: 59 },
  { short: 'sty', full: 'styczeń 2026', families: 206, added: 150 },
  { short: 'lut', full: 'luty 2026', families: 356, added: 160 },
  { short: 'mar', full: 'marzec 2026', families: 507, added: 170 },
  { short: 'kwi', full: 'kwiecień 2026', families: 642, added: 160 },
  { short: 'maj', full: 'maj 2026', families: 760, added: 150 },
  { short: 'cze', full: 'czerwiec 2026', families: 862, added: 140 },
  { short: 'lip', full: 'lipiec 2026', families: 954, added: 135 },
  { short: 'sie', full: 'sierpień 2026', families: 1034, added: 128 },
  { short: 'wrz', full: 'wrzesień 2026', families: 1112, added: 130 },
  { short: 'paź', full: 'październik 2026', families: 1181, added: 125 },
  { short: 'lis', full: 'listopad 2026', families: 1240, added: 118 },
];

export const churned = (i) => (i === 0 ? 0 : MONTHS[i - 1].families + MONTHS[i].added - MONTHS[i].families);

// Pakiety na koniec listopada: płacące Spokój + Spokój+ = 1 240.
export const PACKAGES = [
  { id: 'spokoj', name: 'Spokój', price: '25 zł/mies.', families: 1168, paying: true },
  { id: 'spokoj-plus', name: 'Spokój+', price: '50 zł/mies.', families: 72, paying: true },
  { id: 'pomocnik', name: 'Pomocnik', price: 'bezpłatny', families: 3960, paying: false },
  { id: 'proba', name: 'Okres próbny', price: '30 dni za darmo', families: 164, paying: false },
];
export const SETUP_SERVICE = { name: 'Zdalna konfiguracja', price: '79 zł', count: 23 };

const paying = PACKAGES.filter((p) => p.paying);
export const PAYING = paying.reduce((sum, p) => sum + p.families, 0);
export const MRR = PACKAGES[0].families * ECON.netAfterStore + PACKAGES[1].families * PLUS_NET;

// Zatrzymane oszustwa według rodzaju: dziś (do 11:40) i w ostatnich 7 dniach.
export const FRAUD_TYPES = [
  { name: 'Dopłata do paczki (SMS)', today: 23, week: 168 },
  { name: '„Na wnuczka” i „na policjanta”', today: 4, week: 31 },
  { name: 'Fałszywy bank i AnyDesk', today: 9, week: 72 },
  { name: 'Reklamy z AI (deepfake)', today: 14, week: 117 },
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

// Zgłoszenia i reklamacje: odpowiedź w 2 dni robocze (10.12.2026 to czwartek, więc zgłoszenie z dziś ma termin
// w poniedziałek 14.12).
export const TICKETS = [
  { id: 'ZG-1046', kind: 'Odstąpienie od umowy', subject: 'Rezygnacja w ciągu 14 dni', family: 'Sikorscy',
    received: '10.12, 09:20', due: '14.12 (pon.)', status: 'new' },
  { id: 'ZG-1045', kind: 'Fałszywy alarm', subject: 'Zablokowany link do e-recepty', family: 'Wróblewscy',
    received: '10.12, 08:05', due: '14.12 (pon.)', status: 'new' },
  { id: 'ZG-1044', kind: 'Reklamacja', subject: 'Podwójna opłata za grudzień', family: 'Kaczmarkowie',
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

// Jakość (listopad, w nawiasie październik).
export const QUALITY = [
  { value: '86%', label: 'zadań Pomocnika skończonych bez pomocy człowieka', trend: 'październik: 83%' },
  { value: '1,8', label: 'fałszywego alarmu na 100 użytkowników tygodniowo', trend: 'październik: 2,4' },
  { value: '3 min', label: 'mediana od pytania do rozwiązania w Pomocniku', trend: 'czat i mail: 5 godz. 20 min' },
  { value: '97%', label: 'zgłoszeń i reklamacji rozwiązanych w 2 dni robocze', trend: 'październik: 95%' },
];

// Lista klientów: fikcyjne rodziny (opiekun płaci, senior korzysta z aplikacji).
export const CLIENT_STATUS = {
  active: { label: 'Aktywna', tone: 'ok' },
  trial: { label: 'Okres próbny', tone: 'neutral' },
  overdue: { label: 'Zaległa płatność', tone: 'warn' },
  cancelled: { label: 'Rezygnacja', tone: 'muted' },
};

export const CLIENTS = [
  { family: 'Zielińscy', carer: 'Marta (córka)', senior: 'Krystyna, 74', pkg: 'spokoj', status: 'active', since: '03.2026', stopped: 6 },
  { family: 'Malinowscy', carer: 'Piotr (syn)', senior: 'Józef, 79', pkg: 'spokoj-plus', status: 'active', since: '01.2026', stopped: 3 },
  { family: 'Kaczmarkowie', carer: 'Ewa (córka)', senior: 'Teresa, 71', pkg: 'spokoj', status: 'overdue', since: '05.2026', stopped: 2 },
  { family: 'Wróblewscy', carer: 'Tomasz (syn)', senior: 'Zofia, 82', pkg: 'spokoj', status: 'active', since: '02.2026', stopped: 9 },
  { family: 'Sikorscy', carer: 'Agnieszka (córka)', senior: 'Stanisław, 77', pkg: 'spokoj', status: 'cancelled', since: '11.2026', stopped: 0 },
  { family: 'Pawlakowie', carer: 'Kamil (wnuk)', senior: 'Danuta, 69', pkg: 'pomocnik', status: 'active', since: '08.2026', stopped: 1 },
  { family: 'Michalscy', carer: 'Joanna (córka)', senior: 'Barbara, 75', pkg: 'spokoj', status: 'trial', since: '11.2026', stopped: 2 },
  { family: 'Jasińscy', carer: 'Robert (syn)', senior: 'Henryk, 80', pkg: 'spokoj-plus', status: 'active', since: '04.2026', stopped: 5 },
  { family: 'Krawczykowie', carer: 'Monika (córka)', senior: 'Irena, 73', pkg: 'spokoj', status: 'active', since: '06.2026', stopped: 4 },
  { family: 'Dudowie', carer: 'Łukasz (syn)', senior: 'Wiesława, 78', pkg: 'pomocnik', status: 'active', since: '09.2026', stopped: 0 },
  { family: 'Ostrowscy', carer: 'Katarzyna (córka)', senior: 'Jerzy, 72', pkg: 'spokoj', status: 'trial', since: '12.2026', stopped: 1 },
  { family: 'Baranowie', carer: 'Paweł (syn)', senior: 'Leokadia, 76', pkg: 'spokoj', status: 'active', since: '12.2025', stopped: 7 },
  { family: 'Górscy', carer: 'Magdalena (córka)', senior: 'Ryszard, 81', pkg: 'spokoj', status: 'overdue', since: '07.2026', stopped: 3 },
  { family: 'Rutkowscy', carer: 'Natalia (wnuczka)', senior: 'Genowefa, 85', pkg: 'spokoj-plus', status: 'trial', since: '11.2026', stopped: 2 },
  { family: 'Sadowscy', carer: 'Michał (syn)', senior: 'Elżbieta, 70', pkg: 'pomocnik', status: 'cancelled', since: '10.2026', stopped: 0 },
  { family: 'Czerwińscy', carer: 'Beata (córka)', senior: 'Marianna, 83', pkg: 'spokoj', status: 'active', since: '02.2026', stopped: 8 },
];
