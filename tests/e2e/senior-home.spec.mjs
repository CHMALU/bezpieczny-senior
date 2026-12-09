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

test('pulpit: duży zegar i data po polsku, odświeżane razem z paskiem stanu', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 9, 7, 5, 50) });
  await page.goto('senior/?demo=1');
  const widget = page.locator('[data-clock-widget]');
  await expect(widget).toContainText('07:05');
  await expect(widget).toContainText('środa, 9 grudnia');
  await page.clock.runFor(15_000);
  await expect(widget).toContainText('07:06');
  await expect(page.locator('[data-clock]')).toHaveText('07:06');
  await expectNoA11yViolations(page);
});

test('zegary: czcionka systemowa z cyframi stałej szerokości (bez przekreślonego zera Atkinsona)', async ({ page }) => {
  await page.goto('senior/?demo=1');
  for (const selector of ['[data-clock]', '[data-widget-time]']) {
    const style = await page.locator(selector).evaluate((el) => {
      const s = getComputedStyle(el);
      return { family: s.fontFamily, numeric: s.fontVariantNumeric };
    });
    expect(style, selector).toEqual({ family: 'system-ui, sans-serif', numeric: 'tabular-nums' });
  }
});

test('podwójne kliknięcie ikony otwiera tylko ekran główny', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await page.getByRole('button', { name: COPY.appName, exact: true }).dblclick();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/home$/);
});

test('podwójne dotknięcie w jednym miejscu z detail = 1 (jak w Safari) nie klika w nowy ekran', async ({ page }) => {
  await page.goto('senior/?demo=1');
  const box = await page.getByRole('button', { name: COPY.appName, exact: true }).boundingBox();
  const point = [box.x + box.width / 2, box.y + box.height / 2];
  // Dotknięcie w punkcie: pointerdown z typem touch i click z detail = 1; zwraca akcję trafionego elementu.
  const tapAt = ([x, y]) => page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    const init = { bubbles: true, cancelable: true, clientX: px, clientY: py };
    el.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'touch' }));
    el.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
    return el.closest('[data-action]')?.dataset.action ?? null;
  }, [x, y]);
  expect(await tapAt(point)).toBe('open-app');
  // Drugie dotknięcie trafia w przycisk ekranu głównego, który leży w miejscu ikony (który, zależy od układu pulpitu).
  const screenOf = { 'open-helper': 'helper', 'open-inbox': 'inbox', 'call-anna': 'call' };
  const second = await tapAt(point);
  expect(Object.keys(screenOf)).toContain(second);
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await page.waitForTimeout(450); // po przerwie to już nowe dotknięcie
  await tapAt(point);
  await expect(page.locator(`[data-screen=${screenOf[second]}]`)).toBeVisible();
});

test('klawiatura: Enter i Spacja działają także tuż po zmianie ekranu', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await page.getByRole('button', { name: COPY.appName, exact: true }).press('Enter');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await page.getByRole('button', { name: COPY.btnHelp }).press(' ');
  await expect(page.locator('[data-screen=helper]')).toBeVisible();
});

test('„Wróć” po wejściu prosto na #/helper prowadzi na ekran główny, nie wychodzi z aplikacji', async ({ page }) => {
  await page.goto('senior/?demo=1#/helper');
  const length = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/\?demo=1#\/home$/);
  expect(await page.evaluate(() => history.length)).toBe(length); // zastąpiony wpis, nie nowy
});

test('„Wróć” liczy wpisy zgodnie ze Wstecz i Dalej przeglądarki', async ({ page }) => {
  const helper = page.locator('[data-screen=helper]');
  const home = page.locator('[data-screen=home]');
  const back = page.getByRole('button', { name: COPY.btnBack });
  await page.goto('senior/?demo=1#/helper'); // wpis startowy
  await page.evaluate(() => { location.hash = '#/home'; }); // wpis dodany przez przeglądarkę
  await expect(home).toBeVisible();
  await page.getByRole('button', { name: COPY.btnHelp }).click(); // wpis dodany przez aplikację
  await back.click(); // history.back()
  await expect(home).toBeVisible();
  await page.goForward(); await expect(helper).toBeVisible();
  await page.goBack(); await expect(home).toBeVisible();
  await page.goBack(); await expect(helper).toBeVisible(); // znów wpis startowy
  await back.click(); // przed nim nie ma wpisów aplikacji: #/home w miejscu bieżącego wpisu
  await expect(home).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/\?demo=1#\/home$/);
});

test('Wstecz między wpisami z tą samą trasą też uaktualnia głębokość wpisu', async ({ page }) => {
  const depth = () => page.evaluate(() => history.state?.depth);
  await page.goto('senior/?demo=1');
  await page.evaluate(() => { location.hash = '#/nieznana'; }); // nowy wpis, przekierowany na #/launcher
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  expect(await depth()).toBe(1);
  await page.goBack(); // ta sama trasa: popstate bez hashchange
  expect(await depth()).toBe(0);
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  expect(await depth()).toBe(1); // wpis nad startowym, a nie nad nieaktualnym licznikiem
});
