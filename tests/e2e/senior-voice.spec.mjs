import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { expectNoA11yViolations, gotoStep, navTop, openStandalone, sendCommand, stubVoice } from './helpers.mjs';

// Głos czytający ostrzeżenie. Synteza mowy podmieniona (stubVoice): nic nie mówi, zapisuje wypowiedzi w __spoken.
const spoken = (page) => page.evaluate(() => window.__spoken);
const cancels = (page) => page.evaluate(() => window.__cancels);
const screen = (page, name) => page.locator(`[data-screen=${name}]`);
const speakButton = (page) => page.getByRole('button', { name: COPY.btnSpeak });

// Błędy JS strony zbierane od początku testu.
function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test.describe('polski głos', () => {
  test.beforeEach(async ({ page }) => { await stubVoice(page); });

  test('tryb demo: wejście do rozmowy oszustwa czyta ostrzeżenie raz', async ({ page }) => {
    await page.goto('senior/?demo=1#/home');
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
  });

  // Kanał magistrali jest wspólny dla całej przeglądarki: druga karta z prototypem dostaje te same polecenia panelu.
  test('tryb demo: karta w tle nie czyta ostrzeżenia sama', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    });
    await page.goto('senior/?demo=1#/home');
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    expect(await spoken(page)).toEqual([]);
  });

  test('tryb demo: CMD.VOICE {enabled:false} wyłącza czytanie automatyczne, {enabled:true} włącza', async ({ page }) => {
    await page.goto('senior/?demo=1#/home');
    await sendCommand(page, 'cmd.voice', { enabled: false });
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    expect(await spoken(page)).toEqual([]);
    await sendCommand(page, 'cmd.voice', { enabled: true });
    await sendCommand(page, 'cmd.reset');
    await expect(screen(page, 'launcher')).toBeVisible();
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toBeVisible();
    await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
  });

  test('tryb demo: wyjście z rozmowy ucisza głos; powrót z blokady i połączenia nie czyta drugi raz', async ({ page }) => {
    await page.goto('senior/?demo=1#/home');
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
    let before = await cancels(page);
    await page.getByRole('button', { name: SCAM_SMS.link }).click();
    await expect(screen(page, 'blocked')).toBeVisible();
    expect(await cancels(page)).toBe(before + 1);
    await page.getByRole('button', { name: COPY.btnBack }).click();
    await expect(screen(page, 'thread')).toBeVisible();
    await page.getByRole('button', { name: COPY.btnCallAnna }).click();
    await page.getByRole('button', { name: COPY.btnHangUp }).click();
    await expect(screen(page, 'thread')).toBeVisible();
    expect(await spoken(page)).toEqual([COPY.warningSpeech]);
    // Wyłączenie głosu w panelu ucisza czytanie; 🔊 czyta i tak (dotknięcie to wyraźna prośba).
    before = await cancels(page);
    await sendCommand(page, 'cmd.voice', { enabled: false });
    await expect.poll(() => cancels(page)).toBe(before + 1);
    await speakButton(page).click();
    expect(await spoken(page)).toEqual([COPY.warningSpeech, COPY.warningSpeech]);
    before = await cancels(page);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    expect(await cancels(page)).toBe(before + 1);
  });

  test('poza trybem demo: wejście do rozmowy nic nie czyta, dotknięcie 🔊 czyta raz', async ({ page }) => {
    await openStandalone(page);
    await gotoStep(page, 'sms'); // SMS na pulpicie
    await expect(page.locator('[data-screen=launcher] [data-badge]')).toBeVisible(); // polecenie idzie kanałem
    await page.getByRole('button', { name: COPY.inboxTitle }).click();
    await page.locator('[data-thread=scam-inpost]').click();
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    expect(await spoken(page)).toEqual([]);
    await speakButton(page).click();
    expect(await spoken(page)).toEqual([COPY.warningSpeech]);
  });

  test('🔊 w karcie Tarczy: ≥ 64 px, ikona i podpis; rozmowa mieści się nad paskiem nawigacji; dostępność', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // układ i axe bez czekania na pokaz sprawdzania
    await page.goto('senior/?demo=1#/home');
    await gotoStep(page, 'thread');
    const button = speakButton(page);
    await expect(button).toBeInViewport({ ratio: 1 });
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(64);
    await expect(button.locator('svg')).toHaveCount(1);
    await expect(button).toHaveText(COPY.btnSpeak);
    await expect(page.locator('[data-warning] [data-action=speak]')).toHaveCount(1);
    // Projektor (ramka 390×844): rozmowa z przyciskami bez przewijania w żadną stronę, przyciski nad paskiem nawigacji.
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
      innerWidth, innerHeight,
    }));
    expect(size.width).toBeLessThanOrEqual(size.innerWidth);
    expect(size.height).toBeLessThanOrEqual(size.innerHeight);
    const top = await navTop(page);
    for (const name of [COPY.btnCallAnna, COPY.btnDeleteReport]) {
      const action = page.getByRole('button', { name });
      await expect(action).toBeInViewport({ ratio: 1 });
      const box = await action.boundingBox();
      expect(box.y + box.height, name).toBeLessThanOrEqual(top);
      expect(box.height, name).toBeGreaterThanOrEqual(64);
      await expect(action.locator('svg')).toHaveCount(1);
    }
    await expectNoA11yViolations(page);
  });
});

test.describe('bez nagrań (przeglądarka bez MP3) i bez polskiego głosu (Review Focus 3)', () => {
  test.beforeEach(async ({ page }) => { await stubVoice(page, { polish: false, clips: false }); });

  test('🔊 znika, nic nie czyta, bez błędów JS', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('senior/?demo=1#/home');
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    await expect(speakButton(page)).toHaveCount(0);
    await openStandalone(page);
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    await expect(speakButton(page)).toHaveCount(0);
    expect(await spoken(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('polski głos wczytany później (voiceschanged): 🔊 pojawia się w otwartej rozmowie', async ({ page }) => {
    const errors = collectErrors(page);
    await openStandalone(page);
    await gotoStep(page, 'thread');
    await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
    await expect(speakButton(page)).toHaveCount(0);
    await page.evaluate(() => {
      window.__voices.push({ name: 'Polski', lang: 'pl-PL', localService: false, default: false, voiceURI: 'pl' });
      speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    });
    await speakButton(page).click();
    expect(await spoken(page)).toEqual([COPY.warningSpeech]);
    expect(errors).toEqual([]);
  });
});

// Komputer z projektorem: Chrome na Linuksie bez polskiego głosu syntezy. Nagrania i tak czytają, 🔊 jest.
test('bez polskiego głosu syntezy czytają nagrania: ostrzeżenie w demo i po 🔊, kroki Pomocnika', async ({ page }) => {
  const errors = collectErrors(page);
  await stubVoice(page, { polish: false });
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'thread');
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
  await speakButton(page).click();
  expect(await spoken(page)).toEqual([COPY.warningSpeech, COPY.warningSpeech]);
  const played = await page.evaluate(() => window.__played);
  expect(played).toHaveLength(2);
  expect(played[0]).toMatch(/\/bezpieczny-senior\/audio\/[a-z0-9-]+\.mp3$/);
  const file = await page.request.get(played[0]);
  expect(file.ok()).toBe(true);
  expect(file.headers()['content-type']).toMatch(/^audio\/(mpeg|mp3)\b/); // GitHub Pages: audio/mp3
  await gotoStep(page, 'help-gallery');
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(COPY.guideSteps.gallery);
  expect(errors).toEqual([]);
});

test('przeglądarka bez syntezy mowy i bez MP3: bez 🔊, scenariusz działa, bez błędów JS', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => undefined });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, get: () => undefined });
    HTMLMediaElement.prototype.canPlayType = () => '';
  });
  await page.goto('senior/?demo=1#/home');
  await gotoStep(page, 'thread');
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(speakButton(page)).toHaveCount(0);
  await page.getByRole('button', { name: SCAM_SMS.link }).click();
  await expect(screen(page, 'blocked')).toBeVisible();
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  expect(errors).toEqual([]);
});
