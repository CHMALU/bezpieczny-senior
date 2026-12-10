import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS, THREADS } from '../../shared/data.js';
import {
  IMAGE, expectNoA11yViolations, guardExternalRequests, gotoStep, imageRect, navTop, pulpitAt,
} from './helpers.mjs';

// Pulpit ze zrzutu telefonu Dawida (One UI): nasza aplikacja i nasze „Wiadomości” wkomponowane w zrzut, żywy zegar
// w miejscu zamalowanego zegara widżetu. Projekt phone (390×844); mały telefon w senior-layout.spec.mjs.

const launcher = (page) => page.locator('[data-screen=launcher]');
const appButton = (page) => page.getByRole('button', { name: COPY.appName, exact: true });
const messagesButton = (page) => page.getByRole('button', { name: COPY.inboxTitle });

test('pulpit: zrzut dopasowany w całości nad paskiem nawigacji (od góry, tło poza nim), dwie ikony w slotach zrzutu, bez zapytań na zewnątrz, a11y', async ({ page }) => {
  const external = guardExternalRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // pomiary bez przesunięcia z wejścia ekranu
  const image = page.waitForResponse((r) => r.url().endsWith('/senior/assets/pulpit.jpg'));
  await page.goto('senior/?demo=1');
  await expect(launcher(page)).toBeVisible();
  const response = await image;
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/jpeg');
  expect(await page.locator('#app').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toMatch(/\/senior\/assets\/pulpit\.jpg"\)$/);

  // Kontener o proporcjach zrzutu: cały w oknie nad paskiem nawigacji, przylega do góry i do jednego z boków albo do
  // paska (contain).
  const box = await page.locator('[data-pulpit]').boundingBox();
  const app = await page.locator('#app').boundingBox();
  const height = await navTop(page);
  expect(box.width / box.height).toBeCloseTo(IMAGE.w / IMAGE.h, 2);
  expect(box.y).toBe(0);
  expect(box.width).toBeLessThanOrEqual(app.width + 0.5);
  expect(box.height).toBeLessThanOrEqual(height + 0.5);
  expect(Math.max(box.width / app.width, box.height / height)).toBeCloseTo(1, 2);

  // Środki naszych ikon w slotach zrzutu: wolne miejsce w pierwszym rzędzie i systemowe Wiadomości w doku.
  const ours = await imageRect(page, appButton(page).locator('.app-icon__tile'));
  expect(Math.abs(ours.cx - 165)).toBeLessThanOrEqual(3);
  expect(Math.abs(ours.cy - 845)).toBeLessThanOrEqual(3);
  expect(Math.abs(ours.width - 177)).toBeLessThanOrEqual(4);
  const dock = await imageRect(page, messagesButton(page).locator('.app-icon__tile'));
  expect(Math.abs(dock.cx - 538)).toBeLessThanOrEqual(3);
  expect(Math.abs(dock.cy - 2150)).toBeLessThanOrEqual(3);
  expect(Math.abs(dock.width - 165)).toBeLessThanOrEqual(4);
  for (const button of [appButton(page), messagesButton(page)]) {
    const r = await imageRect(page, button);
    expect(r.left).toBeGreaterThanOrEqual(0);
    expect(r.top).toBeGreaterThanOrEqual(0);
    expect(r.right).toBeLessThanOrEqual(IMAGE.w);
    expect(r.bottom).toBeLessThanOrEqual(IMAGE.h);
  }
  // Podpis naszej ikony biały z cieniem, jak podpisy na zrzucie.
  const label = await appButton(page).locator('.app-icon__label').evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.color, shadow: s.textShadow };
  });
  expect(label.color).toBe('rgb(255, 255, 255)');
  expect(label.shadow).not.toBe('none');

  await expectNoA11yViolations(page);
  expect(external()).toEqual([]);
});

test('pozostałe ikony ze zrzutu nie reagują', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  await expect(launcher(page)).toBeVisible();
  // Aparat, Galeria, Claude, Spotify, Wallet, Telefon i WhatsApp w doku.
  for (const [x, y] of [[415, 845], [665, 845], [415, 1140], [165, 1435], [165, 1730], [338, 2150], [738, 2150]]) {
    const [px, py] = await pulpitAt(page, x, y);
    const action = await page.evaluate(([cx, cy]) =>
      document.elementFromPoint(cx, cy)?.closest('[data-action]')?.dataset.action ?? null, [px, py]);
    expect(action, `${x},${y}`).toBeNull();
    await page.mouse.click(px, py);
  }
  await expect(launcher(page)).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
});

test('licznik „1” na ikonie Wiadomości po przyjściu SMS-a (jak przy Messengerze), znika po przeczytaniu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  const badge = messagesButton(page).locator('[data-badge]');
  await expect(badge).toHaveCount(0);
  await gotoStep(page, 'sms'); // ekran główny z banerem
  await expect(page.locator('[data-screen=home]')).toBeVisible(); // polecenie idzie kanałem: czekamy na wpis historii
  await page.goBack(); // pulpit
  await expect(launcher(page)).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible(); // baner także na pulpicie
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText(`1 ${COPY.unread}`, { useInnerText: false });
  await expect(messagesButton(page)).toHaveAccessibleName(`${COPY.inboxTitle} 1 ${COPY.unread}`);
  // Kółko na prawym górnym rogu ikony.
  const icon = await messagesButton(page).locator('.app-icon__tile').boundingBox();
  const dot = await badge.boundingBox();
  expect(dot.x + dot.width / 2).toBeGreaterThan(icon.x + icon.width * 0.75);
  expect(dot.y + dot.height / 2).toBeLessThan(icon.y + icon.height * 0.25);
  await expectNoA11yViolations(page);
  await gotoStep(page, 'thread');
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(launcher(page)).toBeVisible();
  await expect(badge).toHaveCount(0);
  await expect(page.getByRole('button', { name: COPY.inboxTitle, exact: true })).toBeVisible();
});

test('„Wiadomości” na pulpicie → wspólna lista SMS i WhatsApp z etykietami źródeł, także w rozmowie', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // axe bez czekania na wejście ekranu
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'sms');
  await expect(page.locator('[data-banner]')).toBeVisible(); // polecenie idzie kanałem: czekamy na wpis historii
  await page.goBack(); // pulpit
  await messagesButton(page).click();
  const inbox = page.locator('[data-screen=inbox]');
  await expect(inbox).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/inbox$/);
  await expect(inbox.getByRole('heading', { level: 1 })).toHaveText(COPY.inboxTitle);
  await expect(inbox).toContainText(COPY.inboxSources);
  await expect(inbox.locator(`[data-thread=${SCAM_SMS.id}] [data-source]`)).toHaveText(SCAM_SMS.source);
  for (const t of THREADS) await expect(inbox.locator(`[data-thread=${t.id}] [data-source]`)).toHaveText(t.source);
  await expectNoA11yViolations(page);
  await inbox.locator('[data-thread=anna]').click();
  await expect(page.locator('[data-screen=thread] [data-source]')).toHaveText('WhatsApp');
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await inbox.locator(`[data-thread=${SCAM_SMS.id}]`).click();
  await expect(page.locator('[data-screen=thread]')).toContainText(SCAM_SMS.text);
  await expect(page.locator('[data-screen=thread] [data-source]')).toHaveText('SMS');
});

test('żywy zegar pulpitu: HH:MM i data po angielsku w miejscu zegara ze zrzutu, razem z paskiem stanu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 11, 9, 7, 5, 50) });
  await page.goto('senior/?demo=1');
  const time = page.locator('[data-widget-time]');
  const date = page.locator('[data-widget-date]');
  await expect(time).toHaveText(/^\d{2}:\d{2}$/);
  await expect(time).toHaveText('07:05');
  await expect(date).toHaveText('Wed, December 9');
  await page.clock.runFor(15_000);
  await expect(time).toHaveText('07:06');
  await expect(time).toHaveAttribute('datetime', '07:06');
  await expect(page.locator('[data-clock]')).toHaveText('07:06');
  // Zegar widżetu ze zrzutu: data y 476–509, godzina y 546–646, oba wyrównane do prawej przy x ≈ 961.
  const d = await imageRect(page, date);
  const t = await imageRect(page, time);
  for (const r of [d, t]) expect(Math.abs(r.right - 962)).toBeLessThanOrEqual(12);
  expect(d.bottom).toBeLessThanOrEqual(t.top + 8);
  expect(d.top).toBeGreaterThan(440);
  expect(t.bottom).toBeLessThan(700);
  expect(t.height).toBeGreaterThan(110); // duża godzina, jak na zrzucie (cyfry 100 px)
  const style = await time.evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.color, align: getComputedStyle(el.parentElement).textAlign, numeric: s.fontVariantNumeric };
  });
  expect(style).toEqual({ color: 'rgb(255, 255, 255)', align: 'right', numeric: 'tabular-nums' });
});

test('przejście z ikony: ekran główny i lista rosną z ikony, pod spodem do końca zrzut', async ({ page }) => {
  await page.goto('senior/?demo=1');
  for (const [action, screen] of [['open-app', 'home'], ['open-inbox', 'inbox']]) {
    await page.evaluate(() => { location.hash = '#/launcher'; });
    await expect(launcher(page)).toBeVisible();
    const during = await page.evaluate((name) => {
      document.querySelector(`[data-action="${name}"]`).click();
      return document.getElementById('app').dataset.surface;
    }, action);
    expect(during, action).toBe('wallpaper');
    await expect(page.locator(`[data-screen=${screen}]`)).toHaveAttribute('data-enter', 'grow');
    await expect(page.locator('#app')).toHaveAttribute('data-surface', 'app');
  }
});
