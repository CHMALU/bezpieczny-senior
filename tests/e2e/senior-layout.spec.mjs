import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import {
  IMAGE, PULPIT_BUTTONS, coveredByBanner, expectHomeEndAboveNav, expectHomeTopAboveNav, expectNoA11yViolations, gotoStep,
  imageRect, navTop, openAppWithBanner, stubVoice,
} from './helpers.mjs';

// Projekt phone-small (360×640): Review Focus 2.
test('mały telefon: bez przewijania w poziomie, Tarcza i „Pomóż mi” bez przewijania, reszta nad paskiem po przewinięciu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // pomiary bez przesunięcia z wejścia ekranu
  await page.goto('senior/?demo=1#/home');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  const { scrollWidth, innerWidth } = await page.evaluate(() =>
    ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  await expectHomeTopAboveNav(page);
  await expectHomeEndAboveNav(page);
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
  const screenOf = { sms: 'launcher', reported: 'inbox' };
  for (const step of ['sms', 'inbox', 'thread', 'blocked', 'call', 'reported', 'home']) {
    await page.evaluate((s) =>
      new BroadcastChannel('bezpieczny-senior-2').postMessage({ type: 'cmd.goto', payload: { step: s } }), step);
    await expect(page.locator(`[data-screen=${screenOf[step] ?? step}]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), step).toBe(true);
  }
});

test('mały telefon: pod banerem ikony na pulpicie, przyciski ekranu głównego i „Wróć” w całości widoczne (nad paskiem nawigacji)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // układ po wjeździe banera, bez czekania na animację
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'sms'); await expect(page.locator('[data-banner]')).toBeVisible();
  // Pulpit: powiadomienie (wariant zwarty) nad ikonami, nie zasłania ich.
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await expect(page.getByRole('button', { name: COPY.appName, exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: COPY.inboxTitle })).toBeInViewport({ ratio: 1 });
  expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);
  await expect(page.locator('[data-banner] .banner__app')).toBeVisible(); // z wierszem aplikacji, jak powiadomienie
  await expect(page.getByText(COPY.bannerHint)).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await expectHomeTopAboveNav(page);
  expect(await coveredByBanner(page)).toEqual([]);
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(page.getByRole('button', { name: COPY.btnBack })).toBeInViewport({ ratio: 1 });
  const back = await page.getByRole('button', { name: COPY.btnBack }).boundingBox();
  expect(back.y + back.height).toBeLessThanOrEqual(await navTop(page)); // nad paskiem nawigacji, bez przewijania
  expect(await coveredByBanner(page)).toEqual([]);
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(page.getByRole('button', { name: COPY.appName, exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: COPY.inboxTitle })).toBeInViewport({ ratio: 1 });
  expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);
});

test('mały telefon: ekran główny z banerem przyszłym z pulpitu, a11y', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  await openAppWithBanner(page);
  await expectHomeTopAboveNav(page);
  expect(await coveredByBanner(page)).toEqual([]);
  await expectHomeEndAboveNav(page);
  await expectNoA11yViolations(page);
});

test('mały telefon: zrzut pulpitu cały widoczny (wysokość okna nad paskiem nawigacji, pasy po bokach), ikony w obrębie zrzutu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // pomiary bez przesunięcia z wejścia ekranu
  await page.goto('senior/?demo=1');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  const box = await page.locator('[data-pulpit]').boundingBox();
  const { width } = page.viewportSize();
  const height = await navTop(page);
  expect(box.height).toBeCloseTo(height, 0);
  expect(box.width).toBeCloseTo((height * IMAGE.w) / IMAGE.h, 0);
  expect(box.x).toBeCloseTo((width - box.width) / 2, 0);
  expect(box.y).toBe(0);
  for (const name of [COPY.appName, COPY.inboxTitle]) {
    const button = page.getByRole('button', { name, exact: true });
    await expect(button).toBeInViewport({ ratio: 1 });
    const r = await imageRect(page, button);
    expect(r.left, name).toBeGreaterThanOrEqual(0);
    expect(r.right, name).toBeLessThanOrEqual(IMAGE.w);
    expect(r.top, name).toBeGreaterThanOrEqual(0);
    expect(r.bottom, name).toBeLessThanOrEqual(IMAGE.h);
  }
  const tile = await imageRect(page, page.locator('[data-action=open-app] .app-icon__tile'));
  expect(Math.abs(tile.cx - 165)).toBeLessThanOrEqual(4);
  expect(Math.abs(tile.cy - 845)).toBeLessThanOrEqual(4);
});

test('mały telefon: rozmowa oszustwa jak w komunikatorze: po wejściu widać dymek SMS-a, „Wróć” i przyciski na dole, 🔊 „Przeczytaj” po przewinięciu w górę', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // układ bez wejścia ekranu w trakcie pomiaru
  await stubVoice(page);
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'thread');
  const back = page.getByRole('button', { name: COPY.btnBack });
  const speak = page.getByRole('button', { name: COPY.btnSpeak });
  const top = await navTop(page);
  // Rozmowa przewinięta do najnowszej wiadomości: cały dymek SMS-a nad dołem rozmowy.
  await expect(back).toBeInViewport({ ratio: 1 });
  const bubble = await page.locator('[data-bubble]').boundingBox();
  const bottom = await page.locator('.conv__bottom').boundingBox();
  const bar = await page.locator('.appbar').boundingBox();
  expect(bubble.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(bubble.y + bubble.height).toBeLessThanOrEqual(bottom.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Dół rozmowy (w miejscu pola do pisania) zostaje nad paskiem nawigacji także po przewinięciu na górę karty.
  for (const scrolled of [false, true]) {
    if (scrolled) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(speak).toBeInViewport({ ratio: 1 });
    }
    for (const name of [COPY.btnCallAnna, COPY.btnDeleteReport]) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box.y + box.height, `${name} ${scrolled}`).toBeLessThanOrEqual(top);
      expect(box.y, `${name} ${scrolled}`).toBeGreaterThanOrEqual(0);
    }
  }
  await expect(page.getByText(COPY.noReply)).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.appbar')).toBeInViewport({ ratio: 1 }); // pasek u góry też zostaje
  await expectNoA11yViolations(page);
});
