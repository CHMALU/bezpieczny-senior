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
  // Zrzuty niżej na stronie wczytują się leniwie: tu wszystkie od razu, żeby sprawdzić, że każdy plik istnieje.
  await page.evaluate(() => Promise.all([...document.images].map((img) => {
    img.loading = 'eager';
    return img.decode();
  })));
  expect(await page.locator('img').evaluateAll((imgs) => imgs.filter((img) => !img.naturalWidth).length)).toBe(0);
  expect(external()).toEqual([]);
});

test('oferta: cztery moduły ze zrzutami, sekcja „Zdalna pomoc” z zabezpieczeniami, pytania o Anty-AI i obcych', async ({ page }) => {
  await page.goto('oferta/');
  const modules = page.locator('#funkcje .module');
  await expect(modules).toHaveCount(4);
  for (const module of await modules.all()) await expect(module.locator('img')).toHaveCount(1);
  const remote = page.getByRole('region', { name: 'Zdalna pomoc, tylko za zgodą' });
  await expect(remote).toBeVisible();
  await expect(remote.locator('img')).toHaveCount(3);
  for (const guard of ['Zgoda za każdym razem', 'Tylko sparowana rodzina', 'Banki zasłonięte', 'Najwyżej 15 minut']) {
    await expect(remote.getByRole('heading', { name: guard })).toBeVisible();
  }
  // Na telefonie pasek pokazuje tylko „Cennik” (jedna linia), reszta linków jest od 700 px.
  await expect(page.getByRole('navigation', { name: 'Sekcje strony' })
    .getByRole('link', { name: 'Zdalna pomoc', includeHidden: true })).toHaveAttribute('href', '#zdalna-pomoc');
  const faq = page.locator('.faq summary');
  await expect(faq.filter({ hasText: 'Czy Anty-AI wykryje każdy fałszywy film?' })).toHaveCount(1);
  await expect(faq.filter({ hasText: 'Czy ktoś obcy może się połączyć zdalnie?' })).toHaveCount(1);
});

test('oferta: „Wypróbuj 30 dni za darmo” i linki stopki otwierają okno „To prototyp”, „Zamknij” je zamyka', async ({ page }) => {
  await page.goto('oferta/');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: CTA }).first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('To prototyp. Tu byłaby instalacja z Google Play.');
  await expectNoA11yViolations(page);
  await dialog.getByRole('button', { name: 'Zamknij' }).click();
  await expect(dialog).toBeHidden();
  // Linki w stopce otwierają to samo okno z własnym zdaniem; przycisk „Wypróbuj…” wraca do zdania o Google Play.
  await page.getByRole('contentinfo').getByRole('button', { name: 'Regulamin' }).click();
  await expect(dialog).toContainText('To prototyp. Tu byłby regulamin usługi.');
  await dialog.getByRole('button', { name: 'Zamknij' }).click();
  await page.getByRole('button', { name: CTA }).first().click();
  await expect(dialog).toContainText('Tu byłaby instalacja z Google Play.');
});

test('oferta: axe bez błędów, przy 390 px bez przewijania w poziomie', async ({ page }) => {
  await page.goto('oferta/');
  await expectNoA11yViolations(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
