import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { SCAN_MS, CHECK_STEP_MS } from '../../shared/scenario.js';
import { expectNoA11yViolations, installClock, pauseClock, sendCommand, gotoStep } from './helpers.mjs';

// Pokaz sprawdzania SMS-a i przejścia ekranów. Zegar stoi (pauseClock), czas płynie tylko przez runFor.
test.beforeEach(async ({ page }) => {
  await installClock(page);
  await page.goto('senior/?demo=1#/home');
  await pauseClock(page);
});

const banner = (page) => page.locator('[data-banner]');
const card = (page) => page.locator('[data-warning]');

// Stan każdego z trzech sprawdzeń w karcie: 'waiting' (jeszcze go nie widać), 'pending' (widać „Sprawdzam…”)
// albo 'done' (widać wynik).
async function expectChecks(page, states) {
  for (const [i, state] of states.entries()) {
    const row = card(page).locator(`[data-check="${i}"]`);
    await expect(row).toHaveAttribute('data-check-state', state);
    await expect(row.getByText(COPY.checks[i].pending, { exact: true })).toBeVisible({ visible: state === 'pending' });
    await expect(row.getByText(COPY.checks[i].done, { exact: true })).toBeVisible({ visible: state === 'done' });
  }
}

async function openScamThreadFromInbox(page) {
  await gotoStep(page, 'inbox');
  await page.locator('[data-thread=scam-inpost]').click();
  await expect(page.locator('[data-screen=thread]')).toContainText(SCAM_SMS.text);
}

test('baner: przez SCAN_MS „Tarcza sprawdza wiadomość…”, potem „Podejrzana wiadomość”', async ({ page }) => {
  await gotoStep(page, 'sms');
  await expect(banner(page)).toHaveAttribute('data-banner-phase', 'scanning');
  await expect(banner(page).getByText(COPY.bannerScanning)).toBeVisible();
  await expect(banner(page).getByText(COPY.bannerTitle)).toBeHidden();
  await page.clock.runFor(SCAN_MS - 1);
  await expect(banner(page)).toHaveAttribute('data-banner-phase', 'scanning');
  await page.clock.runFor(1);
  await expect(banner(page)).toHaveAttribute('data-banner-phase', 'done');
  await expect(banner(page).getByText(COPY.bannerTitle)).toBeVisible();
  await expect(banner(page).getByText(SCAM_SMS.from)).toBeVisible();
  await expect(banner(page).getByText(COPY.bannerScanning)).toBeHidden();
});

test('dotknięcie banera w trakcie sprawdzania otwiera rozmowę', async ({ page }) => {
  await gotoStep(page, 'sms');
  await expect(banner(page)).toHaveAttribute('data-banner-phase', 'scanning');
  await banner(page).click();
  await expect(page.locator('[data-screen=thread]')).toContainText(SCAM_SMS.text);
  await expect(banner(page)).toHaveCount(0);
});

test('karta ostrzeżenia: tytuł od razu, sprawdzenia po kolei co CHECK_STEP_MS', async ({ page }) => {
  await openScamThreadFromInbox(page);
  await expect(card(page).getByText(COPY.warningTitle)).toBeVisible();
  await expectChecks(page, ['pending', 'waiting', 'waiting']);
  await page.clock.runFor(CHECK_STEP_MS);
  await expectChecks(page, ['done', 'pending', 'waiting']);
  await page.clock.runFor(CHECK_STEP_MS);
  await expectChecks(page, ['done', 'done', 'pending']);
  await page.clock.runFor(CHECK_STEP_MS);
  await expectChecks(page, ['done', 'done', 'done']);
});

test('przyciski rozmowy działają w trakcie sprawdzania', async ({ page }) => {
  await openScamThreadFromInbox(page);
  await expectChecks(page, ['pending', 'waiting', 'waiting']);
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(page.locator('[data-screen=inbox]')).toContainText(COPY.reportedText);
});

test('kolejne wejścia do rozmowy: karta od razu pełna (Wróć w trakcie, po rozmowie)', async ({ page }) => {
  await openScamThreadFromInbox(page);
  await page.clock.runFor(CHECK_STEP_MS);
  await expectChecks(page, ['done', 'pending', 'waiting']);
  await page.getByRole('button', { name: COPY.btnBack }).click(); // wyjście w trakcie sekwencji
  await page.locator('[data-thread=scam-inpost]').click();
  await expectChecks(page, ['done', 'done', 'done']);
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(page.locator('[data-screen=thread]')).toBeVisible();
  await expectChecks(page, ['done', 'done', 'done']);
});

test('po „Od nowa” baner i karta znowu pokazują sprawdzanie', async ({ page }) => {
  await gotoStep(page, 'thread');
  await page.clock.runFor(3 * CHECK_STEP_MS);
  await expectChecks(page, ['done', 'done', 'done']);
  await sendCommand(page, 'cmd.reset');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await gotoStep(page, 'sms');
  await expect(banner(page)).toHaveAttribute('data-banner-phase', 'scanning');
  await gotoStep(page, 'thread');
  await expectChecks(page, ['pending', 'waiting', 'waiting']);
});

// Animacje wejścia ekranu zaraz po akcji (w tym samym zadaniu, więc żadna się jeszcze nie skończyła): czasy w ms.
const enterDurations = (page, action) => page.evaluate((name) => {
  document.querySelector(`[data-action="${name}"]`).click();
  return document.querySelector('[data-screen]').getAnimations().map((a) => a.effect.getTiming().duration);
}, action);

test('przejścia ekranów do 300 ms; odświeżenie tego samego ekranu nie powtarza wejścia', async ({ page }) => {
  for (const [route, action] of [['#/launcher', 'open-app'], ['#/home', 'open-helper'], ['#/launcher', 'open-inbox']]) {
    await page.evaluate((r) => { location.hash = r; }, route);
    await expect(page.locator(`[data-action="${action}"]`)).toBeVisible();
    const durations = await enterDurations(page, action);
    expect(durations.length, action).toBeGreaterThan(0);
    for (const ms of durations) expect(ms, action).toBeLessThanOrEqual(300);
  }
  // Pulpit z licznikiem „1”, potem skok panelu na krok „Pulpit”: ten sam ekran przebudowany (bez licznika), ale bez
  // animacji wejścia.
  await gotoStep(page, 'sms');
  await page.evaluate(() => { location.hash = '#/launcher'; });
  const launcher = page.locator('[data-screen=launcher]');
  await expect(page.locator('[data-badge]')).toBeVisible();
  await launcher.evaluate((el) => { el.dataset.old = ''; });
  await gotoStep(page, 'launcher');
  await expect(page.locator('[data-badge]')).toHaveCount(0);
  await expect(launcher).not.toHaveAttribute('data-old');
  expect(await launcher.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('otwarcie aplikacji: tapeta pod rosnącym ekranem do końca wzrostu; przebudowa w trakcie go kończy', async ({ page }) => {
  const app = page.locator('#app');
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(app).toHaveAttribute('data-surface', 'wallpaper');
  const during = await page.evaluate(() => {
    document.querySelector('[data-action="open-app"]').click();
    return document.getElementById('app').dataset.surface;
  });
  expect(during).toBe('wallpaper');
  await expect(page.locator('[data-screen=home]')).toHaveAttribute('data-enter', 'grow');
  await expect(app).toHaveAttribute('data-surface', 'app'); // po końcu animacji
  // Wzrost zatrzymany w połowie (ekran główny po zatrzymanym oszustwie), a skok panelu na „Ekran główny” przebudowuje
  // ten sam ekran (podsumowanie Tarczy): tło aplikacji od razu.
  await gotoStep(page, 'thread');
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(app).toHaveAttribute('data-surface', 'wallpaper');
  await page.evaluate(() => {
    document.querySelector('[data-action="open-app"]').click();
    document.getAnimations().forEach((a) => a.pause());
  });
  expect(await app.getAttribute('data-surface')).toBe('wallpaper');
  await expect(page.locator('[data-screen=home]')).toContainText(COPY.shieldStopped);
  await gotoStep(page, 'home');
  await expect(page.locator('[data-screen=home]')).toContainText(COPY.shieldSummary);
  await expect(app).toHaveAttribute('data-surface', 'app');
});

test.describe('prefers-reduced-motion: reduce', () => {
  test.use({ reducedMotion: 'reduce' });

  test('baner od razu z wynikiem, karta od razu pełna, ekrany bez animacji', async ({ page }) => {
    await gotoStep(page, 'sms');
    await expect(banner(page)).toHaveAttribute('data-banner-phase', 'done');
    await expect(banner(page).getByText(COPY.bannerTitle)).toBeVisible();
    await expect(banner(page).getByText(COPY.bannerScanning)).toBeHidden();
    await banner(page).click();
    await expectChecks(page, ['done', 'done', 'done']);
    const thread = page.locator('[data-screen=thread]');
    expect(await thread.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await enterDurations(page, 'tap-link')).toEqual([]);
  });

  // Stany pośrednie pokazu ustawione wprost (bez ruchu nic ich nie zmienia), żeby axe sprawdził ich kontrast.
  test('axe: faza sprawdzania banera i „Sprawdzam…” w karcie', async ({ page }) => {
    await page.clock.resume();
    await gotoStep(page, 'sms');
    await banner(page).evaluate((el) => { el.dataset.bannerPhase = 'scanning'; });
    await expect(banner(page).getByText(COPY.bannerScanning)).toBeVisible();
    await expectNoA11yViolations(page);
    await gotoStep(page, 'thread');
    await card(page).evaluate((el) => {
      el.querySelectorAll('[data-check]').forEach((row, i) => { row.dataset.checkState = ['done', 'pending', 'waiting'][i]; });
    });
    await expectChecks(page, ['done', 'pending', 'waiting']);
    await expectNoA11yViolations(page);
  });
});
