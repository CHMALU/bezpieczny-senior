// Własne proste ikony SVG (siatka 24×24, obrys 2 px, kolor z currentColor), bez kopii ikon znanych aplikacji.
// Ikony są ozdobą: zawsze aria-hidden, nazwę daje podpis obok (w pasku nawigacji aria-label przycisku).

const FILL = 'fill="currentColor" stroke="none"';

const HANDSET = 'M6.5 3.5h2.4a1 1 0 0 1 .95.68l1.1 3.3a1 1 0 0 1-.3 1.07L9.2 9.8a12 12 0 0 0 5 5l1.25-1.45'
  + 'a1 1 0 0 1 1.07-.3l3.3 1.1a1 1 0 0 1 .68.95v2.4a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z';

const PATHS = {
  // Aplikacja
  phone: `<path d="${HANDSET}"/>`,
  help: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'
    + '<path d="M14.47 9.53l3.54-3.54M14.47 14.47l3.54 3.54M9.53 14.47l-3.54 3.54M9.53 9.53L5.99 5.99"/>',
  back: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
  forward: '<path d="M5 12h13.5M13 6l6 6-6 6"/>',
  play: '<path d="M8 5.25v13.5L18.5 12z"/>',
  replay: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M18 2.75V7h-4.25"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  // Pomocnik i zdjęcie dla Anny: mikrofon, dymek pytania, aparat („Dodaj zdjęcie”), samolocik („Wyślij”), strzałka
  // wskazująca cel prowadzenia
  mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>',
  chat: '<path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-8.5L6 20.5v-4H5A1.5 1.5 0 0 1 3.5 15V6'
    + 'A1.5 1.5 0 0 1 5 4.5z"/><path d="M10 9a2 2 0 1 1 2.6 1.9c-.4.15-.6.5-.6.9v.2"/><path d="M12 14.3h.01" stroke-width="2.4"/>',
  // Panel prezentera: fałszywy SMS (dymek z wykrzyknikiem)
  sms: '<path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-8.5L6 20.5v-4H5A1.5 1.5 0 0 1 3.5 15V6'
    + 'A1.5 1.5 0 0 1 5 4.5z"/><path d="M12 7.75v4"/><path d="M12 14.4h.01" stroke-width="2.6"/>',
  camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.25L9.5 4h5l1.75 2.5h2.25a2 2 0 0 1 2 2V17.5a2 2 0 0 1-2 2h-13'
    + 'a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.75" r="3.75"/>',
  send: '<path d="M3.5 11.25L20.5 3.5l-6 17-3.25-7.25z"/><path d="M11.25 13.25L20.5 3.5"/>',
  arrowDown: '<path d="M12 4v15.5M5.5 13l6.5 6.5 6.5-6.5"/>',
  // Ekran aplikacji: kafelek Wiadomości (dymek), Rodzina (dzwonek powiadomień, telefon ze wskaźnikiem: zdalna pomoc),
  // strzałka kafelka
  message: '<path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-8.5L6 20.5v-4H5A1.5 1.5 0 0 1 3.5 15V6'
    + 'A1.5 1.5 0 0 1 5 4.5z"/><path d="M8 9.25h8M8 12.75h5"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5z"/><path d="M10 21h4"/>',
  remote: '<rect x="6.5" y="2.75" width="11" height="18.5" rx="2.5"/><path d="M10.75 18h2.5"/>'
    + '<path d="M10 7.5l4.5 3-2 .6 1.2 2.4M10 7.5v5.4l1.5-1.3"/>',
  chevron: '<path d="M9.5 5.5l6.5 6.5-6.5 6.5"/>',
  // Scenariusz SMS
  warning: '<path d="M10.27 4.5L2.9 17.25a2 2 0 0 0 1.73 3h14.74a2 2 0 0 0 1.73-3L13.73 4.5a2 2 0 0 0-3.46 0z"/>'
    + '<path d="M12 9.5v4.25"/><path d="M12 17.1h.01" stroke-width="2.6"/>',
  cross: '<path d="M7 7l10 10M17 7L7 17"/>',
  blocked: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.75h5V7M10 11v5.5M14 11v5.5"/>'
    + '<path d="M6.5 7l.9 11.6a2 2 0 0 0 2 1.85h5.2a2 2 0 0 0 2-1.85L17.5 7"/>',
  hangUp: `<path transform="rotate(135 12 12)" d="${HANDSET}"/>`,
  speaker: '<path d="M4 9.5h3.5l5-4v13l-5-4H4z"/><path d="M16 9a4.25 4.25 0 0 1 0 6M18.75 6.25a8 8 0 0 1 0 11.5"/>',
  // Ekran połączenia (ozdoba): wyciszony mikrofon, klawiatura numeryczna
  micOff: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>'
    + '<path d="M4 3.5l16 16"/>',
  dialpad: [6, 12, 18].flatMap((y) => [6, 12, 18].map((x) => `<circle cx="${x}" cy="${y - 1.5}" r="1.6" ${FILL}/>`))
    .join('') + `<circle cx="12" cy="21.5" r="1.6" ${FILL}/>`,
  // Pasek nawigacji (jak w One UI): ostatnie aplikacje (trzy kreski), ekran główny (zaokrąglony kwadrat), Wstecz (<)
  navRecent: '<path d="M7 6.5v11M12 6.5v11M17 6.5v11"/>',
  navHome: '<rect x="5.5" y="5.5" width="13" height="13" rx="4"/>',
  navBack: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  // Pasek stanu
  signal: [[2.5, 16], [7.8, 12], [13.1, 8], [18.4, 4]]
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="3.4" height="${21 - y}" rx="1" ${FILL}/>`).join(''),
  wifi: '<path d="M2.8 9.2a13.5 13.5 0 0 1 18.4 0M5.9 12.6a9 9 0 0 1 12.2 0M9 16a4.5 4.5 0 0 1 6 0"/>'
    + `<circle cx="12" cy="19.2" r="1.4" ${FILL}/>`,
  battery: '<rect x="2" y="7" width="18" height="10" rx="2.5"/><path d="M22 10.5v3"/>'
    + `<rect x="4.5" y="9.5" width="10" height="5" rx="1" ${FILL}/>`,
};

export function icon(name, className = '') {
  if (!Object.hasOwn(PATHS, name)) throw new Error(`Nieznana ikona: ${name}`);
  return `<svg class="icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" `
    + `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">`
    + `${PATHS[name]}</svg>`;
}

const SHIELD = `<path ${FILL} d="M12 2.75l7.25 2.85v5.65c0 4.55-3.05 8.45-7.25 10-4.2-1.55-7.25-5.45-7.25-10V5.6z"/>`;
const shield = (className, inner) =>
  `<svg class="mark${className ? ` ${className}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">`
  + `${SHIELD}<path class="mark__check" d="${inner}" fill="none" stroke-width="2.2" stroke-linecap="round" `
  + 'stroke-linejoin="round"/></svg>';

// Znak aplikacji: pełna tarcza w kolorze currentColor z jasnym ✓ (kolor ✓ w senior.css, .mark__check).
export function shieldMark(className = '') {
  return shield(className, 'M8.6 12.1l2.3 2.3 4.6-4.8');
}

// Tarcza z wykrzyknikiem: znak podejrzanej rozmowy (kółko nadawcy na liście i w rozmowie).
export function shieldAlert(className = '') {
  return shield(className, 'M12 7.4v5.4M12 16.4h.01');
}

// Tarcza, która zatrzymała stronę oszustów: zamiast ✓ jasny ✗.
export function shieldStop(className = '') {
  return shield(className, 'M9.4 9.3l5.2 5.2M14.6 9.3l-5.2 5.2');
}

// Nasze ikony na pulpicie ze zrzutu telefonu, w stylu ikon One UI (siatka 100×100): kształt „squircle” (krzywe
// dopasowane do obrysu ikon na zrzucie), lico jaśniejsze w środku i ciemniejszy brzeg, znak z gradientem i miękkim
// cieniem. Kolory z tokens.css (przez style, bo atrybuty SVG nie czytają var()). Identyfikatory gradientów są inne dla
// każdej kopii ikony na stronie (Wiadomości są też w powiadomieniu, zob. pulpitMessagesIcon).
const SQUIRCLE = 'M100 50C100 86.75 86.75 100 50 100S0 86.75 0 50 13.25 0 50 0 100 13.25 100 50Z';
const stop = (offset, color) => `<stop offset="${offset}" style="stop-color:var(${color})"/>`;

function osIcon(id, [face, rim], glyph, defs) {
  return '<svg class="os-icon" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs>'
    + `<radialGradient id="${id}-face" cx="50%" cy="42%" r="64%">${stop(0.6, face)}${stop(1, rim)}</radialGradient>`
    + `<filter id="${id}-shadow" x="-20%" y="-20%" width="140%" height="150%">`
    + '<feDropShadow dx="0" dy="1.8" stdDeviation="1.8" style="flood-color:var(--os-text-shadow)"/>'
    + `</filter>${defs}</defs><path d="${SQUIRCLE}" fill="url(#${id}-face)"/>`
    + `<g filter="url(#${id}-shadow)">${glyph}</g></svg>`;
}

// Tarcza z ✓ w siatce 100×100: środek (x, y), wysokość h, wypełnienie fill.
function shieldGlyph(x, y, h, fill) {
  return `<g transform="translate(${x} ${y}) scale(${h / 18.5}) translate(-12 -12)">`
    + SHIELD.replace(FILL, `fill="${fill}"`)
    + '<path d="M8.6 12.1l2.3 2.3 4.6-4.8" fill="none" style="stroke:var(--on-primary)" stroke-width="2.2" '
    + 'stroke-linecap="round" stroke-linejoin="round"/></g>';
}

const verticalGradient = (id, top, bottom) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stop(0, top)}${stop(1, bottom)}</linearGradient>`;

// „Bezpieczny Senior”: jasna ikona z morską tarczą (jak jasne ikony systemu na zrzucie).
export function pulpitAppIcon() {
  return osIcon('os-app', ['--os-icon-light', '--os-icon-light-rim'], shieldGlyph(50, 50, 56, 'url(#os-app-glyph)'),
    verticalGradient('os-app-glyph', '--os-icon-teal', '--primary-dark'));
}

// Nasze „Wiadomości”: morska ikona z jasnym dymkiem (ogonek w lewym dolnym rogu) i małą tarczą w dymku.
const BUBBLE = 'M50 24C71 24 78 30 78 46.5C78 63 71 69 50 69H43C39 73 34 76.5 28 77.5C31 74 32.5 71 32.5 67.5'
  + 'C25.5 64.5 22 58 22 46.5C22 30 29 24 50 24Z';

// id: przedrostek identyfikatorów gradientów; powiadomienie (parts/banner.js) leży nad dokiem pulpitu, więc ma własny.
export function pulpitMessagesIcon(id = 'os-msg') {
  return osIcon(id, ['--os-icon-teal', '--os-icon-teal-rim'],
    `<path d="${BUBBLE}" fill="url(#${id}-bubble)"/>${shieldGlyph(50, 46.5, 27, `url(#${id}-glyph)`)}`,
    verticalGradient(`${id}-bubble`, '--surface', '--bubble')
      + verticalGradient(`${id}-glyph`, '--os-glyph-teal', '--primary-dark'));
}
