import { test, expect } from '@playwright/test';
import { COPY, GUIDE_PHOTO } from '../../shared/data.js';
import { GUIDE, GUIDE_STEPS, AUTO_SMS_DELAY_MS, SMS_AFTER_GUIDE_MS } from '../../shared/scenario.js';
import {
  expectNoA11yViolations, guardExternalRequests, gotoStep, installClock, navBar, navTop, pauseClock, stubVoice,
} from './helpers.mjs';

// Pomocnik („Jak wysłać zdjęcie Annie?”): rozmowa z asystentem AI i prowadzenie krok po kroku po prawdziwych ekranach.
// Projekt phone (390×844); test układu sprawdza też 360×640.

const screen = (page, name) => page.locator(`[data-screen=${name}]`);
const card = (page) => page.locator('[data-guide-card]');
const layer = (page) => page.locator('[data-guide]');
const target = (page, key) => page.locator(`[data-guide-target="${GUIDE[key].target}"]`);
// Ekran każdego kroku prowadzenia.
const SCREEN_OF = { messages: 'launcher', anna: 'inbox', add: 'thread', gallery: 'gallery', send: 'preview' };

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

// Mikrofon jest udawany: getUserMedia nie może paść ani razu.
const countMicrophone = (page) => page.addInitScript(() => {
  window.__mic = 0;
  const fake = () => { window.__mic += 1; return Promise.reject(new Error('bez mikrofonu')); };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = fake;
  navigator.getUserMedia = fake;
});

// Cel i karta w oknie, nad paskiem nawigacji i na siebie nie nachodzą (karta w końcowym położeniu: pętla klatek).
async function expectGuideLayout(page, label) {
  await expect(page.locator('[data-guide-ring]'), label).toBeVisible();
  const key = await layer(page).getAttribute('data-guide');
  await expect.poll(async () => {
    const t = await target(page, key).boundingBox();
    const c = await card(page).boundingBox();
    const nav = await navTop(page);
    const fits = (b) => b.y >= 0 && b.y + b.height <= nav + 0.5 && b.x >= 0 && b.x + b.width <= page.viewportSize().width;
    const apart = t.y + t.height <= c.y || c.y + c.height <= t.y;
    return { target: fits(t), card: fits(c), apart };
  }, { message: label }).toEqual({ target: true, card: true, apart: true });
}

// Ramka z obwódką (8 px na zewnątrz pudełka, przy pulsowaniu 12 px) cała w oknie i nad paskiem nawigacji; promień
// co najmniej 16 px.
async function expectRingInWindow(page, label) {
  await expect.poll(() => page.locator('[data-guide-ring]').evaluate((ring) => {
    const r = ring.getBoundingClientRect();
    const nav = document.querySelector('[data-navbar]').getBoundingClientRect().top;
    const out = 12;
    return {
      inside: r.left - out >= 0 && r.right + out <= innerWidth && r.bottom + out <= nav,
      radius: parseFloat(getComputedStyle(ring).borderTopLeftRadius) >= 16,
    };
  }), { message: label }).toEqual({ inside: true, radius: true });
}

// Karta Pomocnika nie zasłania elementów ekranu oznaczonych jako ważne dla kroku (np. adresata zdjęcia).
const keptCovered = (page) => page.evaluate(() => {
  const c = document.querySelector('[data-guide-card]').getBoundingClientRect();
  return [...document.querySelectorAll('[data-guide-keep]')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > c.top && r.top < c.bottom;
  }).map((el) => el.textContent.trim());
});

test('cały scenariusz dotykiem: od ekranu aplikacji do „Zdjęcie poszło do Anny”; AI widać; bez pól, linków, sieci i mikrofonu', async ({ page }) => {
  const external = guardExternalRequests(page);
  const errors = collectErrors(page);
  await countMicrophone(page);
  await page.goto('senior/?demo=1#/home');
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  const helper = screen(page, 'helper');
  await expect(helper.getByRole('heading', { name: `${COPY.helperTitle} ${COPY.aiBadge}` })).toBeVisible();
  await expect(helper.locator('.ai-badge')).toHaveText(COPY.aiBadge);
  await expect(helper.getByText(COPY.helperIntro)).toBeVisible();
  await expectNoA11yViolations(page);

  // Mikrofon: „Słucham…”, potem pytanie i odpowiedź (zdanie o AI zostaje).
  await page.getByRole('button', { name: COPY.btnListen }).click();
  await expect(helper.getByRole('status')).toContainText(COPY.helperListening);
  await expect(helper.getByText(COPY.helperAnswer)).toBeVisible();
  await expect(helper.getByText(COPY.helperQuestion)).toBeVisible();
  await expect(helper.getByText(COPY.helperIntro)).toBeVisible();
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnStartGuide }).click();

  for (const [i, key] of GUIDE_STEPS.entries()) {
    await expect(screen(page, SCREEN_OF[key]), key).toBeVisible();
    await expect(card(page)).toContainText(COPY.guideCount(i + 1, GUIDE_STEPS.length));
    await expect(card(page)).toContainText(COPY.guideSteps[key]);
    await expect(card(page).locator('.ai-badge')).toHaveText(COPY.aiBadge);
    await expect(card(page).getByRole('button', { name: COPY.btnEndGuide })).toBeVisible();
    await expectGuideLayout(page, key);
    if (key === 'messages' || key === 'gallery') await expectNoA11yViolations(page);
    await target(page, key).click();
  }

  await expect(screen(page, 'thread')).toBeVisible();
  await expect(card(page)).toContainText(COPY.guideDone);
  const sent = screen(page, 'thread').locator('[data-sent-photo]');
  await expect(sent).toBeVisible();
  await expect(sent.getByRole('img', { name: `${COPY.photoAlt} Kwiaty z działki` })).toBeVisible();
  await expect(page.locator('[data-guide-ring]')).toHaveCount(0); // koniec bez przyciemnienia
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnFinish, exact: true }).click();
  await expect(layer(page)).toHaveCount(0);
  await expect(sent).toBeVisible(); // warstwa znika, zostaje rozmowa

  await expect(page.locator('input, form, a[href]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__mic)).toBe(0);
  expect(external()).toEqual([]);
  expect(errors).toEqual([]);
});

test('podpowiedź pomija „Słucham…”; dotknięcie obok celu: łagodna podpowiedź, krok bez zmian', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1#/home');
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await page.getByRole('button', { name: COPY.helperQuestion }).click();
  await expect(screen(page, 'helper').getByText(COPY.helperAnswer)).toBeVisible();
  await expect(page.getByText(COPY.helperListening)).toHaveCount(0);
  await page.getByRole('button', { name: COPY.btnStartGuide }).click();
  await expect(card(page)).toContainText(COPY.guideSteps.messages);
  // Ikona aplikacji na pulpicie (nie cel): nic się nie otwiera, w karcie podpowiedź bez czerwieni.
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(card(page)).toContainText(COPY.guideMiss);
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(card(page)).toContainText(COPY.guideCount(1, 5));
  const hint = page.locator('[data-guide-hint]');
  const colors = await hint.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]);
  const danger = await page.evaluate(() => ['--danger', '--danger-text', '--danger-bg'].map((v) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${v})`;
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }));
  for (const c of colors) expect(danger).not.toContain(c);
  await expectGuideLayout(page, 'messages z podpowiedzią');
  // Cel dalej działa; podpowiedź znika.
  await target(page, 'messages').click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(card(page)).toContainText(COPY.guideCount(2, 5));
  await expect(hint).toHaveCount(0);
  // Obok celu na liście: rozmowa z przychodnią się nie otwiera.
  await page.locator('[data-thread=przychodnia] button').click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(hint).toBeVisible();
});

for (const [width, height] of [[390, 844], [360, 640]]) {
  test(`${width}×${height}: cel i karta Pomocnika w oknie, nad paskiem nawigacji, bez nakładania, na każdym kroku`, async ({ page }) => {
    // Z 🔊 w karcie (każdy telefon z głosem, a z nagraniami każda przeglądarka): karta najwyższa, 🔊 w niej mieści się.
    await stubVoice(page);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('senior/?demo=1#/home');
    for (const [i, key] of GUIDE_STEPS.entries()) {
      await gotoStep(page, `help-${['messages', 'anna', 'add', 'gallery', 'send'][i]}`);
      await expect(screen(page, SCREEN_OF[key])).toBeVisible();
      await expectGuideLayout(page, key);
      await expectRingInWindow(page, key);
      await expect.poll(() => keptCovered(page), { message: key }).toEqual([]); // „Wyślij”: tytuł i adresat widoczne
      // Z podpowiedzią karta jest wyższa: dalej się mieści.
      await page.mouse.click(width - 4, 20); // pasek stanu: dozwolony, bez podpowiedzi
      await expect(page.locator('[data-guide-hint]')).toHaveCount(0);
      await page.evaluate(() => document.querySelector('[data-screen] h1, [data-screen] .pulpit').click());
      await expect(page.locator('[data-guide-hint]'), key).toBeVisible();
      await expectGuideLayout(page, `${key} z podpowiedzią`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), key).toBe(true);
    }
    // Koniec: karta „Gotowe!” nie zasłania wysłanego zdjęcia.
    await gotoStep(page, 'help-sent');
    await expect(card(page)).toContainText(COPY.guideDone);
    await expect.poll(async () => {
      const s = await page.locator('[data-sent-photo]').boundingBox();
      const c = await card(page).boundingBox();
      return s.y + s.height <= c.y || c.y + c.height <= s.y;
    }).toBe(true);
    expect((await card(page).boundingBox()).y + (await card(page).boundingBox()).height).toBeLessThanOrEqual(await navTop(page));
    // Nic w karcie nie wystaje poza nią (🔊, „Zakończ”).
    const outside = await card(page).evaluate((c) => {
      const box = c.getBoundingClientRect();
      return [...c.querySelectorAll('button')].filter((b) => {
        const r = b.getBoundingClientRect();
        return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom;
      }).map((b) => b.textContent.trim());
    });
    expect(outside).toEqual([]);
  });
}

test('pasek nawigacji kończy prowadzenie i działa jak zwykle; „Zakończ pomoc” zostawia ekran', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  const home = navBar(page).getByRole('button', { name: COPY.navHome });
  const back = navBar(page).getByRole('button', { name: COPY.navBack });
  await gotoStep(page, 'help-anna');
  await home.click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(layer(page)).toHaveCount(0);
  await gotoStep(page, 'help-messages');
  await expect(layer(page)).toHaveCount(1);
  await home.click(); // na pulpicie: tylko koniec prowadzenia
  await expect(layer(page)).toHaveCount(0);
  await gotoStep(page, 'help-messages');
  await back.click();
  await expect(layer(page)).toHaveCount(0);
  await expect(screen(page, 'launcher')).toBeVisible();
  await gotoStep(page, 'help-add');
  await back.click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(layer(page)).toHaveCount(0);
  await gotoStep(page, 'help-send');
  await back.click();
  await expect(screen(page, 'gallery')).toBeVisible();
  await expect(layer(page)).toHaveCount(0);
  // „Zakończ pomoc”: ekran zostaje i działa sam (inne zdjęcie, „Wyślij”).
  await gotoStep(page, 'help-gallery');
  await card(page).getByRole('button', { name: COPY.btnEndGuide }).click();
  await expect(layer(page)).toHaveCount(0);
  await expect(screen(page, 'gallery')).toBeVisible();
  await page.getByRole('button', { name: 'Kot' }).click();
  await expect(screen(page, 'preview')).toContainText('Kot');
  await page.getByRole('button', { name: COPY.btnSend }).click();
  await expect(screen(page, 'thread').getByRole('img', { name: `${COPY.photoAlt} Kot` })).toBeVisible();
  await expect(layer(page)).toHaveCount(0);
});

test('telefon z sali: SMS nie przychodzi w trakcie Pomocnika, przychodzi SMS_AFTER_GUIDE_MS po końcu; głos tylko po 🔊', async ({ page }) => {
  await stubVoice(page);
  await installClock(page);
  await page.goto('senior/');
  await pauseClock(page);
  await page.getByRole('button', { name: COPY.btnLaunch }).click();
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await page.getByRole('button', { name: COPY.helperQuestion }).click();
  await page.getByRole('button', { name: COPY.btnStartGuide }).click();
  await expect(card(page)).toContainText(COPY.guideSteps.messages);
  await page.clock.runFor(3 * AUTO_SMS_DELAY_MS);
  await expect(page.locator('[data-banner]')).toHaveCount(0);
  await expect(page.locator('[data-badge]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__spoken)).toEqual([]); // na sali bez czytania samemu
  await card(page).getByRole('button', { name: COPY.btnSpeak }).click();
  expect(await page.evaluate(() => window.__spoken)).toEqual([COPY.guideSteps.messages]);
  await card(page).getByRole('button', { name: COPY.btnEndGuide }).click();
  await page.clock.runFor(SMS_AFTER_GUIDE_MS - 1);
  await expect(page.locator('[data-banner]')).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(page.locator('[data-banner]')).toBeVisible();
});

test('powiadomienie sprzed Pomocnika chowa się w trakcie prowadzenia i wraca po nim', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'sms');
  const banner = page.locator('[data-banner]');
  await expect(banner).toBeVisible();
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(banner).toBeVisible();
  await page.getByRole('button', { name: COPY.helperQuestion }).click();
  await page.getByRole('button', { name: COPY.btnStartGuide }).click();
  await expect(card(page)).toContainText(COPY.guideSteps.messages);
  await expect(banner).toHaveCount(0);
  await expectGuideLayout(page, 'messages z SMS-em');
  await card(page).getByRole('button', { name: COPY.btnEndGuide }).click();
  await expect(banner).toBeVisible();
  await expect(page.locator('[data-badge]')).toBeVisible();
});

test('bez polskiego głosu karta bez 🔊, reszta działa', async ({ page }) => {
  await stubVoice(page, { polish: false, clips: false });
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'help-gallery');
  await expect(card(page)).toContainText(COPY.guideSteps.gallery);
  await expect(card(page).getByRole('button', { name: COPY.btnSpeak })).toHaveCount(0);
  await target(page, 'gallery').click();
  await expect(screen(page, 'preview')).toContainText('Kwiaty z działki');
  await expect(page).toHaveURL(new RegExp(`#/gallery/${GUIDE_PHOTO}$`));
});
