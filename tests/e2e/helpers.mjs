import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export async function expectNoA11yViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
}

// Zbiera adresy zapytań, które wychodzą poza localhost i poza BASE_URL; zwraca funkcję odczytu listy.
export function guardExternalRequests(page) {
  const external = [];
  const base = process.env.BASE_URL;
  page.on('request', (request) => {
    const url = request.url();
    const { protocol, hostname } = new URL(url);
    if (protocol === 'data:' || protocol === 'blob:') return;
    if (hostname === 'localhost' || (base && url.startsWith(base))) return;
    external.push(url);
  });
  return () => [...external];
}
