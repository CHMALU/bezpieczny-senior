// Udawane połączenie z Anną: „Łączenie…”, po CONNECT_MS licznik czasu od 00:00, duży czerwony „Rozłącz”.
import { COPY, DAUGHTER } from '../../shared/data.js';
import { button } from '../parts/button.js';

export const surface = 'call';
export const CONNECT_MS = 2000;
const TICK_MS = 250;

const pad = (n) => String(n).padStart(2, '0');

// Tekst pod nazwą po elapsedMs od wejścia na ekran.
export function callStatus(elapsedMs) {
  if (elapsedMs < CONNECT_MS) return COPY.callConnecting;
  const seconds = Math.floor((elapsedMs - CONNECT_MS) / 1000);
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

export function render() {
  return `<section data-screen="call" class="screen call">
  <div class="call__who">
    <span class="call__avatar" aria-hidden="true">${DAUGHTER.name[0]}</span>
    <h1 class="call__name">${DAUGHTER.label}</h1>
    <p class="call__status" data-call-status>${callStatus(0)}</p>
  </div>
  <div class="actions">
    ${button('hang-up', 'hangUp', COPY.btnHangUp, { variant: 'hangup' })}
  </div>
</section>`;
}

// Wywoływane przez app.js po wyrenderowaniu ekranu; zwraca funkcję sprzątającą (wyjście z ekranu).
export function mount(section) {
  const status = section.querySelector('[data-call-status]');
  const started = Date.now();
  const timer = setInterval(() => {
    const text = callStatus(Date.now() - started);
    if (status.textContent !== text) status.textContent = text;
  }, TICK_MS);
  return () => clearInterval(timer);
}
