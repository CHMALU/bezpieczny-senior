// Górny pasek Wiadomości jak w zwykłej aplikacji do SMS-ów (wygląd w sms.css): „Wróć” (strzałka z podpisem pod nią,
// 64 × 64 px), kółko nadawcy, tytuł (h1) i podtytuł. Pasek zostaje u góry przy przewijaniu.
import { COPY } from '../../shared/data.js';
import { icon, shieldAlert } from './icons.js';

export const appBarBack = () => '<button type="button" class="appbar__back" data-action="back">'
  + `${icon('back')}<span>${COPY.btnBack}</span></button>`;

// Kółko nadawcy: inicjał na kolorze kontaktu (tint z THREADS, bez tintu fioletowy), a podejrzany nadawca zamiast
// inicjału ma tarczę z wykrzyknikiem.
export function avatar({ name = '', tint = 'violet', scam = false }) {
  return scam
    ? `<span class="avatar avatar--scam" aria-hidden="true">${shieldAlert()}</span>`
    : `<span class="avatar avatar--${tint}" aria-hidden="true">${name[0]}</span>`;
}

// title: tytuł ekranu (h1); lead: kółko nadawcy; sub: podtytuł pod tytułem.
export function appBar({ title, lead = '', sub = '' }) {
  return `<header class="appbar">${appBarBack()}${lead}<div class="appbar__text">`
    + `<h1 class="appbar__title">${title}</h1>${sub ? `<p class="appbar__sub">${sub}</p>` : ''}</div></header>`;
}
