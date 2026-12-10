// Ikony PNG aplikacji z icons/icon.svg, przez Chromium z Playwrighta (page.setContent + screenshot):
// icon-192.png i icon-512.png jak w pliku (kafel, przezroczyste rogi) oraz maskable-512.png z kaflem na cały kwadrat
// (system przycina go do swojego kształtu; tarcza leży w bezpiecznym kole 80%). Uruchomienie: npm run icons.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ICONS = new URL('../icons/', import.meta.url);
const OUTPUTS = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'maskable-512.png', size: 512, maskable: true },
];
// Kafel na całą siatkę 100×100 zamiast zaokrąglonego kształtu.
const FULL_SQUARE = 'M0 0H100V100H0Z';

const svg = await readFile(new URL('icon.svg', ICONS), 'utf8');
const browser = await chromium.launch();
try {
  for (const { file, size, maskable } of OUTPUTS) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent('<style>html, body { margin: 0; } svg { display: block; width: 100vw; height: 100vh; }</style>'
      + svg);
    if (maskable) await page.locator('[data-tile]').evaluate((tile, d) => tile.setAttribute('d', d), FULL_SQUARE);
    await page.screenshot({ path: fileURLToPath(new URL(file, ICONS)), omitBackground: !maskable });
    await page.close();
    console.log(`icons/${file}`);
  }
} finally {
  await browser.close();
}
