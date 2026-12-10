// Ekran startowy telefonu z sali (QR, przeglądarka, nie PWA): zwykła strona przed udawanym telefonem, bez paska stanu.
// Android i reszta: „Uruchom” (app.js: pełny ekran i pion, gdzie się da, potem pulpit). iPhone: Safari nie daje
// pełnego ekranu stronie, więc krótka instrukcja dodania do ekranu początkowego i „Pomiń” (drugorzędny: głównym
// krokiem jest instrukcja). Oba przyciski to akcja launch.
import { COPY } from '../../shared/data.js';
import { shieldMark } from '../parts/icons.js';
import { button } from '../parts/button.js';

// Tło korzenia: jasne, a app.js po nim chowa udawany pasek stanu (senior.css).
export const surface = 'start';

// iPad od iPadOS 13 podaje się jako Mac; zdradza go ekran dotykowy (prawdziwy Mac ma maxTouchPoints 0).
export function isIOS(userAgent, maxTouchPoints) {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

// W ramce widoku demo i w zainstalowanej PWA ekran startowy się pomija.
export function startMode({ demo, standalone, ios }) {
  if (demo || standalone) return 'skip';
  return ios ? 'ios' : 'fullscreen';
}

export function render(state, env) {
  const ios = env.start === 'ios';
  return `<section data-screen="start" class="screen start">
  <div class="start__intro">
    <h1 class="start__name">${shieldMark('start__mark')}<span>${COPY.appName}</span></h1>
    <p class="start__lead">${COPY.startLead}</p>
  </div>
  ${ios ? `<p class="start__hint">${COPY.iosHint}</p>` : ''}
  <div class="actions">${ios ? button('launch', 'forward', COPY.btnSkip, { variant: 'secondary' })
    : button('launch', 'play', COPY.btnLaunch)}</div>
  <p class="start__footer">${COPY.footer}</p>
</section>`;
}
