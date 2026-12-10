// Pulpit telefonu: zrzut ekranu prawdziwego telefonu (One UI) z naszymi ikonami wkomponowanymi w zrzut, jak
// po zainstalowaniu aplikacji. Zrzut jest tłem korzenia aplikacji (senior.css, surface 'wallpaper'), więc zostaje też
// pod ekranem, który rośnie z ikony. Ten ekran to przezroczysta warstwa o wymiarach zrzutu (kontener [data-pulpit]);
// elementy leżą w pikselach zrzutu 1080×2340 (senior.css). Reszta ikon ze zrzutu to obraz: dotknięcie nic nie robi.
// - „Bezpieczny Senior” w wolnym miejscu pierwszego rzędu, bez pulsu: SMS przychodzi sam jako powiadomienie na
//   pulpicie (parts/banner.js), zanim senior wejdzie do aplikacji.
// - „Facebook” (Tryb Anty-AI) w wolnym miejscu drugiego rzędu: otwiera tablicę z filmem-reklamą (screens/feed.js).
// - „Wiadomości” w doku, w miejscu systemowych Wiadomości: nasza aplikacja łączy SMS i WhatsAppa. Licznik
//   nieprzeczytanych jak systemowy przy Messengerze na zrzucie.
// - Żywy zegar z datą (po polsku, jak na polskim Samsungu) w miejscu zamalowanego zegara widżetu.
// - Podpisy ikon ze zrzutu i opis pogody po polsku: angielskie są zamazane na zrzucie (scripts/pulpit-bez-podpisow.py),
//   polskie leżą w tym samym miejscu tą samą czcionką co podpisy naszych ikon (ozdoba, aria-hidden).
// - „Pokaż jeszcze raz” (env.showAgain, telefon z sali po zakończeniu) nad dokiem, żeby nie zasłaniał „Wiadomości”.
import { COPY, PULPIT } from '../../shared/data.js';
import { pulpitAppIcon, pulpitMessagesIcon } from '../parts/icons.js';
import { pillButton } from '../parts/button.js';
import { formatClock, updateClock } from '../parts/statusbar.js';
import { feedAppIcon } from '../parts/feed-art.js';
import { FEED } from '../../shared/data-antyai.js';

// Tło korzenia aplikacji: zrzut pulpitu, pasek stanu na nim biały.
export const surface = 'wallpaper';

// „śr., 9 grudnia”
export function formatDate(date) {
  return date.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'long' });
}

// Podpisy ikon ze zrzutu (wiersz 1–4, kolumna 0–3 siatki pulpitu) i opis pogody w widżecie.
const pulpitTexts = () => PULPIT.labels.map(([row, col, label]) =>
  `<span class="pulpit__label" style="--row: ${row}; --col: ${col}">${label}</span>`).join('')
  + `<span class="pulpit__weather">${PULPIT.weather.map((line) => `<span>${line}</span>`).join('')}</span>`;

// Czytnik ekranu słyszy „Wiadomości 1 nieprzeczytana”.
const unreadBadge = (state) => (state.sms === 'unread'
  ? `<span class="os-badge" data-badge>1<span class="visually-hidden"> ${COPY.unread}</span></span>`
  : '');

export function render(state, env) {
  const time = formatClock(env.now);
  const again = env.showAgain
    ? `<div class="pulpit__again">${pillButton('show-again', 'replay', COPY.showAgain)}</div>`
    : '';
  return `<section data-screen="launcher" class="screen launcher">
  <div class="pulpit" data-pulpit>
    <div class="pulpit__texts" aria-hidden="true">${pulpitTexts()}</div>
    <div class="pulpit__clock" data-clock-widget>
      <p class="pulpit__date" data-widget-date>${formatDate(env.now)}</p>
      <time class="pulpit__time" data-widget-time datetime="${time}">${time}</time>
    </div>
    <button type="button" class="app-icon pulpit__app" data-action="open-app">`
    + `<span class="app-icon__tile">${pulpitAppIcon()}</span>`
    + `<span class="app-icon__label">${COPY.appName}</span></button>
    <button type="button" class="app-icon pulpit__app pulpit__feed" data-action="open-feed">`
    + `<span class="app-icon__tile">${feedAppIcon()}</span>`
    + `<span class="app-icon__label">${FEED.appName}</span></button>
    <button type="button" class="app-icon pulpit__dock" data-action="open-inbox" data-guide-target="messages">`
    + `<span class="visually-hidden">${COPY.inboxTitle}</span> `
    + `<span class="app-icon__tile">${pulpitMessagesIcon()}${unreadBadge(state)}</span></button>
    ${again}
  </div>
</section>`;
}

// Woła app.js co CLOCK_REFRESH_MS z tą samą datą co dla paska stanu, więc oba zegary zmieniają minutę razem.
export function tick(section, now) {
  updateClock(section.querySelector('[data-widget-time]'), now);
  const date = section.querySelector('[data-widget-date]');
  const text = formatDate(now);
  if (date.textContent !== text) date.textContent = text;
}
