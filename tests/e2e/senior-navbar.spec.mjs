import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { STEPS, stateForStep } from '../../shared/scenario.js';
import { expectNoA11yViolations, gotoStep, navBar, navTop, openAppWithBanner } from './helpers.mjs';

// Pasek nawigacji Androida (trzy przyciski jak w One UI): „Ekran główny” i „Wstecz” na każdym ekranie telefonu poza
// ekranem startowym. Projekty phone (390×844) i phone-small (360×640); klik w ramce widoku demo w demo-view.spec.mjs.

const screen = (page, name) => page.locator(`[data-screen=${name}]`);
// Ekran kroku z jego trasy ('#/thread/scam-inpost' → thread).
const screenOf = (step) => stateForStep(step).route.split('/')[1];
const navButton = (page, name) => navBar(page).getByRole('button', { name, exact: true });
const homeButton = (page) => navButton(page, COPY.navHome);
const backButton = (page) => navButton(page, COPY.navBack);

// Świeża aplikacja w trybie demo (pulpit, wpis 0) i skok panelu na krok.
async function openStep(page, step) {
  await page.goto('about:blank');
  await page.goto('senior/?demo=1');
  await expect(screen(page, 'launcher')).toBeVisible();
  await gotoStep(page, step);
  await expect(screen(page, screenOf(step))).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${stateForStep(step).route}$`));
}

// Po przewinięciu strony do końca: odstęp od dołu treści (zrzut pulpitu albo ekran) i od dołu najniższego przycisku
// ekranu do górnej krawędzi paska (ujemny = coś chowa się pod paskiem).
const gapsAboveNav = (page) => page.evaluate(() => {
  window.scrollTo(0, document.documentElement.scrollHeight);
  const top = document.querySelector('[data-navbar]').getBoundingClientRect().top;
  const content = document.querySelector('[data-pulpit]') ?? document.querySelector('[data-screen]');
  const buttons = [...document.querySelectorAll('[data-screen] button')].map((b) => b.getBoundingClientRect().bottom);
  return {
    content: top - content.getBoundingClientRect().bottom,
    button: buttons.length ? top - Math.max(...buttons) : null,
  };
});

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // pomiary i axe bez wejścia ekranu
});

for (const step of STEPS) {
  test(`krok „${step}”: pasek w oknie z „Ekran główny” i „Wstecz”, nic pod nim; „Ekran główny” → pulpit`, async ({ page }) => {
    await openStep(page, step);
    await expect(navBar(page)).toBeInViewport();
    const buttons = navBar(page).getByRole('button');
    await expect(buttons).toHaveCount(2);
    await expect(buttons.nth(0)).toHaveAccessibleName(COPY.navHome);
    await expect(buttons.nth(1)).toHaveAccessibleName(COPY.navBack);
    for (const button of [homeButton(page), backButton(page)]) {
      const box = await button.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }

    const gaps = await gapsAboveNav(page);
    expect(gaps.button).not.toBeNull();
    expect(gaps.button).toBeGreaterThanOrEqual(0);
    expect(gaps.content).toBeGreaterThanOrEqual(-0.5);
    await expect(navBar(page)).toBeInViewport(); // przewinięta strona: pasek dalej przyklejony do dołu okna
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const length = await page.evaluate(() => history.length);
    await homeButton(page).click();
    await expect(screen(page, 'launcher')).toBeVisible();
    await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
    if (screenOf(step) === 'launcher') expect(await page.evaluate(() => history.length)).toBe(length); // na pulpicie nic
  });
}

test('ekran startowy bez paska (jak bez paska stanu); po „Uruchom” pasek jest', async ({ page }) => {
  await page.goto('senior/');
  await expect(screen(page, 'start')).toBeVisible();
  await expect(navBar(page)).toHaveCount(0);
  await expect(page.locator('[data-navbar]')).toBeHidden();
  await page.getByRole('button', { name: COPY.btnLaunch }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(navBar(page)).toBeInViewport();
});

// „Wstecz” jak systemowe Wstecz Androida: jawna mapa ekranów, niezależna od tego, skąd przyszliśmy.
const BACK = [
  ['home', 'launcher'], ['inbox', 'launcher'], ['reported', 'launcher'], ['thread', 'inbox'],
  ['blocked', 'thread'], ['call', 'thread'],
];

for (const [step, target] of BACK) {
  test(`„Wstecz” z kroku „${step}” → ${target}`, async ({ page }) => {
    await openStep(page, step);
    await backButton(page).click();
    await expect(screen(page, target)).toBeVisible();
    await expect(screen(page, screenOf(step))).toHaveCount(0);
    if (target === 'thread') await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  });
}

test('„Wstecz” na pulpicie z powiadomieniem (krok „SMS przychodzi”) nic nie robi', async ({ page }) => {
  await openStep(page, 'sms');
  const length = await page.evaluate(() => history.length);
  await backButton(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test('„Wstecz”: Pomocnik → ekran główny, zwykła rozmowa → lista, pulpit bez zmian', async ({ page }) => {
  await page.goto('senior/?demo=1#/helper');
  await expect(screen(page, 'helper')).toBeVisible();
  await backButton(page).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/home$/);

  await page.goto('about:blank');
  await page.goto('senior/?demo=1#/inbox');
  await page.locator('[data-thread=anna]').click();
  await expect(screen(page, 'thread')).toBeVisible();
  await backButton(page).click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/inbox$/);

  await backButton(page).click(); // lista → pulpit
  await expect(screen(page, 'launcher')).toBeVisible();
  const length = await page.evaluate(() => history.length);
  await backButton(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test('„Wstecz” z połączenia i blokady, potem Wstecz przeglądarki: bez połączenia, blokady i usuniętej wiadomości (Review Focus 1)', async ({ page }) => {
  // Każdy ekran, który choć na chwilę pojawił się w widoku (także przekierowany zaraz potem).
  await page.addInitScript(() => {
    window.__screens = [];
    new MutationObserver(() => {
      const shown = document.querySelector('[data-screen]');
      const scam = shown?.dataset.screen === 'thread' && shown.textContent.includes('Oplac do dzis');
      const name = shown && `${shown.dataset.screen}${scam ? ':scam' : ''}`;
      if (name && window.__screens.at(-1) !== name) window.__screens.push(name);
    }).observe(document, { childList: true, subtree: true });
  });
  const screens = () => page.evaluate(() => window.__screens.splice(0));
  const scamThread = page.locator('[data-thread=scam-inpost]');
  await page.goto('senior/?demo=1'); // pulpit: wpis 0
  await gotoStep(page, 'inbox'); await expect(screen(page, 'inbox')).toBeVisible(); // lista: wpis 1
  await scamThread.click(); // rozmowa: wpis 2
  await page.getByRole('button', { name: COPY.btnCallAnna }).click(); // połączenie: wpis 3
  await expect(screen(page, 'call')).toBeVisible();

  // Połączenie → „Wstecz” (jak „Rozłącz”) → rozmowa; Wstecz przeglądarki: lista, nie połączenie.
  await backButton(page).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await screens();
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  expect(await screens()).toEqual(['inbox']);

  // Blokada → „Wstecz” → rozmowa; Wstecz przeglądarki: lista, nie blokada.
  await scamThread.click();
  await page.getByRole('button', { name: SCAM_SMS.link }).click();
  await expect(screen(page, 'blocked')).toBeVisible();
  await backButton(page).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await screens();
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  expect(await screens()).toEqual(['inbox']);

  // Połączenie → „Ekran główny” → pulpit; Wstecz przeglądarki: rozmowa, nie połączenie.
  await scamThread.click();
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await expect(screen(page, 'call')).toBeVisible();
  await homeButton(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await screens();
  await page.goBack(); await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  expect(await screens()).toEqual(['thread:scam']);

  // „Usuń i zgłoś”, „Wstecz” na pulpit, potem Wstecz i Dalej przeglądarki: nigdy rozmowa oszustwa ani blokada.
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await backButton(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await screens();
  await page.goForward(); await expect(screen(page, 'inbox')).toBeVisible();
  await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible();
  const seen = await screens();
  expect(seen.filter((s) => s === 'thread:scam' || s === 'blocked' || s === 'call')).toEqual([]);
  await expect(scamThread).toHaveCount(0);
});

test('pulpit: zrzut i ikony „Bezpieczny Senior” i „Wiadomości” kończą się nad paskiem', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await expect(screen(page, 'launcher')).toBeVisible();
  const top = await navTop(page);
  const pulpit = await page.locator('[data-pulpit]').boundingBox();
  expect(pulpit.y + pulpit.height).toBeLessThanOrEqual(top + 0.5);
  for (const name of [COPY.appName, COPY.inboxTitle]) {
    const button = page.getByRole('button', { name, exact: true });
    await expect(button).toBeInViewport({ ratio: 1 });
    const box = await button.boundingBox();
    expect(box.y + box.height, name).toBeLessThanOrEqual(top);
  }
});

test('ekran główny bez przewijania: „Pomóż mi” i „Zadzwoń” nad paskiem, także pod banerem (Review Focus 2)', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await expect(screen(page, 'home')).toBeVisible();
  for (const banner of [false, true]) {
    if (banner) await openAppWithBanner(page); // SMS na pulpicie, potem ikona aplikacji
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const top = await navTop(page);
    for (const name of [COPY.btnHelp, COPY.btnCallShort]) {
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const box = await button.boundingBox();
      expect(box.y + box.height, `${name}, baner: ${banner}`).toBeLessThanOrEqual(top);
    }
  }
});

test('kolory paska jak powierzchnia ekranu (pulpit, aplikacja, blokada, połączenie); fokus widoczny w pasku', async ({ page }) => {
  const colors = () => page.evaluate(() => {
    const style = (el) => ({ background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color });
    const nav = document.querySelector('[data-navbar]');
    const icon = getComputedStyle(nav.querySelector('svg')).color;
    return { app: style(document.getElementById('app')), nav: style(nav), icon };
  });
  const expected = {
    launcher: 'rgb(0, 0, 0)', home: 'rgb(251, 247, 240)', blocked: 'rgb(163, 32, 27)', call: 'rgb(11, 63, 58)',
  };
  for (const [step, background] of Object.entries(expected)) {
    await openStep(page, step);
    const { app, nav, icon } = await colors();
    expect(nav, step).toEqual(app);
    expect(nav.background, step).toBe(background);
    expect(icon, step).toBe(app.color);
  }
  await homeButton(page).focus();
  const outline = await homeButton(page).evaluate((el) => {
    const s = getComputedStyle(el);
    return { visible: el.matches(':focus-visible'), style: s.outlineStyle, width: parseFloat(s.outlineWidth),
      offset: parseFloat(s.outlineOffset) };
  });
  expect(outline.visible).toBe(true);
  expect(outline.style).toBe('solid');
  expect(outline.width).toBeGreaterThanOrEqual(2);
  expect(outline.width + outline.offset).toBeLessThanOrEqual(0); // obwódka w obrębie przycisku, nie ucięta u dołu okna
});

test('axe bez naruszeń z paskiem: pulpit, ekran główny, blokada', async ({ page }) => {
  for (const step of ['launcher', 'home', 'blocked']) {
    await openStep(page, step);
    await expect(navBar(page)).toBeVisible();
    await expectNoA11yViolations(page);
  }
});
