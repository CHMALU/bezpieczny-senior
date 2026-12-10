// Zdjęcia w galerii seniorki: własne proste ilustracje SVG (siatka 100×100, bez ludzi, bez obrazów z sieci). Kolory
// z tokens.css przez klasy .ph-* (senior.css), bo atrybuty SVG nie czytają var(). Kadr wypełnia pole (slice).
import { PHOTOS } from '../../shared/data.js';

const sky = '<rect class="ph-sky" width="100" height="100"/>';
const sun = (cx, cy, r) => `<circle class="ph-sun" cx="${cx}" cy="${cy}" r="${r}"/>`;

// Kwiat: łodyga, listek, pięć płatków wokół środka.
function flower(x, y, color, h = 26) {
  const petals = [0, 72, 144, 216, 288].map((deg) => {
    const rad = (deg - 90) * (Math.PI / 180);
    return `<circle class="${color}" cx="${(x + 4.6 * Math.cos(rad)).toFixed(1)}" cy="${(y + 4.6 * Math.sin(rad)).toFixed(1)}" r="3.9"/>`;
  }).join('');
  return `<path class="ph-stem" d="M${x} ${y + 3}V${y + h}"/>`
    + `<ellipse class="ph-leaf" cx="${x + 4}" cy="${y + h * 0.6}" rx="4" ry="2" transform="rotate(-30 ${x + 4} ${y + h * 0.6})"/>`
    + `${petals}<circle class="ph-sun" cx="${x}" cy="${y}" r="3"/>`;
}

const SCENES = {
  // Działka: płot, grządka i kwiaty w trzech kolorach.
  kwiaty: () => sky + sun(82, 16, 9)
    + '<path class="ph-hill" d="M0 46Q26 36 52 44T100 40V100H0z"/>'
    + [6, 20, 34, 48, 62, 76, 90].map((x) => `<rect class="ph-wood" x="${x}" y="34" width="5" height="30" rx="1.5"/>`).join('')
    + '<rect class="ph-wood" x="0" y="40" width="100" height="3.5"/><rect class="ph-wood" x="0" y="52" width="100" height="3.5"/>'
    + '<rect class="ph-grass" y="60" width="100" height="40"/>'
    + '<path class="ph-soil" d="M0 84Q50 78 100 84V100H0z"/>'
    + flower(14, 62, 'ph-pink') + flower(32, 56, 'ph-yellow', 30) + flower(50, 64, 'ph-violet')
    + flower(68, 57, 'ph-pink', 29) + flower(86, 63, 'ph-yellow'),
  // Rudy kot na podłodze przy ścianie.
  kot: () => '<rect class="ph-wall" width="100" height="100"/><rect class="ph-floor" y="74" width="100" height="26"/>'
    + '<path class="ph-ginger" d="M68 80C84 80 88 66 80 58" fill="none" stroke-width="6" stroke-linecap="round"/>'
    + '<ellipse class="ph-ginger" cx="50" cy="68" rx="20" ry="17"/>'
    + '<ellipse class="ph-cream" cx="42" cy="84" rx="6" ry="3.5"/><ellipse class="ph-cream" cx="58" cy="84" rx="6" ry="3.5"/>'
    + '<path class="ph-ginger" d="M37 36L35 18 47 28zM63 36L65 18 53 28z"/>'
    + '<path class="ph-ginger-dark" d="M38.5 31L37.5 22.5 43.5 27.5zM61.5 31L62.5 22.5 56.5 27.5z"/>'
    + '<circle class="ph-ginger" cx="50" cy="40" r="15"/>'
    + '<path class="ph-ginger-dark" d="M44 28.5Q50 26 56 28.5L55 31.5Q50 29.5 45 31.5z"/>'
    + '<ellipse class="ph-dark" cx="44" cy="40" rx="2.2" ry="3.2"/><ellipse class="ph-dark" cx="56" cy="40" rx="2.2" ry="3.2"/>'
    + '<path class="ph-pink" d="M47.5 45.5h5L50 48.5z"/>'
    + '<path class="ph-whisker" d="M40 47.5L30 46M40 50L31 51.5M60 47.5L70 46M60 50L69 51.5"/>',
  // Tort z trzema świeczkami na talerzu.
  tort: () => '<rect class="ph-wall" width="100" height="100"/><rect class="ph-wood" y="80" width="100" height="20"/>'
    + '<ellipse class="ph-plate" cx="50" cy="80" rx="36" ry="5.5"/>'
    + '<rect class="ph-cream" x="24" y="50" width="52" height="29" rx="3"/>'
    + '<rect class="ph-icing" x="24" y="63" width="52" height="4.5"/>'
    + '<path class="ph-icing" d="M22 47a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v5c0 2-2 3-3.5 3s-2.5-1-2.5-2.5c0 3-2 4.5-4 4.5s-4-1.5-4-4'
    + 'c0 2-1.5 3-3.5 3S57 54.5 57 52.5c0 3-2 4.5-4 4.5s-4-1.5-4-4c0 2-1.5 3-3.5 3S42 54.5 42 52.5c0 3-2 4.5-4 4.5'
    + 's-4-1.5-4-4c0 2-1.5 3-3.5 3S27 54.5 27 52.5c0 1.5-1 2.5-2.5 2.5S22 54 22 52z"/>'
    + [[37, 'ph-violet'], [48, 'ph-sky-deep'], [59, 'ph-yellow']].map(([x, c]) =>
      `<rect class="${c}" x="${x}" y="30" width="5" height="14" rx="1.5"/>`
      + `<ellipse class="ph-sun" cx="${x + 2.5}" cy="25" rx="2.8" ry="4.2"/>`).join(''),
  // Jezioro między zielonymi wzgórzami, łódka z żaglem.
  jezioro: () => sky + sun(24, 20, 8)
    + '<path class="ph-hill" d="M0 52Q22 30 46 48T100 38V100H0z"/>'
    + '<path class="ph-grass" d="M0 58Q30 48 60 56T100 54V100H0z"/>'
    + '<path class="ph-water" d="M0 64Q50 58 100 64V100H0z"/>'
    + '<path class="ph-wave" d="M10 76q5-3 10 0M34 86q5-3 10 0M60 74q5-3 10 0M74 90q5-3 10 0"/>'
    + '<path class="ph-wood" d="M52 70h22l-4 5H56z"/><path class="ph-sail" d="M62 68V50l10 18z"/>'
    + [[12, 56], [20, 54], [86, 52]].map(([x, y]) => `<path class="ph-leaf" d="M${x} ${y - 12}l5 12h-10z"/>`).join(''),
  // Drzewo z żółtymi jabłkami na łące.
  drzewo: () => sky + sun(84, 16, 8)
    + '<path class="ph-grass" d="M0 74Q50 66 100 74V100H0z"/>'
    + '<path class="ph-bark" d="M45 80V52h10v28c0 2-10 2-10 0z"/><path class="ph-bark" d="M50 60l-10-8 2-2 9 6z"/>'
    + '<circle class="ph-leaf" cx="50" cy="36" r="22"/><circle class="ph-leaf" cx="32" cy="46" r="14"/>'
    + '<circle class="ph-leaf" cx="68" cy="46" r="14"/><circle class="ph-grass-dark" cx="44" cy="30" r="10"/>'
    + [[38, 40], [58, 30], [64, 50], [30, 52], [50, 48]].map(([x, y]) => `<circle class="ph-yellow" cx="${x}" cy="${y}" r="3.2"/>`).join(''),
  // Pies na trawie, z boku.
  pies: () => sky + '<rect class="ph-grass" y="70" width="100" height="30"/>'
    + '<path class="ph-dog" d="M28 58Q20 50 22 42" fill="none" stroke-width="4.5" stroke-linecap="round"/>'
    + [33, 41, 59, 67].map((x) => `<rect class="ph-dog" x="${x}" y="62" width="6" height="20" rx="2.5"/>`).join('')
    + '<ellipse class="ph-dog" cx="50" cy="60" rx="23" ry="12"/>'
    + '<ellipse class="ph-cream" cx="52" cy="65" rx="13" ry="5"/>'
    + '<circle class="ph-dog" cx="75" cy="45" r="12"/><ellipse class="ph-cream" cx="85" cy="50" rx="7" ry="5"/>'
    + '<circle class="ph-dark" cx="90.5" cy="48" r="2.4"/><circle class="ph-dark" cx="77" cy="42" r="1.9"/>'
    + '<ellipse class="ph-dog-dark" cx="69" cy="47" rx="4.5" ry="9" transform="rotate(18 69 47)"/>'
    + '<path class="ph-collar" d="M66 53q8 6 16 2" fill="none" stroke-width="3" stroke-linecap="round"/>',
};

export const hasPhoto = (id) => PHOTOS.some((p) => p.id === id);
export const photoLabel = (id) => PHOTOS.find((p) => p.id === id)?.label ?? '';

// alt: nazwa dla czytnika ekranu (zdjęcie w rozmowie); bez niej ozdoba obok widocznego podpisu.
export function photo(id, { alt = '', className = '' } = {}) {
  const a11y = alt ? `role="img" aria-label="${alt}"` : 'aria-hidden="true"';
  return `<svg class="photo${className ? ` ${className}` : ''}" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" `
    + `${a11y} focusable="false">${SCENES[id]()}</svg>`;
}
