import { test, expect } from '@playwright/test';
import { guardExternalRequests } from './helpers.mjs';
import { COPY } from '../../shared/data.js';

test('strony wczytują się pod podkatalogiem, bez zapytań na zewnątrz', async ({ page }) => {
  const external = guardExternalRequests(page);
  for (const path of ['', 'senior/']) expect((await page.goto(path)).status()).toBe(200);
  expect(external()).toEqual([]);
});

test('czcionka ma polskie znaki', async ({ page }) => {
  await page.goto('senior/');
  const faces = await page.evaluate(async () =>
    (await document.fonts.load('20px "Atkinson Hyperlegible Next"', 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ')).length);
  expect(faces).toBeGreaterThan(0);
});

test('widok demo ma stopkę z zastrzeżeniem', async ({ page }) => {
  await page.goto('');
  await expect(page.getByText(COPY.footer)).toBeVisible();
});
