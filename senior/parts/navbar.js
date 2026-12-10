// Pasek nawigacji Androida na dole telefonu, trzy pola równej szerokości jak w One UI (Samsung): od lewej „ostatnie
// aplikacje” (tylko ozdoba, bez akcji), „Ekran główny” (nav-home → pulpit) i „Wstecz” (nav-back, systemowe Wstecz;
// akcje w app.js). Imitacja paska systemu, więc przyciski mają samą ikonę, a nazwę dla czytnika ekranu z COPY.
// Wygląd i położenie (przyklejony do dołu okna, kolory powierzchni ekranu) w senior.css.
import { COPY } from '../../shared/data.js';
import { icon } from './icons.js';

const navButton = (action, iconName, label) =>
  `<button type="button" class="navbar__btn" data-action="${action}" aria-label="${label}">${icon(iconName)}</button>`;

export function renderNavBar() {
  return `<nav class="navbar" data-navbar aria-label="${COPY.navLabel}">`
    + `<span class="navbar__slot" aria-hidden="true">${icon('navRecent')}</span>`
    + navButton('nav-home', 'navHome', COPY.navHome)
    + navButton('nav-back', 'navBack', COPY.navBack)
    + '</nav>';
}
