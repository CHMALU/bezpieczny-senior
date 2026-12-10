// Tryb Anty-AI: wspólne kawałki widoku (ikony, karta na ekranie aplikacji, wiersz na liście Wiadomości, rysowana
// reklama z fikcyjnym prezenterem). Wygląd w senior/antyai.css. Kolory tylko ze zmiennych tokens.css.
import { AI_COPY, AI_DEFAULT_LEVEL, AI_LEVELS, AI_MESSAGE } from '../../shared/data-antyai.js';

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

// Wiersz grupy na liście Wiadomości (dane dla item() w screens/inbox.js) albo null, gdy wiadomości nie ma.
export function aiInboxItem(state) {
  if (state.ai !== 'unread' && state.ai !== 'read') return null;
  const tag = levelOf(state) === 'off'
    ? ''
    : `<span class="tag-ai">${aiIcon('robot')}<span>${AI_COPY.tag}</span></span>`;
  return {
    id: AI_MESSAGE.id, name: AI_MESSAGE.group, source: AI_MESSAGE.source, text: AI_MESSAGE.preview,
    time: AI_MESSAGE.time, avatar: AI_MESSAGE.group[0], unread: state.ai === 'unread', tag,
  };
}

// Liczba nieprzeczytanych na ikonie Wiadomości na pulpicie (podejrzany SMS i wiadomość z reklamą).
export const unreadCount = (state) => (state.sms === 'unread' ? 1 : 0) + (state.ai === 'unread' ? 1 : 0);

// Rysowany, fikcyjny prezenter w „studiu” (żadna prawdziwa osoba ani wygląd znanego serwisu). Kolory przez style,
// bo atrybuty SVG nie czytają var().
const f = (token) => `style="fill:var(${token})"`;
const PRESENTER = '<svg class="ai-ad__art" viewBox="0 0 300 180" preserveAspectRatio="xMaxYMid slice" '
  + 'aria-hidden="true" focusable="false">'
  + `<rect width="300" height="180" ${f('--primary-dark')}/>`
  + `<circle cx="250" cy="40" r="95" ${f('--primary')}/>`
  + `<circle cx="292" cy="150" r="40" ${f('--os-icon-teal')}/>`
  + '<g transform="translate(212 0)">'
  + `<path d="M-30 180C-30 142-8 126 30 123c38 3 60 19 60 57z" ${f('--text')}/>`
  + `<path d="M17 124l13 30 13-30z" ${f('--surface')}/>`
  + `<path d="M27 129h6l3.5 23-6.5 9-6.5-9z" ${f('--os-badge')}/>`
  + `<rect x="21" y="100" width="18" height="26" rx="6" ${f('--warn-bg')}/>`
  + `<ellipse cx="2" cy="80" rx="6" ry="9" ${f('--warn-bg')}/><ellipse cx="58" cy="80" rx="6" ry="9" ${f('--warn-bg')}/>`
  + `<ellipse cx="30" cy="78" rx="28" ry="33" ${f('--warn-bg')}/>`
  + `<path d="M2 74C0 46 16 40 31 41c17 0 30 10 27 33-5-12-15-17-27-17C18 57 8 62 2 74z" ${f('--warn')}/>`
  + `<circle cx="19" cy="80" r="3.5" ${f('--text')}/><circle cx="41" cy="80" r="3.5" ${f('--text')}/>`
  + '<path d="M13 71q6-4 12 0M35 71q6-4 12 0" style="fill:none;stroke:var(--warn);stroke-width:3;stroke-linecap:round"/>'
  + '<path d="M17 93q13 13 26 0" style="fill:none;stroke:var(--text);stroke-width:3.5;stroke-linecap:round"/>'
  + '</g></svg>';

export function aiAdFigure() {
  return `<figure class="ai-ad" data-ai-ad>${PRESENTER}`
    + `<p class="ai-ad__headline">${AI_MESSAGE.headline}</p>`
    + `<figcaption class="ai-ad__name">${AI_MESSAGE.presenter}</figcaption></figure>`;
}
