import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { FAMILY_COPY } from '../../shared/data-rodzina.js';
import { REMOTE_COPY as R } from '../../shared/data-zdalna.js';
import { expectNoA11yViolations, gotoStep, guardExternalRequests } from './helpers.mjs';

// Zdalna pomoc w widoku demo: Anna prosi na swoim telefonie, seniorka się zgadza, Anna widzi podgląd ekranu i dotyka
// za nią. Projekty demo-720 i demo-1080.
const SENIOR = `iframe[title="${COPY.demoPhoneSenior}"]`;
const ANNA = `iframe[title="${FAMILY_COPY.title}"]`;
const senior = (page) => page.frameLocator(SENIOR);
const anna = (page) => page.frameLocator(ANNA);
const mirror = (page) => anna(page).frameLocator('iframe[data-mirror]');
const strip = (page) => senior(page).locator('[data-remote-strip]');
const consent = (page) => senior(page).getByRole('alertdialog', { name: R.consentTitle });
const panelButton = (page, name) =>
  page.getByRole('region', { name: COPY.demoTitle }).getByRole('button', { name, exact: true });

async function askAndAccept(page) {
  await anna(page).getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  await consent(page).getByRole('button', { name: R.btnAgree }).click();
  await expect(strip(page)).toContainText(R.strip);
  await expect(anna(page).locator('[data-screen=family-remote]')).toBeVisible();
}

// Prawdziwe kliknięcie myszą w podgląd u Anny w miejscu, w którym u seniorki leży środek elementu.
async function tapMirrorAt(page, target) {
  const point = await target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: innerWidth };
  });
  const box = await anna(page).locator('[data-mirror-touch]').boundingBox();
  const f = box.width / point.width;
  await page.mouse.click(box.x + point.x * f, box.y + point.y * f);
}

test('zdalna pomoc: prośba → zgoda (a11y) → podgląd ekranu → dotknięcie Anny działa u seniorki → Zakończ pomoc', async ({ page }) => {
  const external = guardExternalRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(senior(page).locator('[data-screen=launcher]')).toBeVisible();

  await anna(page).getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  await expect(anna(page).getByText(FAMILY_COPY.remoteSent)).toBeVisible();
  await expect(consent(page)).toContainText(R.consentText);
  await expect(consent(page)).toContainText(R.consentWho);
  await expect(consent(page)).toContainText(R.consentNote);
  for (const name of [R.btnAgree, R.btnNotNow]) {
    const button = consent(page).getByRole('button', { name });
    expect((await button.evaluate((el) => el.getBoundingClientRect().height))).toBeGreaterThanOrEqual(64);
    await expect(button.locator('svg')).toHaveCount(1);
  }
  await expectNoA11yViolations(page);

  await consent(page).getByRole('button', { name: R.btnAgree }).click();
  await expect(consent(page)).toHaveCount(0);
  await expect(strip(page)).toContainText(R.strip);
  await expect(strip(page).getByRole('button', { name: R.btnEnd })).toBeVisible();
  const remote = anna(page).locator('[data-screen=family-remote]');
  await expect(remote).toContainText(R.title);
  await expect(remote).toContainText(R.banks);
  await expect(mirror(page).locator('[data-screen=launcher]')).toBeAttached();
  await expect(anna(page).locator('[data-mirror-screen][data-ready=true]')).toBeVisible();

  // Anna dotyka ikony aplikacji na podglądzie → u seniorki znacznik „Anna dotyka”, potem ekran aplikacji; podgląd też.
  await tapMirrorAt(page, senior(page).getByRole('button', { name: COPY.appName, exact: true }));
  await expect(senior(page).getByText(R.marker)).toBeVisible();
  await expect(senior(page).locator('[data-screen=home]')).toBeVisible();
  await expect(senior(page).getByText(R.marker)).toHaveCount(0);
  await expect(mirror(page).locator('[data-screen=home]')).toBeAttached();
  await expect(strip(page)).toBeVisible(); // pasek zostaje na każdym ekranie

  await anna(page).getByRole('button', { name: R.btnEndHelp }).click();
  await expect(strip(page)).toHaveCount(0);
  await expect(anna(page).locator('[data-screen=family-home]')).toBeVisible();
  await expect(anna(page).getByText(R.ended)).toBeVisible();
  await expect(anna(page).locator('input, form, a[href]')).toHaveCount(0);
  expect(external()).toEqual([]);
});

test('zdalna pomoc: „Nie teraz” → mama się nie zgodziła; „Zakończ” u seniorki i „Od nowa” kończą po obu stronach', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(senior(page).locator('[data-screen=launcher]')).toBeVisible();

  await anna(page).getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  await consent(page).getByRole('button', { name: R.btnNotNow }).click();
  await expect(consent(page)).toHaveCount(0);
  await expect(anna(page).getByText(R.declined)).toBeVisible();
  await expect(strip(page)).toHaveCount(0);

  // Zgoda za każdym razem: kolejna prośba znowu pyta; seniorka kończy paskiem.
  await askAndAccept(page);
  await strip(page).getByRole('button', { name: R.btnEnd }).click();
  await expect(strip(page)).toHaveCount(0);
  await expect(anna(page).getByText(R.ended)).toBeVisible();

  // „Od nowa” w panelu kończy sesję po obu stronach.
  await askAndAccept(page);
  await panelButton(page, COPY.demoReset).click();
  await expect(strip(page)).toHaveCount(0);
  await expect(anna(page).locator('[data-screen=family-home]')).toBeVisible();
  await expect(anna(page).getByRole('button', { name: FAMILY_COPY.btnRemote })).toBeVisible();
});

test('zdalna pomoc w Trybie Anty-AI: Anna widzi to samo miejsce tablicy co mama (przewinięcie pojemnika tablicy)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(senior(page).locator('[data-screen=launcher]')).toBeVisible();
  await askAndAccept(page);
  const scrollOf = (frame) => frame.locator('[data-feed-scroll]').evaluate((el) => Math.round(el.scrollTop));
  for (const step of ['ai-video', 'ai-asked']) {
    await gotoStep(page, step);
    await expect(mirror(page).locator('[data-ai-layer]')).toBeAttached();
    const top = await scrollOf(senior(page));
    expect(top, step).toBeGreaterThan(0);
    await expect.poll(() => scrollOf(mirror(page)), { message: step }).toBe(top);
  }
  // Ostrzeżenie w podglądzie leży w widocznej części tablicy (nie tylko gdzieś w HTML-u).
  await expect.poll(() => mirror(page).locator('[data-ai-layer]').evaluate((el) => {
    const r = el.getBoundingClientRect();
    const box = el.closest('[data-feed-scroll]').getBoundingClientRect();
    return r.top >= box.top - 0.5 && r.top < box.bottom;
  })).toBe(true);
});
