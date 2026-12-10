// Pliki PWA: lista ASSETS w sw.js (komplet plików strony do pracy bez internetu), ikony PNG i kolory ikony.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url));

// Pliki repo, których działająca strona nie używa (testy, skrypty, konfiguracja, opis).
const NOT_SITE = [
  /^tests\//, /^scripts\//, /^node_modules\//, /^\.git\//, /^package[^/]*\.json$/, /^playwright\.config\.mjs$/,
  /^README\.md$/, /^\.gitignore$/, /^\.nojekyll$/, /^test-results\//, /^playwright-report\//,
];

// Pliki strony: śledzone i nowe nieignorowane (git), więc bez lokalnych katalogów z .gitignore; usunięte pomijamy.
const siteFiles = execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  .split('\0').filter(Boolean)
  .filter((file) => !NOT_SITE.some((pattern) => pattern.test(file)) && existsSync(path.join(ROOT, file)));

const SW = read('sw.js').toString();
const ASSETS = JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(SW)[1]);
// Strony widoków pod adresem katalogu (tak je otwiera przeglądarka); same pliki index.html są na liście osobno.
const VIEW_PAGES = ['./', './senior/', './firma/', './oferta/', './rodzina/'];

test('ASSETS: każdy plik strony ma wpis (adres względem katalogu głównego)', () => {
  assert.ok(siteFiles.includes('index.html') && siteFiles.includes('sw.js'), 'lista plików z gita');
  assert.deepEqual(siteFiles.filter((file) => !ASSETS.includes(`./${file}`)), []);
});

test('ASSETS: strony widoków jako katalogi, każdy inny wpis to istniejący plik strony, bez powtórzeń', () => {
  for (const page of VIEW_PAGES) assert.ok(ASSETS.includes(page), page);
  const other = ASSETS.filter((url) => !VIEW_PAGES.includes(url));
  assert.deepEqual(other.filter((url) => !siteFiles.includes(url.replace(/^\.\//, ''))), []);
  assert.equal(new Set(ASSETS).size, ASSETS.length);
});

test('CACHE: nazwa z numerem wersji (bs-vN) do podbijania przy wdrożeniu', () => {
  assert.match(SW, /^const CACHE = "bs-v\d+";$/m);
});

// Szerokość i wysokość z nagłówka IHDR (bajty 16–23) po sygnaturze PNG.
function pngSize(file) {
  const png = read(file);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${file}: sygnatura PNG`);
  assert.equal(png.toString('ascii', 12, 16), 'IHDR', `${file}: nagłówek IHDR`);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test('ikony PNG: icon-192 192×192, icon-512 i maskable-512 512×512', () => {
  assert.deepEqual(pngSize('icons/icon-192.png'), [192, 192]);
  assert.deepEqual(pngSize('icons/icon-512.png'), [512, 512]);
  assert.deepEqual(pngSize('icons/maskable-512.png'), [512, 512]);
});

test('icon.svg: kolory tylko z tokens.css, tarcza --primary, ✓ --on-primary', () => {
  const tokens = Object.fromEntries([...read('shared/tokens.css').toString()
    .matchAll(/--([\w-]+):\s*(#[0-9A-F]{6})\b/gi)].map(([, name, value]) => [name, value]));
  const svg = read('icons/icon.svg').toString();
  const colors = [...svg.matchAll(/#[0-9A-F]{6}\b/gi)].map(([color]) => color);
  assert.deepEqual(colors.filter((color) => !Object.values(tokens).includes(color)), []);
  assert.ok(svg.includes(`fill="${tokens.primary}"`), 'tarcza --primary');
  assert.ok(svg.includes(`stroke="${tokens['on-primary']}"`), '✓ --on-primary');
});
