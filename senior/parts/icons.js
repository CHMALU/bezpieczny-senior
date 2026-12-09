// Własne proste ikony SVG (siatka 24×24, obrys 2 px, kolor z currentColor), bez kopii ikon znanych aplikacji.
// Ikony są ozdobą: zawsze aria-hidden, nazwę daje podpis obok.

const FILL = 'fill="currentColor" stroke="none"';

const HANDSET = 'M6.5 3.5h2.4a1 1 0 0 1 .95.68l1.1 3.3a1 1 0 0 1-.3 1.07L9.2 9.8a12 12 0 0 0 5 5l1.25-1.45'
  + 'a1 1 0 0 1 1.07-.3l3.3 1.1a1 1 0 0 1 .68.95v2.4a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z';

const PATHS = {
  // Pulpit
  phone: `<path d="${HANDSET}"/>`,
  camera: '<path d="M4.5 8h2.8l1.6-2.5h6.2L16.7 8h2.8A1.5 1.5 0 0 1 21 9.5V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18'
    + 'V9.5A1.5 1.5 0 0 1 4.5 8z"/><circle cx="12" cy="13.5" r="3.5"/>',
  photos: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.75" r="1.75"/>'
    + '<path d="M4 17.5l4.75-4.5 3.5 3.25 3-2.75 4.75 4.25"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
    + '<path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" stroke-width="2.6"/>',
  clock: '<circle cx="12" cy="12" r="8.75"/><path d="M12 7.25V12l3.25 2"/>',
  settings: '<path d="M4 7h8.5M17.5 7H20M4 12h2.5M11.5 12H20M4 17h10.5M19.5 17H20"/>'
    + '<circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="12" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  // Aplikacja
  help: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'
    + '<path d="M14.47 9.53l3.54-3.54M14.47 14.47l3.54 3.54M9.53 14.47l-3.54 3.54M9.53 9.53L5.99 5.99"/>',
  messages: '<path d="M6 4h12a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-7.5L6 20v-3.5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>'
    + '<path d="M8 8.75h8M8 12.25h5"/>',
  back: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
  forward: '<path d="M5 12h13.5M13 6l6 6-6 6"/>',
  play: '<path d="M8 5.25v13.5L18.5 12z"/>',
  replay: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M18 2.75V7h-4.25"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  // Scenariusz SMS
  warning: '<path d="M10.27 4.5L2.9 17.25a2 2 0 0 0 1.73 3h14.74a2 2 0 0 0 1.73-3L13.73 4.5a2 2 0 0 0-3.46 0z"/>'
    + '<path d="M12 9.5v4.25"/><path d="M12 17.1h.01" stroke-width="2.6"/>',
  cross: '<path d="M7 7l10 10M17 7L7 17"/>',
  blocked: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.75h5V7M10 11v5.5M14 11v5.5"/>'
    + '<path d="M6.5 7l.9 11.6a2 2 0 0 0 2 1.85h5.2a2 2 0 0 0 2-1.85L17.5 7"/>',
  hangUp: `<path transform="rotate(135 12 12)" d="${HANDSET}"/>`,
  speaker: '<path d="M4 9.5h3.5l5-4v13l-5-4H4z"/><path d="M16 9a4.25 4.25 0 0 1 0 6M18.75 6.25a8 8 0 0 1 0 11.5"/>',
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

// Tarcza, która zatrzymała stronę oszustów: zamiast ✓ jasny ✗.
export function shieldStop(className = '') {
  return shield(className, 'M9.4 9.3l5.2 5.2M14.6 9.3l-5.2 5.2');
}
