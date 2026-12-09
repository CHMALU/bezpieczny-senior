// Przyciski aplikacji (wygląd w senior.css): duży z ikoną w kółku i podpisem oraz niższy „Wróć” na górę ekranu.
import { COPY } from '../../shared/data.js';
import { icon } from './icons.js';

// Wariant zmienia kolory (secondary, hangup; light i outline tylko na blokadzie); extra trafia za podpis (np. licznik).
export function button(action, iconName, label, { variant = '', extra = '' } = {}) {
  const className = variant ? `btn btn--${variant}` : 'btn';
  return `<button type="button" class="${className}" data-action="${action}">`
    + `${icon(iconName)}<span class="btn__label">${label}</span>${extra}</button>`;
}

// „Wróć” na górze ekranu: węższy niż duże przyciski, ale też co najmniej 64 px wysokości, z ikoną i podpisem.
export function backButton() {
  return '<button type="button" class="btn-back" data-action="back">'
    + `${icon('back')}<span>${COPY.btnBack}</span></button>`;
}
