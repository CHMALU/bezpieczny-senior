import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';

// Projekt phone-small (360×640): Review Focus 2.
test('mały telefon: bez przewijania w poziomie, trzy przyciski ekranu głównego w całości widoczne', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  const { scrollWidth, innerWidth } = await page.evaluate(() =>
    ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  for (const n of [COPY.btnHelp, COPY.btnMessages, COPY.btnCallAnna]) {
    await expect(page.getByRole('button', { name: n })).toBeInViewport({ ratio: 1 });
  }
});

test('mały telefon: pulpit i Pomocnik bez przewijania w poziomie', async ({ page }) => {
  for (const screen of ['launcher', 'helper']) {
    await page.goto('about:blank');
    await page.goto(`senior/?demo=1#/${screen}`);
    await expect(page.locator(`[data-screen=${screen}]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.getByRole('button', { name: COPY.btnBack })).toBeInViewport({ ratio: 1 });
});
