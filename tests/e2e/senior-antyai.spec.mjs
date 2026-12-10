import { test, expect } from '@playwright/test';
import { expectNoA11yViolations, gotoStep, navBar, stubVoice } from './helpers.mjs';
import { COPY } from '../../shared/data.js';
import { AI_COPY, AI_LEVELS, FEED } from '../../shared/data-antyai.js';

// Tryb Anty-AI na tablicy podobnej do Facebooka: ikona na pulpicie, miękka etykieta przy obrazku z AI, nakładka
// Bezpiecznego Seniora na filmie-reklamie, poziomy w ustawieniach (projekt phone, 390×844).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__events = [];
    window.__eventsChannel = new BroadcastChannel('bezpieczny-senior-2');
    window.__eventsChannel.onmessage = ({ data }) => window.__events.push(data);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // axe bez czekania na wejścia ekranów
});

const screen = (page, name) => page.locator(`[data-screen=${name}]`);
const button = (page, name) => page.getByRole('button', { name, exact: true });
const layer = (page) => page.locator('[data-ai-layer]');
const levelButton = (page, id) => page.locator(`[data-level=${id}]`);
// Kafelek Trybu Anty-AI na ekranie aplikacji: nazwa „Tryb Anty-AI”, poziom w opisie (short, np. „Ostrzega”).
async function expectAiTile(page, level) {
  const tile = button(page, AI_COPY.homeCard);
  await expect(tile).toBeVisible();
  await expect(tile).toHaveAccessibleDescription(AI_LEVELS.find(({ id }) => id === level).short);
  return tile;
}
const scrollTo = (page, post) => page.locator('[data-feed-scroll]').evaluate((el, id) => {
  el.scrollTop = el.querySelector(`[data-post=${id}]`).offsetTop;
}, post);

async function openFeed(page) {
  await page.locator('[data-action=open-feed]').click();
  await expect(screen(page, 'feed')).toBeVisible();
}

async function setLevel(page, id) {
  await navBar(page).getByRole('button', { name: COPY.navHome }).click();
  await page.locator('[data-action=open-app]').click();
  await (await expectAiTile(page, 'warn')).click();
  await levelButton(page, id).click();
  await expect(levelButton(page, id)).toHaveAttribute('aria-pressed', 'true');
  await navBar(page).getByRole('button', { name: COPY.navBack }).click(); // kafelek pokazuje nowy poziom
  await expectAiTile(page, id);
  await navBar(page).getByRole('button', { name: COPY.navHome }).click();
}

test('tablica: ikona na pulpicie, etykieta przy obrazku AI, film przewinięty w okno dostaje nakładkę; Dlaczego?, '
  + 'Zapytaj rodzinę, Ukryj reklamę', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('senior/?demo=1');
  await openFeed(page);
  await expect(screen(page, 'feed')).toContainText(FEED.posts.cake.author);
  await expect(page.getByText(FEED.title)).toBeVisible();
  await expect(page.getByText(/facebook/i)).toHaveCount(0); // bez nazwy i logo w aplikacji
  await expect(page.locator('a[href], input, form')).toHaveCount(0);
  await expectNoA11yViolations(page);

  // Miękka etykieta: plakietka przy obrazku, wyjaśnienie po dotknięciu.
  const soft = button(page, AI_COPY.soft);
  await expect(soft).toHaveAttribute('aria-expanded', 'false');
  await soft.click();
  await expect(soft).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(AI_COPY.softText)).toBeVisible();

  // Film przewinięty w okno: najpierw gra, po chwili nakładka; film staje.
  await expect(layer(page)).toHaveCount(0);
  await scrollTo(page, 'ad');
  await expect(layer(page)).toBeVisible();
  await expect(layer(page)).toContainText(AI_COPY.warnTitle);
  await expect(layer(page)).toContainText(AI_COPY.warnText);
  await expect(page.locator('.ad-video')).toHaveClass(/is-paused/);
  await expect(layer(page)).toBeInViewport();

  await button(page, AI_COPY.btnWhy).click();
  for (const reason of AI_COPY.reasons) await expect(layer(page)).toContainText(reason);
  await expect(layer(page)).toBeInViewport({ ratio: 0.5 }); // przebudowa nie przewija tablicy na górę
  await expectNoA11yViolations(page);

  await button(page, AI_COPY.btnAsk).click();
  await expect(page.getByRole('status').filter({ hasText: AI_COPY.asked })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__events.filter((e) => e.type === 'antyai.ask-family')))
    .toEqual([expect.objectContaining({ payload: expect.objectContaining({ kind: 'film-fb' }) })]);

  await button(page, AI_COPY.btnHide).click();
  await expect(page.getByText(AI_COPY.hidden)).toBeVisible();
  await expect(layer(page)).toHaveCount(0);

  // Systemowe Wstecz: na pulpit.
  await navBar(page).getByRole('button', { name: COPY.navBack }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  expect(errors).toEqual([]);
});

test('poziom Blokuj: reklama zasłonięta, „Pokaż mimo to” odsłania z ostrzeżeniem', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await setLevel(page, 'block');
  await openFeed(page);
  await scrollTo(page, 'ad');
  await expect(layer(page)).toContainText(AI_COPY.blocked);
  await expect(page.locator('.ad-video')).toHaveCount(0);
  await expectNoA11yViolations(page);
  await button(page, AI_COPY.btnShow).click();
  await expect(page.locator('.ad-video')).toBeVisible();
  await expect(layer(page)).toContainText(AI_COPY.warnTitle);
});

test('poziom Wyłączony: bez etykiety i bez nakładki, film gra', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await setLevel(page, 'off');
  await openFeed(page);
  await expect(button(page, AI_COPY.soft)).toHaveCount(0);
  await scrollTo(page, 'ad');
  await expect(page.locator('.ad-video')).toBeInViewport();
  await page.waitForTimeout(1600); // dłużej niż opóźnienie nakładki
  await expect(layer(page)).toHaveCount(0);
  await expect(page.locator('.ad-video')).not.toHaveClass(/is-paused/);
});

test('ostrzeżenie czyta się samo w trybie demo; 🔊 „Przeczytaj” czyta je jeszcze raz', async ({ page }) => {
  await stubVoice(page);
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'ai-video');
  await expect(layer(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__spoken)).toEqual([AI_COPY.speech]);
  await layer(page).getByRole('button', { name: COPY.btnSpeak }).click();
  await expect.poll(() => page.evaluate(() => window.__spoken)).toEqual([AI_COPY.speech, AI_COPY.speech]);
});

test('kroki panelu: tablica przewija się do obrazka AI i do filmu; reset wraca do początku', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'ai-soft');
  await expect(page.getByText(AI_COPY.softText)).toBeInViewport();
  await gotoStep(page, 'ai-why');
  await expect(layer(page)).toBeInViewport({ ratio: 0.5 });
  await expect(layer(page)).toContainText(AI_COPY.reasons[3]);
  await gotoStep(page, 'ai-settings');
  await expect(screen(page, 'antyai')).toBeVisible();
  await navBar(page).getByRole('button', { name: COPY.navBack }).click();
  await expect(screen(page, 'home')).toBeVisible();
});
