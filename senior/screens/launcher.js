// Udawany pulpit Androida w trybie łatwym: duży zegar z datą, ogólne ikony (dotknięcie nic nie robi) i ikona naszej
// aplikacji na pierwszym wolnym miejscu, jak po zainstalowaniu. Na telefonie z sali (poza demo) ikona pulsuje
// (motion.css), żeby było wiadomo, gdzie dotknąć.
import { COPY } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';
import { formatClock, updateClock } from '../parts/statusbar.js';

// Tło korzenia aplikacji (pasek stanu na tapecie).
export const surface = 'wallpaper';

// „środa, 9 grudnia”
export function formatDate(date) {
  return `${COPY.weekdays[date.getDay()]}, ${date.getDate()} ${COPY.monthsGenitive[date.getMonth()]}`;
}

const tile = (content, extraClass = '') =>
  `<span class="app-icon__tile${extraClass ? ` ${extraClass}` : ''}">${content}</span>`;
const caption = (label) => `<span class="app-icon__label">${label}</span>`;

export function render(state, env) {
  const time = formatClock(env.now);
  const generic = Object.entries(COPY.launcherApps).map(([name, label]) =>
    `<li><span class="app-icon">${tile(icon(name))}${caption(label)}</span></li>`);
  const ours = '<li><button type="button" class="app-icon" data-action="open-app">'
    + `${tile(shieldMark(), `app-icon__tile--ours${env.demo ? '' : ' is-pulsing'}`)}${caption(COPY.appName)}</button></li>`;
  return `<section data-screen="launcher" class="screen launcher">
  <div class="clock-widget" data-clock-widget>
    <time class="clock-widget__time" data-widget-time datetime="${time}">${time}</time>
    <p class="clock-widget__date" data-widget-date>${formatDate(env.now)}</p>
  </div>
  <ul class="app-grid">${[...generic, ours].join('')}</ul>
</section>`;
}

// Woła app.js co CLOCK_REFRESH_MS z tą samą datą co dla paska stanu, więc oba zegary zmieniają minutę razem.
export function tick(section, now) {
  updateClock(section.querySelector('[data-widget-time]'), now);
  const date = section.querySelector('[data-widget-date]');
  const text = formatDate(now);
  if (date.textContent !== text) date.textContent = text;
}
