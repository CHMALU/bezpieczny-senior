import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { BREAK_EVEN, CLIENTS, FIRMA_COPY } from '../../firma/data.js';
import { expectNoA11yViolations, guardExternalRequests } from './helpers.mjs';

// Panel firmy (back-office) na laptopie i projektorze: projekty demo-720 i demo-1080.
const rows = (page) => page.locator('[data-client]');
const filter = (page, group, name) =>
  page.getByRole('group', { name: group }).getByRole('button', { name: new RegExp(`^${name} \\d+$`) });

test('panel firmy: kafle, próg rentowności, wykres, filtry klientów, bez zapytań na zewnątrz i pól, a11y', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const external = guardExternalRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await page.goto('firma/')).status()).toBe(200);

  await expect(page).toHaveTitle(FIRMA_COPY.title);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(FIRMA_COPY.heading);
  await expect(page.locator('[data-kpi]')).toHaveCount(6);
  expect(BREAK_EVEN).toBe(1995);
  await expect(page.locator('[data-break-even]')).toHaveText(/^1\s995$/);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '1995');
  await expect(page.getByRole('img', { name: /Płacące rodziny/ })).toBeVisible();
  await expect(page.getByText(COPY.footer)).toBeVisible();

  // Zatrzymane oszustwa: przełącznik okresu zmienia sumę.
  const total = page.locator('[data-fraud-total]');
  const today = await total.textContent();
  await page.getByRole('button', { name: 'Ostatnie 7 dni' }).click();
  await expect(total).not.toHaveText(today);

  // Filtry listy klientów jako przyciski.
  await expect(rows(page)).toHaveCount(CLIENTS.length);
  await filter(page, 'Status', 'Okres próbny').click();
  await expect(rows(page)).toHaveCount(CLIENTS.filter((c) => c.status === 'trial').length);
  await expect(filter(page, 'Status', 'Okres próbny')).toHaveAttribute('aria-pressed', 'true');
  await filter(page, 'Pakiet', 'Spokój\\+').click();
  await expect(rows(page)).toHaveCount(CLIENTS.filter((c) => c.status === 'trial' && c.pkg === 'spokoj-plus').length);
  await filter(page, 'Status', 'Wszystkie').click();
  await filter(page, 'Pakiet', 'Wszystkie').click();
  await expect(rows(page)).toHaveCount(CLIENTS.length);

  // Bez poziomego przewijania, bez pól i formularzy, bez zapytań na zewnątrz i błędów JS.
  const { width } = page.viewportSize();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  await expect(page.locator('input, form, textarea, select, a[href]')).toHaveCount(0);
  expect(external()).toEqual([]);
  expect(errors).toEqual([]);
  await expectNoA11yViolations(page);
});
