import { test, expect } from '@playwright/test';
import { expectNoA11yViolations } from './helpers.mjs';
import { COPY, SENIOR } from '../../shared/data.js';

test('pulpit → ekran główny → Pomocnik → Wstecz', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: 'Bezpieczny Senior' }).click();
  const home = page.locator('[data-screen=home]');
  await expect(home).toContainText(SENIOR.name); await expect(home).toContainText(COPY.protected);
  for (const n of [COPY.btnHelp, COPY.btnMessages, COPY.btnCallAnna]) await expect(page.getByRole('button', { name: n })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(page.locator('[data-screen=helper]')).toContainText(COPY.helperText);
  await page.goBack(); await expect(home).toBeVisible();
  await expect(page.locator('[data-clock]')).toHaveText(/^\d{2}:\d{2}$/);
});

test('rozmiary dla seniora', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  const h = await page.locator('[data-screen=home] button').evaluateAll(b => b.map(e => e.getBoundingClientRect().height));
  expect(h).toHaveLength(3); // bez przycisków Math.min() = Infinity i test przechodzi na pusto
  expect(Math.min(...h)).toBeGreaterThanOrEqual(64);
  expect(parseFloat(await page.evaluate(() => getComputedStyle(document.body).fontSize))).toBeGreaterThanOrEqual(20);
});

test('pulpit: sześć ogólnych ikon bez akcji i jeden przycisk aplikacji', async ({ page }) => {
  await page.goto('senior/?demo=1');
  const launcher = page.locator('[data-screen=launcher]');
  for (const label of Object.values(COPY.launcherApps)) await expect(launcher.getByText(label, { exact: true })).toBeVisible();
  await expect(launcher.getByRole('button')).toHaveCount(1);
  await expect(launcher.getByRole('button', { name: COPY.appName, exact: true })).toHaveAttribute('data-action', 'open-app');
});

test('Pomocnik: tytuł, tekst i „Wróć” do ekranu głównego, dostępność', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  const helper = page.locator('[data-screen=helper]');
  await expect(helper.getByRole('heading', { name: COPY.helperTitle })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/home$/);
});

test('wejście: #/launcher, #/home, #/helper zostają, inna trasa lub jej brak → #/launcher', async ({ page }) => {
  for (const [hash, screen] of [['#/launcher', 'launcher'], ['#/home', 'home'], ['#/helper', 'helper']]) {
    await page.goto('about:blank');
    await page.goto(`senior/?demo=1${hash}`);
    await expect(page.locator(`[data-screen=${screen}]`)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`\\?demo=1${hash}$`));
  }
  for (const hash of ['', '#/call', '#/blocked', '#/thread/scam-inpost', '#/nieznana']) {
    await page.goto('about:blank');
    await page.goto(`senior/?demo=1${hash}`);
    await expect(page.locator('[data-screen=launcher]')).toBeVisible();
    await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  }
});

test('zmiana adresu na nieznaną trasę prowadzi na pulpit', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/nieznana'; });
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
});

test('zegar HH:MM z zerem z przodu, odświeżany co 15 s; powitanie z pory dnia', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 9, 7, 5, 50) });
  await page.goto('senior/?demo=1#/home');
  const clock = page.locator('[data-clock]');
  await expect(clock).toHaveText('07:05');
  await expect(page.locator('[data-screen=home] h1')).toHaveText(`${COPY.greetingDay}, ${SENIOR.name}`);
  await page.clock.runFor(15_000);
  await expect(clock).toHaveText('07:06');
  await expect(clock).toHaveAttribute('datetime', '07:06');
});
