import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// axe liczy kontrast na ustalonych kolorach: najpierw czekamy na koniec skończonych animacji (wejście ekranu, pokaz
// sprawdzania; nieskończone, np. tarcza „Telefon chroniony”, nie niosą tekstu). axe potrzebuje płynącego czasu:
// przy zegarze zatrzymanym przez pauseClock najpierw page.clock.resume().
export async function expectNoA11yViolations(page) {
  await expect.poll(() => page.evaluate(() => document.getAnimations()
    .every((a) => a.playState === 'finished' || a.effect.getComputedTiming().iterations === Infinity))).toBe(true);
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

// Zegar strony: install przed goto (czas płynie normalnie przy wczytywaniu), pauseClock po wczytaniu zatrzymuje go
// o 10:25, potem czas płynie tylko przez page.clock.runFor (bez pauzy zegar Playwrighta biegnie razem z prawdziwym).
export const installClock = (page) => page.clock.install({ time: new Date(2026, 11, 9, 10, 24) });
export const pauseClock = (page) => page.clock.pauseAt(new Date(2026, 11, 9, 10, 25));

// Polecenie panelu wysłane z drugiej instancji kanału (jak widok demo).
export const sendCommand = (page, type, payload = {}) => page.evaluate(([t, p]) =>
  new BroadcastChannel('bezpieczny-senior').postMessage({ type: t, payload: p }), [type, payload]);
export const gotoStep = (page, step) => sendCommand(page, 'cmd.goto', { step });

// Elementy ekranu (tekst, ikony, przyciski), które baner choćby częściowo zasłania.
export const coveredByBanner = (page) => page.evaluate(() => {
  const b = document.querySelector('[data-banner]').getBoundingClientRect();
  const parts = document.querySelectorAll('[data-screen] :is(h1, h2, p, li, button, svg, span)');
  return [...parts].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right;
  }).map((el) => el.textContent.trim().slice(0, 40) || el.className.baseVal || el.className);
});
