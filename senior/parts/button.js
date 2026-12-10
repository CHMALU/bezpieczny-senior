// Przyciski aplikacji (wygląd w senior.css): duży z ikoną w kółku i podpisem oraz niższy „Wróć” na górę ekranu.
import { COPY } from '../../shared/data.js';
import { icon } from './icons.js';

// Cel prowadzenia Pomocnika (parts/guide.js): data-guide-target na przycisku.
const targetAttr = (target) => (target ? ` data-guide-target="${target}"` : '');

// Wariant zmienia kolory (secondary, hangup; light i outline tylko na blokadzie).
export function button(action, iconName, label, { variant = '', target = '' } = {}) {
  const className = variant ? `btn btn--${variant}` : 'btn';
  return `<button type="button" class="${className}" data-action="${action}"${targetAttr(target)}>`
    + `${icon(iconName)}<span class="btn__label">${label}</span></button>`;
}

// Niższy przycisk z ikoną i podpisem („Wróć”, 🔊 „Przeczytaj”, „Zadzwoń” w wierszu Rodziny, „Pokaż jeszcze raz”),
// też co najmniej 64 px wysokości. describedBy: id tekstu, który dopowiada, czego przycisk dotyczy.
export function pillButton(action, iconName, label, { describedBy = '' } = {}) {
  const described = describedBy ? ` aria-describedby="${describedBy}"` : '';
  return `<button type="button" class="btn-pill" data-action="${action}"${described}>`
    + `${icon(iconName)}<span>${label}</span></button>`;
}

export const backButton = () => pillButton('back', 'back', COPY.btnBack);
