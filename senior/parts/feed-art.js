// Rysunki tablicy w aplikacji społecznościowej (screens/feed.js): ikona na pulpicie, zdjęcia postów, kadr filmu
// z fikcyjnym prezenterem i tła relacji. Wszystko własne, w SVG, bez prawdziwych osób i zewnętrznych obrazków.
// Kolory przez style (atrybuty SVG nie czytają var()), tylko ze zmiennych tokens.css.
const f = (token) => `style="fill:var(${token})"`;
const s = (token, width = 3) => `style="fill:none;stroke:var(${token});stroke-width:${width};stroke-linecap:round;`
  + 'stroke-linejoin:round"';
const svg = (cls, box, body, ratio = 'xMidYMid slice') => `<svg class="${cls}" viewBox="${box}" `
  + `preserveAspectRatio="${ratio}" aria-hidden="true" focusable="false">${body}</svg>`;

// Ikona „Facebook” na pulpicie: niebieskie koło z białym „f” (rysowane, tylko ikona na pulpicie, nie w aplikacji).
export function feedAppIcon() {
  return svg('os-icon', '0 0 100 100', '<clipPath id="os-fb-clip"><circle cx="50" cy="50" r="50"/></clipPath>'
    + `<circle cx="50" cy="50" r="50" ${f('--feed-blue')}/>`
    + '<path clip-path="url(#os-fb-clip)" d="M56 101V63h12.5l2-14.5H56v-9.3c0-4.2 1.2-7 7.2-7h7.7V19.3'
    + 'c-1.3-.2-5.9-.6-11.2-.6-11.1 0-18.7 6.8-18.7 19.2v10.6H28.5V63H41v38z" style="fill:var(--surface)"/>',
  'xMidYMid meet');
}

// Szarlotka na talerzu (post sąsiadki).
export function cakePhoto() {
  return svg('post__art', '0 0 400 300', `<rect width="400" height="300" ${f('--photo-wall')}/>`
    + `<rect y="190" width="400" height="110" ${f('--photo-wood')}/>`
    + `<path d="M0 196h400" ${s('--photo-bark', 4)}/>`
    + `<rect x="300" y="60" width="70" height="90" rx="6" ${f('--photo-cream')}/>`
    + `<path d="M310 80h50M310 100h50M310 120h34" ${s('--photo-floor', 4)}/>`
    + `<ellipse cx="190" cy="222" rx="150" ry="42" ${f('--feed-line')}/>`
    + `<ellipse cx="190" cy="216" rx="140" ry="36" ${f('--surface')}/>`
    + `<path d="M85 200l40-58h150l-30 58z" ${f('--photo-cream')}/>`
    + `<path d="M85 200h160v26H85z" ${f('--photo-ginger')}/>`
    + `<path d="M245 200l30-58v24l-30 60z" ${f('--photo-ginger-dark')}/>`
    + `<path d="M85 208h160v8H85z" ${f('--photo-yellow')}/>`
    + `<path d="M245 208l30-58v8l-30 58z" ${f('--photo-sun')}/>`
    + [[120, 160], [160, 150], [200, 168], [235, 152], [140, 184], [185, 188], [225, 180], [258, 160]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" ${f('--photo-floor')}/>`).join('')
    + [[110, 170], [150, 172], [195, 156], [215, 190], [250, 170], [130, 150], [175, 176]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" ${f('--surface')}/>`).join('')
    + `<path d="M320 250l40-60" ${s('--link-struck', 6)}/><path d="M352 186l14 10M357 180l14 10" ${s('--link-struck', 3)}/>`
    + `<circle cx="60" cy="90" r="34" ${f('--photo-sun')}/><path d="M60 56c4-14 14-20 22-18" ${s('--photo-leaf', 4)}/>`);
}

// Dynia większa od altanki z kotem na czubku (post grupy działkowców: obrazek zrobiony przez AI).
export function pumpkinPhoto() {
  const ribs = [-120, -70, -20, 30, 80].map((dx) => `<path d="M${200 + dx} 98q-22 70 0 150" ${s('--photo-ginger-dark', 3)}/>`)
    .join('');
  return svg('post__art', '0 0 400 300', `<rect width="400" height="300" ${f('--photo-sky')}/>`
    + `<circle cx="345" cy="50" r="26" ${f('--photo-sun')}/>`
    + `<path d="M0 170q100-40 200-10t200-20v160H0z" ${f('--photo-hill')}/>`
    + `<rect y="230" width="400" height="70" ${f('--photo-grass')}/>`
    + `<rect x="18" y="176" width="56" height="58" ${f('--photo-wood')}/><path d="M10 180l36-30 36 30z" ${f('--photo-bark')}/>`
    + `<rect x="38" y="200" width="16" height="34" ${f('--photo-bark')}/>`
    + `<ellipse cx="208" cy="250" rx="160" ry="16" ${f('--photo-grass-dark')}/>`
    + `<ellipse cx="130" cy="176" rx="80" ry="80" ${f('--photo-ginger')}/>`
    + `<ellipse cx="290" cy="176" rx="80" ry="80" ${f('--photo-ginger')}/>`
    + `<ellipse cx="210" cy="172" rx="96" ry="86" ${f('--photo-ginger')}/>`
    + ribs
    + `<path d="M160 130q20-14 38-6" ${s('--photo-cream', 5)}/>`
    + `<path d="M204 92q-4-26 10-34" ${s('--photo-leaf', 12)}/>`
    + `<path d="M214 70q30-10 40 12q-24 6-40-12z" ${f('--photo-leaf')}/>`
    + `<ellipse cx="236" cy="82" rx="26" ry="16" ${f('--photo-dark')}/>`
    + `<circle cx="262" cy="64" r="17" ${f('--photo-dark')}/>`
    + `<path d="M250 54l2-18 10 12zM266 48l10-14 2 18z" ${f('--photo-dark')}/>`
    + `<path d="M212 84q-24-4-22-30" ${s('--photo-dark', 7)}/>`
    + `<circle cx="256" cy="64" r="3.5" ${f('--photo-yellow')}/><circle cx="268" cy="64" r="3.5" ${f('--photo-yellow')}/>`
    + `<circle cx="352" cy="222" r="7" ${f('--photo-dark')}/><path d="M352 229v18M344 236h16M352 247l-6 10M352 247l6 10" `
    + `${s('--photo-dark', 3)}/>`
    + [[60, 120], [330, 130], [150, 40], [380, 100]]
      .map(([x, y]) => `<path d="M${x} ${y - 9}v18M${x - 9} ${y}h18" ${s('--surface', 3)}/>`).join(''));
}

// Spacer nad rzeką z psem (zwykły post).
export function walkPhoto() {
  return svg('post__art', '0 0 400 300', `<rect width="400" height="300" ${f('--photo-sky')}/>`
    + `<path d="M0 150q60-30 120-8t140-6 140 4v160H0z" ${f('--photo-hill')}/>`
    + `<path d="M0 190q200-30 400 0v40H0z" ${f('--photo-water')}/>`
    + `<rect y="228" width="400" height="72" ${f('--photo-grass')}/>`
    + `<path d="M150 300q30-40 110-72h40q-60 30-70 72z" ${f('--photo-floor')}/>`
    + [[40, 150], [80, 140], [340, 146]].map(([x, y]) => `<rect x="${x - 4}" y="${y}" width="8" height="40" ${f('--photo-bark')}/>`
      + `<circle cx="${x}" cy="${y - 10}" r="26" ${f('--photo-leaf')}/>`).join('')
    + `<ellipse cx="300" cy="250" rx="34" ry="16" ${f('--photo-dog')}/>`
    + `<circle cx="332" cy="232" r="14" ${f('--photo-dog')}/><path d="M326 222l-6 16 10-4z" ${f('--photo-dog-dark')}/>`
    + `<path d="M276 262v18M292 264v18M312 264v18M322 262v18" ${s('--photo-dog-dark', 6)}/>`
    + `<path d="M268 246q-16-12-10-26" ${s('--photo-dog-dark', 5)}/>`
    + `<circle cx="336" cy="230" r="2.5" ${f('--photo-dark')}/>`);
}

// Tła relacji: proste kadry (niebo i wzgórze, kwiaty, woda, kuchnia).
const STORY_ART = [
  `<rect width="100" height="160" ${f('--photo-sky-deep')}/><path d="M0 110q50-30 100 0v50H0z" ${f('--photo-hill')}/>`
    + `<circle cx="72" cy="40" r="14" ${f('--photo-sun')}/>`,
  `<rect width="100" height="160" ${f('--photo-grass-dark')}/>`
    + [[25, 60, '--photo-pink'], [70, 90, '--photo-yellow'], [35, 120, '--photo-violet'], [75, 40, '--photo-pink']]
      .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="13" ${f(c)}/><circle cx="${x}" cy="${y}" r="5" ${f('--photo-sun')}/>`)
      .join(''),
  `<rect width="100" height="160" ${f('--photo-water')}/><path d="M0 70q25-10 50 0t50 0M0 100q25-10 50 0t50 0" `
    + `${s('--photo-sky', 4)}/><path d="M30 130h44l-8 14H38z" ${f('--photo-cream')}/>`,
  `<rect width="100" height="160" ${f('--photo-ginger-dark')}/><circle cx="50" cy="96" r="30" ${f('--photo-cream')}/>`
    + `<circle cx="50" cy="96" r="20" ${f('--photo-icing')}/>`,
];
export const storyArt = (i) => svg('story__art', '0 0 100 160', STORY_ART[i % STORY_ART.length]);

// Kadr filmu-reklamy: studio, wykres „zysków” i rysowany prezenter (fikcyjny). Usta mają osobną klasę, bo poruszają
// się przy mówieniu (senior/feed.css).
export function adVideoArt() {
  return svg('ad-video__art', '0 0 300 375', `<rect width="300" height="375" ${f('--primary-dark')}/>`
    + `<circle cx="40" cy="40" r="90" ${f('--primary')}/><circle cx="290" cy="300" r="70" ${f('--os-icon-teal')}/>`
    + `<path d="M24 200l34-30 28 18 40-52" ${s('--photo-sun', 7)}/><path d="M112 134l16-2-2 16" ${s('--photo-sun', 7)}/>`
    + [[30, 60], [62, 46], [94, 70]].map(([x, h]) => `<rect x="${x}" y="${300 - h}" width="22" height="${h}" rx="3" `
      + `${f('--photo-yellow')}/>`).join('')
    + '<g transform="translate(140 110)">'
    + `<path d="M-40 265C-40 200-10 175 50 170c60 5 90 30 90 95z" ${f('--text')}/>`
    + `<path d="M34 171l16 40 16-40z" ${f('--surface')}/>`
    + `<path d="M46 176h8l5 32-9 12-9-12z" ${f('--os-badge')}/>`
    + `<rect x="36" y="134" width="28" height="40" rx="9" ${f('--warn-bg')}/>`
    + `<ellipse cx="7" cy="100" rx="9" ry="13" ${f('--warn-bg')}/><ellipse cx="93" cy="100" rx="9" ry="13" ${f('--warn-bg')}/>`
    + `<ellipse cx="50" cy="96" rx="42" ry="50" ${f('--warn-bg')}/>`
    + `<path d="M8 90C4 48 28 38 51 39c26 0 45 16 40 51-8-18-22-26-40-26C32 64 17 72 8 90z" ${f('--warn')}/>`
    + `<circle cx="33" cy="100" r="5" ${f('--text')}/><circle cx="67" cy="100" r="5" ${f('--text')}/>`
    + `<path d="M24 87q9-6 18 0M58 87q9-6 18 0" ${s('--warn', 4)}/>`
    + `<path d="M50 104q-5 9 1 11" ${s('--photo-floor', 3)}/>`
    + `<ellipse class="ad-video__mouth" cx="50" cy="127" rx="12" ry="5" ${f('--photo-dark')}/>`
    + '</g>');
}
