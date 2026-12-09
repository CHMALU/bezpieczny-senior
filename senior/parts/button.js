// Przyciski aplikacji (wygląd w senior.css): duży z ikoną w kółku i podpisem oraz niższy „Wróć” na górę ekranu.
import { COPY } from '../../shared/data.js';
import { icon } from './icons.js';

// Wariant zmienia kolory (secondary, hangup; light i outline tylko na blokadzie); extra trafia za podpis (np. licznik).
export function button(action, iconName, label, { variant = '', extra = '' } = {}) {
  const className = variant ? `btn btn--${variant}` : 'btn';
  return `<button type="button" class="${className}" data-action="${action}">`
    + `${icon(iconName)}<span class="btn__label">${label}</span>${extra}</button>`;
}

// Przycisk w pasku na górze ekranu („Wróć”, 🔊 „Przeczytaj”): węższy niż duże przyciski, ale też co najmniej 64 px
// wysokości, z ikoną i podpisem.
export function pillButton(action, iconName, label) {
  return `<button type="button" class="btn-pill" data-action="${action}">`
    + `${icon(iconName)}<span>${label}</span></button>`;
}

export const backButton = () => pillButton('back', 'back', COPY.btnBack);
