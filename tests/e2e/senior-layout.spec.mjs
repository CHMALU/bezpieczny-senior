import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { coveredByBanner, gotoStep, stubVoice } from './helpers.mjs';

// Projekt phone-small (360×640): Review Focus 2.
test('mały telefon: bez przewijania w poziomie, trzy przyciski ekranu głównego w całości widoczne', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  const { scrollWidth, innerWidth } = await page.evaluate(() =>
    ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  for (const n of [COPY.btnHelp, COPY.btnMessages, COPY.btnCallAnna]) {
    await expect(page.getByRole('button', { name: n })).toBeInViewport({ ratio: 1 });
  }
});

test('mały telefon: pulpit i Pomocnik bez przewijania w poziomie', async ({ page }) => {
  for (const screen of ['launcher', 'helper']) {
    await page.goto('about:blank');
    await page.goto(`senior/?demo=1#/${screen}`);
    await expect(page.locator(`[data-screen=${screen}]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.getByRole('button', { name: COPY.btnBack })).toBeInViewport({ ratio: 1 });
});

test('mały telefon: ekrany scenariusza bez przewijania w poziomie', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  const screenOf = { sms: 'home', reported: 'inbox' };
  for (const step of ['sms', 'inbox', 'thread', 'blocked', 'call', 'reported']) {
    await page.evaluate((s) =>
      new BroadcastChannel('bezpieczny-senior').postMessage({ type: 'cmd.goto', payload: { step: s } }), step);
    await expect(page.locator(`[data-screen=${screenOf[step] ?? step}]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), step).toBe(true);
  }
});

test('mały telefon: pod banerem trzy przyciski ekranu głównego, ikona aplikacji i „Wróć” w całości widoczne', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // układ po wjeździe banera, bez czekania na animację
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'sms'); await expect(page.locator('[data-banner]')).toBeVisible();
  for (const n of [COPY.btnHelp, COPY.btnMessages, COPY.btnCallAnna]) {
    await expect(page.getByRole('button', { name: n })).toBeInViewport({ ratio: 1 });
  }
  expect(await coveredByBanner(page)).toEqual([]);
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(page.getByRole('button', { name: COPY.btnBack })).toBeInViewport({ ratio: 1 });
  expect(await coveredByBanner(page)).toEqual([]);
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(page.getByRole('button', { name: COPY.appName, exact: true })).toBeInViewport({ ratio: 1 });
  expect(await coveredByBanner(page)).toEqual([]);
});

test('mały telefon: „Wróć” i 🔊 „Przeczytaj” w jednym wierszu, bez przewijania w poziomie', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // układ bez wejścia ekranu w trakcie pomiaru
  await stubVoice(page);
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'thread');
  const back = page.getByRole('button', { name: COPY.btnBack });
  const speak = page.getByRole('button', { name: COPY.btnSpeak });
  for (const button of [back, speak]) await expect(button).toBeInViewport({ ratio: 1 });
  expect((await speak.boundingBox()).y).toBe((await back.boundingBox()).y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
