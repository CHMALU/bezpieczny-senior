// Udawany pulpit Androida w trybie łatwym: ogólne ikony (dotknięcie nic nie robi) i ikona naszej aplikacji
// na pierwszym wolnym miejscu, jak po zainstalowaniu.
import { COPY } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';

// Tło korzenia aplikacji (pasek stanu na tapecie).
export const surface = 'wallpaper';

const tile = (content, extraClass = '') =>
  `<span class="app-icon__tile${extraClass ? ` ${extraClass}` : ''}">${content}</span>`;
const caption = (label) => `<span class="app-icon__label">${label}</span>`;

export function render() {
  const generic = Object.entries(COPY.launcherApps).map(([name, label]) =>
    `<li><span class="app-icon">${tile(icon(name))}${caption(label)}</span></li>`);
  const ours = '<li><button type="button" class="app-icon" data-action="open-app">'
    + `${tile(shieldMark(), 'app-icon__tile--ours')}${caption(COPY.appName)}</button></li>`;
  return `<section data-screen="launcher" class="screen launcher">
  <ul class="app-grid">${[...generic, ours].join('')}</ul>
</section>`;
}
