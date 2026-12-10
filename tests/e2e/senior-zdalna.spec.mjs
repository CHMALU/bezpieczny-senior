import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { REMOTE_COPY as R } from '../../shared/data-zdalna.js';
import { REMOTE_EV, REMOTE_LIMIT_MIN } from '../../shared/remote.js';
import { expectNoA11yViolations, gotoStep, installClock, pauseClock, sendCommand } from './helpers.mjs';

// Zdalna pomoc po stronie seniorki (bez telefonu Anny: prośba i dotknięcia idą magistralą jak z rodzina/): pasek
// „Anna widzi Pani ekran” z odliczaniem i „Zakończ”, znacznik „Anna dotyka”, pasek nad kartą Pomocnika. Projekt phone.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__events = [];
    window.__eventsChannel = new BroadcastChannel('bezpieczny-senior-2');
    window.__eventsChannel.onmessage = ({ data }) => window.__events.push(data);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const strip = (page) => page.locator('[data-remote-strip]');
const box = (page, selector) => page.locator(selector).first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
});

async function accept(page) {
  await sendCommand(page, REMOTE_EV.REQUEST);
  await page.getByRole('alertdialog', { name: R.consentTitle }).getByRole('button', { name: R.btnAgree }).click();
  await expect(strip(page)).toContainText(R.strip);
}

test('pasek: odliczanie minut, „Zakończ” 64 px z ikoną, przyklejony pod paskiem stanu; po 15 minutach koniec sesji', async ({ page }) => {
  await installClock(page);
  await page.goto('senior/?demo=1');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await accept(page);
  await expect(strip(page)).toContainText(R.stripLeft(REMOTE_LIMIT_MIN));
  const end = strip(page).getByRole('button', { name: R.btnEnd });
  const sizes = await end.evaluate((el) => [el.getBoundingClientRect().height, parseFloat(getComputedStyle(el).fontSize)]);
  expect(sizes[0]).toBeGreaterThanOrEqual(64);
  expect(sizes[1]).toBeGreaterThanOrEqual(20);
  await expect(end.locator('svg')).toHaveCount(1);
  expect(await strip(page).evaluate((el) => parseFloat(getComputedStyle(el.querySelector('[data-remote-left]')).fontSize)))
    .toBeGreaterThanOrEqual(18);
  await expectNoA11yViolations(page);

  // Przewinięta strona (ekran aplikacji): pasek stanu na górze okna, pasek zdalnej pomocy tuż pod nim.
  await gotoStep(page, 'help-app');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(async () => {
    const bar = await box(page, '.statusbar');
    const s = await box(page, '[data-remote-strip]');
    return [Math.round(bar.top), Math.round(s.top - bar.bottom)];
  }).toEqual([0, 0]);

  await pauseClock(page);
  await page.clock.runFor(60_000);
  await expect(strip(page)).toContainText(R.stripLeft(REMOTE_LIMIT_MIN - 1));
  await page.clock.runFor((REMOTE_LIMIT_MIN - 1) * 60_000);
  await expect(strip(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__events.filter((e) => e.type === 'remote.end')))
    .toEqual([expect.objectContaining({ payload: { by: 'senior' } })]);
});

test('„Anna dotyka” przy krawędzi: podpis cały w oknie (przy górze pod punktem), pierścień bez wypełnienia', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await expect(page.locator('[data-screen=launcher]')).toBeVisible();
  await accept(page);
  const width = page.viewportSize().width;
  for (const [x, y] of [[4, 400], [width - 4, 400], [4, 44]]) {
    await sendCommand(page, REMOTE_EV.TAP, { x, y });
    const label = page.locator('.remote-mark__label');
    await expect(label).toHaveText(R.marker);
    const r = await box(page, '.remote-mark__label');
    expect(r.left, `${x},${y}`).toBeGreaterThanOrEqual(0);
    expect(r.right, `${x},${y}`).toBeLessThanOrEqual(width);
    expect(r.top, `${x},${y}`).toBeGreaterThanOrEqual(0);
    expect(await page.locator('.remote-mark__ring').evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe('rgba(0, 0, 0, 0)');
    await expect(page.locator('[data-remote-marker]')).toHaveCount(0);
  }
});

for (const [width, height] of [[390, 844], [360, 640]]) {
  test(`${width}×${height}: karta Pomocnika u góry leży pod paskiem zdalnej pomocy, cel i karta w oknie`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('senior/?demo=1');
    await expect(page.locator('[data-screen=launcher]')).toBeVisible();
    await accept(page);
    for (const step of ['help-messages', 'help-anna', 'help-add', 'help-gallery', 'help-send']) {
      await gotoStep(page, step);
      await expect(page.locator('[data-guide-card]')).toBeVisible();
      await expect.poll(async () => {
        const s = await box(page, '[data-remote-strip]');
        const c = await box(page, '[data-guide-card]');
        const nav = await box(page, '[data-navbar]');
        return { under: c.top >= s.bottom, above: c.bottom <= nav.top + 0.5 };
      }, { message: step }).toEqual({ under: true, above: true });
    }
    await expect(page.getByRole('button', { name: COPY.btnSend })).toBeInViewport();
  });
}
