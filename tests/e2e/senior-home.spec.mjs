import { test, expect } from '@playwright/test';
import { expectHomeEndAboveNav, expectHomeTopAboveNav, expectNoA11yViolations, gotoStep } from './helpers.mjs';
import { COPY, DAUGHTER, SENIOR } from '../../shared/data.js';
import { HOME_COPY } from '../../shared/data-home.js';
import { AI_COPY, AI_LEVELS } from '../../shared/data-antyai.js';

test('pulpit → ekran główny → Pomocnik → Wstecz', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: 'Bezpieczny Senior' }).click();
  const home = page.locator('[data-screen=home]');
  await expect(home).toContainText(SENIOR.name); await expect(home).toContainText(COPY.protected);
  for (const n of [COPY.btnHelp, COPY.btnCallShort]) await expect(page.getByRole('button', { name: n, exact: true })).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(page.locator('[data-screen=helper]')).toContainText(COPY.helperIntro);
  await page.goBack(); await expect(home).toBeVisible();
  await expect(page.locator('[data-clock]')).toHaveText(/^\d{2}:\d{2}$/);
});

test('rozmiary dla seniora', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  const h = await page.locator('[data-screen=home] button').evaluateAll(b => b.map(e => e.getBoundingClientRect().height));
  // „Pomóż mi”, dwa kafelki, „Zadzwoń”; bez przycisków Math.min() = Infinity i test przechodzi na pusto
  expect(h).toHaveLength(4);
  expect(Math.min(...h)).toBeGreaterThanOrEqual(64);
  expect(parseFloat(await page.evaluate(() => getComputedStyle(document.body).fontSize))).toBeGreaterThanOrEqual(20);
});

test('pulpit: trzy przyciski, nasza aplikacja, „Facebook” (Tryb Anty-AI) i „Wiadomości” (reszta to zrzut ekranu)', async ({ page }) => {
  await page.goto('senior/?demo=1');
  const launcher = page.locator('[data-screen=launcher]');
  await expect(launcher.getByRole('button')).toHaveCount(3);
  await expect(launcher.getByRole('button', { name: 'Facebook', exact: true })).toHaveAttribute('data-action', 'open-feed');
  await expect(launcher.getByRole('button', { name: COPY.appName, exact: true })).toHaveAttribute('data-action', 'open-app');
  await expect(launcher.getByRole('button', { name: COPY.inboxTitle, exact: true }))
    .toHaveAttribute('data-action', 'open-inbox');
});

test('ekran główny: Tarcza, „Pomóż mi”, kafelki, Anna z „Zadzwoń” w karcie rodziny, Ostatnio; bez „Zadzwoń do Anny”', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // axe bez czekania na wejście ekranu
  await page.clock.install({ time: new Date(2026, 11, 10, 10, 24) });
  await page.goto('senior/?demo=1#/home');
  const home = page.locator('[data-screen=home]');
  await expect(home).toContainText('Czwartek, 10 grudnia');
  await expect(home.getByRole('button', { name: COPY.btnHelp })).toHaveAccessibleDescription(HOME_COPY.helpSub);
  await expect(home.getByRole('button', { name: COPY.btnCallAnna })).toHaveCount(0);
  for (const copy of [COPY.protected, COPY.shieldSummary, ...HOME_COPY.recentEarlier.map(({ text }) => text)]) {
    await expect(home).toContainText(copy);
  }
  for (const name of [HOME_COPY.protectionTitle, HOME_COPY.familyTitle, HOME_COPY.recentTitle]) {
    await expect(home.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  await expectHomeTopAboveNav(page);
  await expectHomeEndAboveNav(page);
  const call = home.getByRole('button', { name: COPY.btnCallShort, exact: true });
  await expect(call).toHaveAccessibleDescription(`${DAUGHTER.name} ${HOME_COPY.relation}`);
  expect((await call.boundingBox()).height).toBeGreaterThanOrEqual(64);
  await expect(call.locator('svg')).toHaveCount(1);
  await expectNoA11yViolations(page);
  await call.click();
  await expect(page.locator('[data-screen=call]')).toContainText(DAUGHTER.label);
});

test('kafelki ekranu głównego: Wiadomości → lista (z licznikiem nowych), Tryb Anty-AI → ustawienia', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1#/home');
  const home = page.locator('[data-screen=home]');
  const messages = home.getByRole('button', { name: COPY.inboxTitle, exact: true });
  const ai = home.getByRole('button', { name: AI_COPY.homeCard, exact: true });
  await expect(messages).toHaveAccessibleDescription(HOME_COPY.messagesChecked);
  await expect(ai).toHaveAccessibleDescription(AI_LEVELS.find(({ id }) => id === 'warn').short);
  for (const tile of [messages, ai]) {
    expect((await tile.boundingBox()).height).toBeGreaterThanOrEqual(64);
    await expect(tile.locator('svg').first()).toBeVisible();
  }
  await messages.click();
  await expect(page.locator('[data-screen=inbox]')).toBeVisible();
  // Lista Wiadomości to ekran główny aplikacji SMS: bez „Wróć” (systemowe Wstecz z paska wychodzi na pulpit, jak
  // z aplikacji); Wstecz przeglądarki wraca na ekran aplikacji.
  await expect(page.locator('[data-screen=inbox]').getByRole('button', { name: COPY.btnBack })).toHaveCount(0);
  await page.goBack();
  await expect(home).toBeVisible();
  await ai.click();
  await expect(page.locator('[data-screen=antyai]')).toContainText(AI_COPY.settingsLead);
  // Nowy SMS: licznik na kafelku i wpis „Ostatnio” (powiadomienie leży nad ekranem).
  await gotoStep(page, 'sms');
  await page.evaluate(() => { location.hash = '#/home'; });
  await expect(messages).toHaveAccessibleDescription(HOME_COPY.messagesNew(1));
  await expect(home).toContainText(HOME_COPY.recent.smsNew);
  await expectNoA11yViolations(page);
});

test('podsumowanie Tarczy zmienia się po zatrzymaniu oszustwa', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  const home = page.locator('[data-screen=home]');
  await expect(home).toContainText(COPY.shieldSummary);
  await gotoStep(page, 'thread');
  await expect(page.locator('[data-screen=thread]')).toBeVisible();
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(home).toContainText(COPY.shieldStopped);
  await expect(home).not.toContainText(COPY.shieldSummary);
  await expect(home.locator('.home-recent__item').first()).toContainText(HOME_COPY.recent.smsStopped);
});

test('Pomocnik: tytuł ze znaczkiem AI i „Wróć” do ekranu głównego, dostępność', async ({ page }) => {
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
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'inbox'); // lista: wpis 1
  await page.locator('[data-thread=anna]').click(); // rozmowa: wpis 2
  await expect(page.locator('[data-screen=thread]')).toBeVisible();
  const box = await page.getByRole('button', { name: COPY.navBack }).boundingBox();
  const point = [box.x + box.width / 2, box.y + box.height / 2];
  // Dotknięcie w punkcie: pointerdown z typem touch i click z detail = 1; zwraca akcję trafionego elementu.
  const tapAt = ([x, y]) => page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    const init = { bubbles: true, cancelable: true, clientX: px, clientY: py };
    el.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'touch' }));
    el.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
    return el.closest('[data-action]')?.dataset.action ?? null;
  }, [x, y]);
  expect(await tapAt(point)).toBe('nav-back');
  // Drugie dotknięcie trafia w Wstecz paska nawigacji, który leży w tym samym miejscu: bez osłony wyszłoby z listy.
  expect(await tapAt(point)).toBe('nav-back');
  await expect(page.locator('[data-screen=inbox]')).toBeVisible();
  await page.waitForTimeout(450); // po przerwie to już nowe dotknięcie
  await expect(page.locator('[data-screen=inbox]')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/inbox$/);
  await tapAt(point); // systemowe Wstecz z listy Wiadomości: na pulpit
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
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
