// Udawany pasek stanu Androida: godzina po lewej, zasięg, Wi-Fi i bateria po prawej.
import { icon } from './icons.js';

export const CLOCK_REFRESH_MS = 15_000;

export function formatClock(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function renderStatusBar(now) {
  const time = formatClock(now);
  return `<div data-statusbar class="statusbar">`
    + `<time data-clock datetime="${time}">${time}</time>`
    + `<span class="statusbar__icons">${icon('signal')}${icon('wifi')}${icon('battery')}</span>`
    + '</div>';
}

export function updateClock(clock, now) {
  const time = formatClock(now);
  if (clock.textContent === time) return;
  clock.textContent = time;
  clock.dateTime = time;
}

// Przytrzymanie elementu (ukryty reset na zegarze): callback po ms trzymania, jeszcze przed puszczeniem, więc od razu
// widać, że można puścić. Wcześniejsze puszczenie przerywa odliczanie: pointerup łapiemy w całym dokumencie (mysz mogła
// zjechać z zegara), pointercancel na zegarze (np. gest systemu od górnej krawędzi ekranu). Gest przytrzymania
// przeglądarki (menu, zaznaczanie) przerwałby dotyk, więc menu jest zablokowane, a zaznaczanie wyłącza senior.css.
export function onLongPress(element, ms, callback, doc = document) {
  let timer = null;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
  };
  element.addEventListener('pointerdown', () => {
    stop();
    timer = setTimeout(() => {
      timer = null;
      callback();
    }, ms);
  });
  element.addEventListener('pointercancel', stop);
  doc.addEventListener('pointerup', stop, true);
  element.addEventListener('contextmenu', (event) => event.preventDefault());
}
