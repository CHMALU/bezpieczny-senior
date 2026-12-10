import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { COPY } from '../../shared/data.js';

// PWA: aplikacja seniora do zainstalowania (manifest, ikony) i obie strony bez internetu po jednej wizycie (sw.js).
// Tylko w tym pliku service workery działają (playwright.config.mjs domyślnie je blokuje).
test.use({ serviceWorkers: 'allow' });

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
// Kolory manifestu i paska przeglądarki z shared/tokens.css.
const TOKENS = read('shared/tokens.css');
const token = (name) => new RegExp(`--${name}:\\s*(#[0-9A-F]{6})\\b`, 'i').exec(TOKENS)[1];
const assets = () => JSON.parse(/const ASSETS = (\[[\s\S]*?\]);/.exec(read('sw.js'))[1]);

test('po jednej wizycie aplikacja seniora i widok demo działają bez internetu', async ({ page, context }) => {
  await page.goto('senior/?demo=1');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  // Sieci nie ma także dla service workera: pliku spoza pamięci nie da się pobrać.
  expect(await page.evaluate(() => fetch('nie-ma-takiego-pliku.js').then(() => 'jest', () => 'błąd sieci')))
    .toBe('błąd sieci');
  // Cała lista ASSETS jest w pamięci (adresy względem katalogu głównego strony).
  const statuses = await page.evaluate((urls) => Promise.all(urls.map((url) =>
    fetch(new URL(url, new URL('../', location.href))).then((response) => response.status, () => 0))), assets());
  expect(statuses.filter((status) => status !== 200)).toEqual([]);

  await page.reload();
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  // Telefon z sali (QR, adres bez ?demo) zaczyna od ekranu startowego, z czcionką z pamięci.
  await page.goto('senior/');
  await expect(page.locator('[data-screen=start]')).toBeVisible();
  expect(await page.evaluate(async () =>
    (await document.fonts.load('20px "Atkinson Hyperlegible Next"', 'ąęłńóśźż')).length)).toBeGreaterThan(0);
  // Widok demo: panel i telefon w ramce.
  await page.goto('');
  await expect(page.getByRole('region', { name: COPY.demoTitle })).toBeVisible();
  await expect(page.frameLocator(`iframe[title="${COPY.demoPhoneSenior}"]`).locator('[data-screen=launcher]'))
    .toBeVisible();
});

// Prezenter widzi, że jedna wizyta z siecią wystarczyła. Notka mieści się w panelu także w najciaśniejszym oknie
// projektora (1280×600, bez przewijania).
test('widok demo: po instalacji service workera w panelu „Gotowe do pracy bez internetu”, okno 1280×600 bez przewijania', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('');
  const note = page.getByRole('region', { name: COPY.demoTitle }).getByText(COPY.demoOffline);
  await expect(note).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state))
    .toMatch(/^activat(ing|ed)$/);
  await expect(note).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(COPY.footer)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(600);
  // Notka jest tylko w panelu, nie w telefonie.
  await expect(page.frameLocator(`iframe[title="${COPY.demoPhoneSenior}"]`).getByText(COPY.demoOffline)).toHaveCount(0);
});

test('manifest: nazwa, adresy, wygląd z tokens.css, ikony PNG; strona seniora go podaje', async ({ page, request }) => {
  const response = await request.get('senior/manifest.webmanifest');
  expect(response.status()).toBe(200);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: COPY.appName,
    short_name: COPY.appName,
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: token('bg'),
    theme_color: token('primary'),
  });
  expect(manifest.icons.map(({ sizes, purpose = 'any' }) => `${sizes} ${purpose}`))
    .toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
  for (const icon of manifest.icons) {
    const png = await request.get(new URL(icon.src, response.url()).href);
    expect(png.status(), icon.src).toBe(200);
    expect(png.headers()['content-type'], icon.src).toBe('image/png');
  }

  await page.goto('senior/');
  expect(await page.locator('link[rel=manifest]').evaluate((link) => link.href)).toBe(response.url());
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', token('primary'));
  await expect(page.locator('meta[name=apple-mobile-web-app-capable]')).toHaveAttribute('content', 'yes');
  const touchIcon = await request.get(await page.locator('link[rel=apple-touch-icon]').evaluate((link) => link.href));
  expect(touchIcon.status()).toBe(200);
  expect(touchIcon.headers()['content-type']).toBe('image/png');
  // Chromium sam czyta manifest bez błędów i uznaje aplikację za możliwą do zainstalowania.
  const cdp = await page.context().newCDPSession(page);
  expect((await cdp.send('Page.getAppManifest')).errors).toEqual([]);
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
});
