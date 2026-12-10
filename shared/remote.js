// Zdalna pomoc: Anna (rodzina/) prosi, mama zgadza się na swoim telefonie, potem Anna widzi jej ekran i może dotykać
// za nią. Tu tylko czysta logika wspólna dla obu telefonów (bez DOM-u, test w Node): nazwy zdarzeń magistrali, przejścia
// sesji po stronie seniorki i przeliczenie punktu z podglądu na ekran seniorki. Widok: senior/parts/remote.js
// (zgoda, pasek „Anna widzi Pani ekran”, znacznik dotknięcia) i rodzina/mirror.js (podgląd ekranu u Anny).
//
// Zasady bezpieczeństwa (widoczne w interfejsie): zgoda za każdym razem; pasek z „Zakończ” zawsze na ekranie seniorki;
// koniec z jednej strony kończy po obu; „Od nowa” (EV.RESET) kończy sesję. Ramka (FRAME) niesie HTML ekranu seniorki,
// więc idzie tylko w trakcie sesji, na którą mama się zgodziła.

export const REMOTE_EV = {
  REQUEST: 'remote.request', // Anna → seniorka: prośba o zgodę
  ANSWER: 'remote.answer', // seniorka → Anna: { accepted }
  END: 'remote.end', // obie strony: { by: 'senior' | 'anna' }
  // seniorka → Anna: { html, width, height, scrollX, scrollY, scrolls }; scrolls: przewinięcie pojemników, które
  // przewijają się same (np. tablica), [{ top, left }] w kolejności REMOTE_SCROLLERS w HTML.
  FRAME: 'remote.frame',
  TAP: 'remote.tap', // Anna → seniorka: { x, y } w pikselach CSS okna seniorki
};

// Seniorka: idle → consent (prośba) → active (zgoda) albo idle (odmowa); koniec i reset zawsze do idle.
const SENIOR = {
  idle: { request: 'consent' },
  consent: { accept: 'active', decline: 'idle', end: 'idle', reset: 'idle' },
  active: { end: 'idle', reset: 'idle' },
};

export const seniorStep = (phase, input) => SENIOR[phase]?.[input] ?? phase;

// Czas, przez który seniorka widzi znacznik „Anna dotyka”, zanim dotknięcie zadziała.
export const TAP_MARK_MS = 600;
// Ramki: najwyżej jedna na FRAME_MS po zmianie ekranu, a co POLL_MS sprawdzenie, czy coś się zmieniło (przewinięcie).
export const FRAME_MS = 120;
export const POLL_MS = 500;
// Pojemniki ekranu seniorki, które przewijają się same (nie okno): ich przewinięcie idzie w ramce do podglądu u Anny.
export const REMOTE_SCROLLERS = '[data-feed-scroll]';
// Sesja trwa najwyżej tyle minut (karta zgody to obiecuje); pasek u seniorki odlicza, ile zostało.
export const REMOTE_LIMIT_MIN = 15;

// Pełne minuty do końca sesji (zaokrąglone w górę, od REMOTE_LIMIT_MIN do 0) po elapsedMs od zgody.
export const minutesLeft = (elapsedMs) =>
  Math.max(0, Math.min(REMOTE_LIMIT_MIN, Math.ceil(REMOTE_LIMIT_MIN - elapsedMs / 60_000)));

// Skala podglądu: cały ekran seniorki (frame: szerokość i wysokość okna) w pudełku (box), nie większa niż 1.
export function fitScale(frame, box) {
  if (!frame?.width || !frame?.height || !box?.width || !box?.height) return 1;
  return Math.min(1, box.width / frame.width, box.height / frame.height);
}

// Punkt dotknięcia na podglądzie (clientX/Y względem okna Anny, rect: prostokąt podglądu) → piksele okna seniorki.
export function toSeniorPoint(clientX, clientY, rect, scale) {
  return { x: Math.round((clientX - rect.left) / scale), y: Math.round((clientY - rect.top) / scale) };
}
