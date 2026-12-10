// Tryb Anty-AI: wspólne kawałki widoku (ikony, przycisk, poziom, karta na ekranie aplikacji). Tablica
// z filmem-reklamą: screens/feed.js. Wygląd w senior/antyai.css. Kolory tylko ze zmiennych tokens.css.
import { AI_COPY, AI_DEFAULT_LEVEL, AI_LEVELS } from '../../shared/data-antyai.js';

// Własne ikony 24×24 jak w parts/icons.js (obrys 2 px, currentColor, aria-hidden).
const PATHS = {
  robot: '<rect x="4.5" y="8" width="15" height="11.5" rx="3.5"/><path d="M12 8V4.75"/>'
    + '<circle cx="12" cy="3.5" r="1.25"/><path d="M9.25 13.25h.01M14.75 13.25h.01" stroke-width="2.8"/>'
    + '<path d="M9.75 16.5h4.5M2.5 12.5v3M21.5 12.5v3"/>',
  family: '<circle cx="9" cy="8" r="3.25"/><path d="M3 19.5a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.5"/>'
    + '<path d="M15.75 14.6A4.75 4.75 0 0 1 21.5 19"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/>'
    + '<circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  chevron: '<path d="M9.5 5.5l6.5 6.5-6.5 6.5"/>',
  notice: '<path d="M12 6.5v7"/><path d="M12 17.5h.01" stroke-width="3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  key: '<circle cx="8" cy="15" r="4.25"/><path d="M11 12l8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.75h5V7M10 11v5.5M14 11v5.5"/>'
    + '<path d="M6.5 7l.9 11.6a2 2 0 0 0 2 1.85h5.2a2 2 0 0 0 2-1.85L17.5 7"/>',
  blocked: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
};

export function aiIcon(name, className = '') {
  return `<svg class="icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" `
    + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + `${PATHS[name]}</svg>`;
}

// Duży przycisk jak parts/button.js (ikona w kółku i podpis), z ikoną z tego modułu.
export function aiButton(action, iconName, label, { variant = '' } = {}) {
  const className = variant ? `btn btn--${variant}` : 'btn';
  return `<button type="button" class="${className}" data-action="${action}">`
    + `${aiIcon(iconName)}<span class="btn__label">${label}</span></button>`;
}

export const levelOf = (state) => state.aiLevel ?? AI_DEFAULT_LEVEL;
export const levelInfo = (state) => AI_LEVELS.find(({ id }) => id === levelOf(state));

// Karta pod Tarczą na ekranie aplikacji: „Tryb Anty-AI: ostrzegaj” → ekran ustawień.
export function aiHomeCard(state) {
  return '<button type="button" class="ai-card" data-action="ai-open-settings">'
    + `${aiIcon('robot', 'ai-card__icon')}<span class="ai-card__label">${AI_COPY.homeCard}: `
    + `<span class="ai-card__level">${levelInfo(state).short}</span></span>${aiIcon('chevron', 'ai-card__go')}</button>`;
}
