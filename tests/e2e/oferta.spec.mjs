// Strona sprzedażowa (oferta/): wczytuje się bez zapytań na zewnątrz, ma cennik, okno „To prototyp” zamiast sklepu,
// nie ma formularzy, przechodzi axe i nie przewija się w poziomie na telefonie.
import { test, expect } from '@playwright/test';
import { expectNoA11yViolations, guardExternalRequests } from './helpers.mjs';
import { COPY } from '../../shared/data.js';

const CTA = 'Wypróbuj 30 dni za darmo';

test('oferta: hasło, ceny, stopka, zrzuty; bez zapytań na zewnątrz i bez formularzy', async ({ page }) => {
  const external = guardExternalRequests(page);
  expect((await page.goto('oferta/')).status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spokój dla Ciebie, samodzielność dla rodzica.');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  const prices = await page.locator('.plan__amount').allTextContents();
  expect(prices.map((p) => p.replace(/\s+/g, ' '))).toEqual(['0 zł', '25 zł', '50 zł']);
  await expect(page.getByText('250 zł za rok')).toBeVisible();
  await expect(page.getByText('79 zł jednorazowo')).toBeVisible();
  await expect(page.getByText(COPY.footer)).toBeVisible();
  await expect(page.locator('form, input, textarea, select')).toHaveCount(0);
  await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
  expect(await page.locator('img').evaluateAll((imgs) => imgs.filter((img) => !img.naturalWidth).length)).toBe(0);
  expect(external()).toEqual([]);
});

test('oferta: „Wypróbuj 30 dni za darmo” otwiera okno „To prototyp”, „Zamknij” je zamyka', async ({ page }) => {
  await page.goto('oferta/');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: CTA }).first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('To prototyp. Tu byłaby instalacja z Google Play.');
  await expectNoA11yViolations(page);
  await dialog.getByRole('button', { name: 'Zamknij' }).click();
  await expect(dialog).toBeHidden();
});

test('oferta: axe bez błędów, przy 390 px bez przewijania w poziomie', async ({ page }) => {
  await page.goto('oferta/');
  await expectNoA11yViolations(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
