// Udawane połączenie z Anną jak ekran rozmowy w telefonie: kółko Anny, „Łączenie…”, po CONNECT_MS licznik czasu od
// 00:00; niżej rząd przycisków rozmowy (Głośnik, Wycisz, Klawiatura: tylko ozdoba, aria-hidden, bez akcji) i okrągły
// czerwony „Rozłącz” z podpisem pod spodem (jedyny przycisk ekranu). Wygląd w senior.css.
import { COPY, DAUGHTER } from '../../shared/data.js';
import { icon } from '../parts/icons.js';

export const surface = 'call';
export const CONNECT_MS = 2000;
const TICK_MS = 250;

const pad = (n) => String(n).padStart(2, '0');

// Przyciski rozmowy (ozdoba): [ikona, podpis].
const CONTROLS = [['speaker', COPY.callSpeaker], ['micOff', COPY.callMute], ['dialpad', COPY.callKeypad]];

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
  <div class="call__controls" aria-hidden="true">${CONTROLS.map(([glyph, label]) =>
    `<span class="call__control"><span class="call__circle">${icon(glyph)}</span>${label}</span>`).join('')}</div>
  <div class="call__end">
    <button type="button" class="call__hangup" data-action="hang-up">`
    + `<span class="call__circle">${icon('hangUp')}</span><span>${COPY.btnHangUp}</span></button>
  </div>
</section>`;
}

// Wywoływane przez app.js po wyrenderowaniu ekranu (ekran od góry, licznik czasu); zwraca funkcję sprzątającą.
export function mount(section) {
  window.scrollTo(0, 0); // z przewiniętej do dołu rozmowy
  const status = section.querySelector('[data-call-status]');
  const started = Date.now();
  const timer = setInterval(() => {
    const text = callStatus(Date.now() - started);
    if (status.textContent !== text) status.textContent = text;
  }, TICK_MS);
  return () => clearInterval(timer);
}
