// Ekran główny aplikacji: powitanie z pory dnia, status ochrony i trzy duże przyciski.
import { COPY, SENIOR } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';

// Pora dnia z godziny telefonu: dzień od 5:00 do 17:59, potem wieczór.
export function greeting(date) {
  const hour = date.getHours();
  return hour >= 5 && hour < 18 ? COPY.greetingDay : COPY.greetingEvening;
}

const button = (action, iconName, label) => `<button type="button" class="btn" data-action="${action}">`
  + `${icon(iconName)}<span class="btn__label">${label}</span></button>`;

export function render(state, env) {
  return `<section data-screen="home" class="screen home">
  <p class="brand">${shieldMark()}<span>${COPY.appName}</span></p>
  <h1 class="greeting">${greeting(env.now)}, <span class="greeting__name">${SENIOR.name}</span></h1>
  <p class="status-ok">${icon('check')}<span>${COPY.protected}</span></p>
  <div class="actions">
    ${button('open-helper', 'help', COPY.btnHelp)}
    ${button('open-inbox', 'messages', COPY.btnMessages)}
    ${button('call-anna', 'phone', COPY.btnCallAnna)}
  </div>
</section>`;
}
