import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { PULPIT_BUTTONS, coveredByBanner, expectHomeTopAboveNav, gotoStep, navTop } from './helpers.mjs';

// Powiadomienie (baner) na telefonach o różnej wysokości, także między rozmiarami projektów phone (390×844)
// i phone-small (360×640): na pulpicie nie zasłania ikon, w aplikacji karta Tarczy i „Pomóż mi” na ekranie głównym
// (który może się przewijać) i wszystkie przyciski Pomocnika mieszczą się pod nim nad paskiem nawigacji, a teksty
// paska Tarczy są w jednej linii i całe (obie fazy tej samej wysokości). Projekt phone, rozmiar okna ustawia każdy test.
const WIDTHS = [360, 390, 412];
const HEIGHTS = [640, 700, 710, 720, 730, 760, 770, 780, 800, 820, 844, 870, 915];
// Od tej wysokości powiadomienie ma wiersz aplikacji „Wiadomości • teraz” (najmocniejszy znak zwykłego powiadomienia).
const APP_ROW_MIN = 720;

// Dolna krawędź najniższego przycisku ekranu (strona nieprzewinięta).
const lowestButton = (page) => page.evaluate(() =>
  Math.max(...[...document.querySelectorAll('[data-screen] button')].map((b) => b.getBoundingClientRect().bottom)));

// Teksty paska Tarczy: [wysokość / wysokość linii, czy ucięte] dla każdego.
const shieldTexts = (page) => page.evaluate(() =>
  [...document.querySelectorAll('.banner__scan-text, .banner__title, .banner__hint')].map((el) => ({
    name: el.className,
    lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)),
    cut: el.scrollWidth > el.clientWidth,
  })));

const shieldHeight = (page) => page.locator('[data-banner] .banner__shield')
  .evaluate((el) => el.getBoundingClientRect().height);

async function expectButtonsAboveNav(page, screen) {
  await expect(page.locator(`[data-screen=${screen}]`)).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY), screen).toBe(0);
  if (screen === 'home') await expectHomeTopAboveNav(page, screen);
  else expect(await lowestButton(page), screen).toBeLessThanOrEqual(await navTop(page));
  expect(await coveredByBanner(page), screen).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), screen).toBe(true);
}

for (const width of WIDTHS) {
  for (const height of HEIGHTS) {
    test(`${width}×${height}: baner nie zasłania ikon pulpitu; przyciski aplikacji i Pomocnika pod nim nad paskiem`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' }); // układ po wjeździe banera
      await page.goto('senior/?demo=1');
      await expect(page.locator('[data-screen=launcher]')).toBeVisible();
      await gotoStep(page, 'sms');
      await expect(page.locator('[data-screen=launcher] [data-badge]')).toBeVisible();
      await expect(page.locator('[data-banner]')).toBeVisible();

      // Pulpit: ikony w oknie i niezasłonięte.
      for (const action of ['open-app', 'open-inbox']) {
        await expect(page.locator(`[data-action=${action}]`)).toBeInViewport({ ratio: 1 });
      }
      expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);

      await expect(page.locator('[data-banner] .banner__app')).toBeVisible({ visible: height >= APP_ROW_MIN });

      // Pasek Tarczy: każdy tekst w jednej linii i cały, w obu fazach ta sama wysokość.
      const done = await shieldHeight(page);
      for (const text of await shieldTexts(page)) {
        expect(text.lines, text.name).toBe(1);
        expect(text.cut, text.name).toBe(false);
      }
      await page.locator('[data-banner]').evaluate((el) => { el.dataset.bannerPhase = 'scanning'; });
      expect(await shieldHeight(page)).toBe(done);
      await page.locator('[data-banner]').evaluate((el) => { el.dataset.bannerPhase = 'done'; });

      // Aplikacja: ekran główny i Pomocnik z banerem.
      await page.getByRole('button', { name: COPY.appName, exact: true }).click();
      await expectButtonsAboveNav(page, 'home');
      await page.getByRole('button', { name: COPY.btnHelp }).click();
      await expectButtonsAboveNav(page, 'helper');
    });
  }
}
