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
