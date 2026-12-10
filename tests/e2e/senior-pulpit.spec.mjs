import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS, THREADS } from '../../shared/data.js';
import {
  IMAGE, PULPIT_BUTTONS, coveredByBanner, expectNoA11yViolations, guardExternalRequests, gotoStep, imageRect, navTop,
  openAppWithBanner, pulpitAt,
} from './helpers.mjs';

// Pulpit ze zrzutu prawdziwego telefonu (One UI): nasza aplikacja i nasze „Wiadomości” wkomponowane w zrzut, żywy zegar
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
  // Zrzut, a pod nim (poza zrzutem, zamiast czarnych pasów) ten sam zrzut rozmyty.
  expect(await page.locator('#app').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toMatch(/\/senior\/assets\/pulpit\.jpg"\), url\("[^"]*\/senior\/assets\/pulpit-tlo\.jpg"\)$/);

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
  await gotoStep(page, 'sms'); // SMS przychodzi na pulpicie
  await expect(badge).toBeVisible(); // polecenie idzie kanałem: czekamy na licznik
  await expect(launcher(page)).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible();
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
  await expect(page.locator('[data-banner]')).toBeVisible(); // polecenie idzie kanałem: czekamy na baner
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

test('żywy zegar pulpitu: HH:MM i data po polsku w miejscu zegara ze zrzutu, razem z paskiem stanu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 11, 9, 7, 5, 50) });
  await page.goto('senior/?demo=1');
  const time = page.locator('[data-widget-time]');
  const date = page.locator('[data-widget-date]');
  await expect(time).toHaveText(/^\d{2}:\d{2}$/);
  await expect(time).toHaveText('07:05');
  await expect(date).toHaveText('śr., 9 grudnia');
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

// SMS przychodzi na pulpicie jako zwykłe powiadomienie Androida (One UI), zanim senior wejdzie do aplikacji.
const banner = (page) => page.locator('[data-banner]');

test('krok „SMS przychodzi”: powiadomienie na pulpicie (nadawca, początek treści, Tarcza), licznik „1”, a11y', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // od razu wynik sprawdzania
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'sms');
  await expect(launcher(page)).toBeVisible();
  await expect(banner(page)).toHaveCount(1);
  await expect(banner(page)).toBeVisible();
  await expect(messagesButton(page).locator('[data-badge]')).toHaveText(`1 ${COPY.unread}`, { useInnerText: false });
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  // Wiersz aplikacji: ikona Wiadomości, „Wiadomości • teraz” (ozdoba dla czytnika ukryta).
  const app = banner(page).locator('.banner__app');
  await expect(app).toHaveAttribute('aria-hidden', 'true');
  await expect(app).toContainText(COPY.inboxTitle);
  await expect(app).toContainText(COPY.justNow);
  await expect(app.locator('svg.os-icon')).toHaveCount(1);
  // Nadawca pogrubiony, treść SMS-a zwykłym tekstem, skrócona do najwyżej 2 linii.
  const from = banner(page).locator('.banner__from');
  await expect(from).toHaveText(SCAM_SMS.from);
  expect(Number(await from.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700);
  const text = banner(page).locator('.banner__text');
  await expect(text).toHaveText(SCAM_SMS.text);
  await expect(text).toBeVisible();
  const lines = await text.evaluate((el) => {
    const s = getComputedStyle(el);
    return { lines: Math.round(el.getBoundingClientRect().height / parseFloat(s.lineHeight)), size: parseFloat(s.fontSize),
      clipped: el.scrollHeight > el.clientHeight };
  });
  expect(lines.lines).toBeLessThanOrEqual(2);
  expect(lines.clipped).toBe(true); // długa treść urwana wielokropkiem
  expect(lines.size).toBeGreaterThanOrEqual(20);
  // Wynik Tarczy: „Podejrzana wiadomość” i „Proszę nie otwierać linku.”, przycisk z nazwą z widocznego tekstu.
  await expect(banner(page).getByText(COPY.bannerTitle)).toBeVisible();
  await expect(banner(page).getByText(COPY.bannerHint)).toBeVisible();
  await expect(banner(page).getByText(COPY.bannerScanning)).toBeHidden();
  const button = banner(page).getByRole('button');
  await expect(button).toHaveCount(1);
  const escape = (part) => part.replace(/[.+]/g, '\\$&');
  for (const part of [SCAM_SMS.from, COPY.bannerTitle, COPY.bannerHint]) {
    await expect(button).toHaveAccessibleName(new RegExp(escape(part)));
  }
  await expect(page.locator('a[href]')).toHaveCount(0);
  await expect(page.locator('form, input')).toHaveCount(0);
  // Tekst co najmniej 20 px (poza wierszem aplikacji, który jest ozdobą).
  const sizes = await banner(page).evaluate((el) => [...el.querySelectorAll('.banner__from, .banner__text, .banner__title, '
    + '.banner__hint, .banner__scan-text')].map((t) => parseFloat(getComputedStyle(t).fontSize)));
  expect(sizes).toHaveLength(5);
  for (const size of sizes) expect(size).toBeGreaterThanOrEqual(20);
  // Karta powiadomienia: białe tło, zaokrąglenie, odstęp od krawędzi; nie zasłania ikon pulpitu.
  const card = await banner(page).locator('.banner__card').evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { background: s.backgroundColor, radius: parseFloat(s.borderTopLeftRadius), shadow: s.boxShadow, left: r.left,
      right: innerWidth - r.right };
  });
  expect(card.background).toBe('rgb(255, 255, 255)');
  expect(card.radius).toBeGreaterThanOrEqual(20);
  expect(card.shadow).not.toBe('none');
  expect(card.left).toBeGreaterThanOrEqual(8);
  expect(card.right).toBeGreaterThanOrEqual(8);
  expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);
  await expectNoA11yViolations(page);
});

test('dotknięcie powiadomienia na pulpicie otwiera rozmowę oszustwa (baner i licznik znikają)', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'sms');
  await expect(launcher(page)).toBeVisible();
  await banner(page).locator('[data-action=tap-banner]').click();
  await expect(page.locator('[data-screen=thread]')).toContainText(SCAM_SMS.text);
  await expect(page.locator('[data-screen=thread]')).toContainText(COPY.warningTitle);
  await expect(banner(page)).toHaveCount(0);
  await expect(page.locator('a[href]')).toHaveCount(0);
  await page.goBack();
  await expect(launcher(page)).toBeVisible();
  await expect(messagesButton(page).locator('[data-badge]')).toHaveCount(0);
  await expect(banner(page)).toHaveCount(0);
});

test('ten sam baner na ekranie głównym aplikacji: a11y, nie zasłania treści', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1');
  await openAppWithBanner(page);
  await expect(banner(page).getByText(COPY.bannerHint)).toBeVisible();
  await expect(banner(page).locator('.banner__text')).toHaveText(SCAM_SMS.text);
  expect(await coveredByBanner(page)).toEqual([]);
  await expectNoA11yViolations(page);
});

test('ikona aplikacji na pulpicie nie pulsuje (także poza trybem demo)', async ({ page }) => {
  await page.goto('senior/');
  await page.getByRole('button', { name: COPY.btnLaunch }).click();
  await expect(launcher(page)).toBeVisible();
  const tile = appButton(page).locator('.app-icon__tile');
  await expect(tile).not.toHaveClass(/pulsing/);
  expect(await tile.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});
