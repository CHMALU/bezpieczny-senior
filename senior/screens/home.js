// Ekran główny aplikacji: powitanie z pory dnia, status ochrony (tarcza z lekkim ruchem) i trzy duże przyciski.
import { COPY, SENIOR } from '../../shared/data.js';
import { shieldMark } from '../parts/icons.js';
import { button } from '../parts/button.js';

// Pora dnia z godziny telefonu: dzień od 5:00 do 17:59, potem wieczór.
export function greeting(date) {
  const hour = date.getHours();
  return hour >= 5 && hour < 18 ? COPY.greetingDay : COPY.greetingEvening;
}

// Licznik nieprzeczytanych przy „Wiadomości”; czytnik ekranu słyszy „1 nieprzeczytana”.
const unreadBadge = (state) => (state.sms === 'unread'
  ? `<span class="btn__badge" data-badge>1<span class="visually-hidden"> ${COPY.unread}</span></span>`
  : '');

export function render(state, env) {
  return `<section data-screen="home" class="screen home">
  <p class="brand">${shieldMark()}<span>${COPY.appName}</span></p>
  <h1 class="greeting">${greeting(env.now)}, <span class="greeting__name">${SENIOR.name}</span></h1>
  <p class="status-ok"><span class="status-ok__mark">${shieldMark()}</span><span>${COPY.protected}</span></p>
  <div class="actions">
    ${button('open-helper', 'help', COPY.btnHelp)}
    ${button('open-inbox', 'messages', COPY.btnMessages, { extra: unreadBadge(state) })}
    ${button('call-anna', 'phone', COPY.btnCallAnna)}
  </div>
</section>`;
}
