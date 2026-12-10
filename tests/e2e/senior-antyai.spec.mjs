import { test, expect } from '@playwright/test';
import { expectNoA11yViolations, gotoStep, navBar } from './helpers.mjs';
import { COPY } from '../../shared/data.js';
import { AI_COPY, AI_LEVELS, AI_MESSAGE } from '../../shared/data-antyai.js';

// Tryb Anty-AI: fałszywa reklama z celebrytą w grupie WhatsApp, ustawienia poziomów (projekt phone, 390×844).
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
const levelButton = (page, id) => page.locator(`[data-level=${id}]`);
// Kafelek Trybu Anty-AI na ekranie aplikacji: nazwa „Tryb Anty-AI”, poziom w opisie (short, np. „Ostrzega”).
async function expectAiTile(page, level) {
  const tile = button(page, AI_COPY.homeCard);
  await expect(tile).toBeVisible();
  await expect(tile).toHaveAccessibleDescription(AI_LEVELS.find(({ id }) => id === level).short);
  return tile;
}

async function openAiThreadFromPulpit(page) {
  await navBar(page).getByRole('button', { name: COPY.navHome }).click();
  await page.locator('[data-action=open-inbox]').click();
  await page.locator(`[data-thread=${AI_MESSAGE.id}] button`).click();
  await expect(screen(page, 'ai-thread')).toBeVisible();
}

test('reklama z celebrytą: oznaczenie, „Zapytaj rodzinę”, „Blokuj” w ustawieniach, „Pokaż mimo to”, „Usuń”', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'ai-new');
  await expect(page.locator('[data-screen=launcher] [data-badge]')).toHaveText(`1 ${COPY.unread}`, { useInnerText: false });

  // Lista: grupa z bursztynowym znacznikiem, nieprzeczytana.
  await page.locator('[data-action=open-inbox]').click();
  const item = page.locator(`[data-thread=${AI_MESSAGE.id}]`);
  await expect(item).toContainText(AI_MESSAGE.group);
  await expect(item).toContainText(AI_COPY.tag);
  await expect(item.locator('.is-unread')).toHaveCount(1);
  await item.locator('button').click();

  // Rozmowa: pasek nad obrazkiem, rysowana reklama, powody, przyciski; link nie jest linkiem.
  const thread = screen(page, 'ai-thread');
  await expect(thread.locator('[data-ai-bar]')).toHaveText(AI_COPY.bar);
  await expect(thread.locator('[data-ai-ad]')).toContainText(AI_MESSAGE.headline);
  await expect(thread.locator('[data-ai-ad]')).toContainText(AI_MESSAGE.presenter);
  await expect(thread).toContainText(AI_MESSAGE.cta);
  await expect(thread).toContainText(AI_MESSAGE.link);
  for (const reason of AI_COPY.reasons) await expect(thread).toContainText(reason);
  await expect(page.locator('a[href], form, input')).toHaveCount(0);
  for (const name of [AI_COPY.btnAsk, AI_COPY.btnDelete]) {
    const b = button(page, name);
    await expect(b).toBeInViewport({ ratio: 1 }); // mieści się na 390×844 bez przewijania
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(64);
    await expect(b.locator('svg')).toHaveCount(1);
  }
  await expectNoA11yViolations(page);

  // „Zapytaj rodzinę”: potwierdzenie i jedno zdarzenie dla telefonu Anny bez treści wiadomości.
  await button(page, AI_COPY.btnAsk).click();
  await expect(page.getByRole('status')).toHaveText(AI_COPY.asked);
  await expect(button(page, AI_COPY.btnAsk)).toHaveCount(0);
  const asks = await page.evaluate(() => window.__events.filter((e) => e.type === 'antyai.ask-family'));
  expect(asks).toHaveLength(1);
  expect(Object.keys(asks[0].payload).sort()).toEqual(['at', 'kind', 'type']);
  expect(JSON.stringify(asks)).not.toMatch(/Wiśniewski|zysk|Basia|Sąsiedzi|5.000/);
  await expectNoA11yViolations(page);

  // Ekran aplikacji: kafelek „Tryb Anty-AI” ze stanem „Ostrzega” → ustawienia.
  await navBar(page).getByRole('button', { name: COPY.navHome }).click();
  await button(page, COPY.appName).click();
  const card = await expectAiTile(page, 'warn');
  expect((await card.boundingBox()).height).toBeGreaterThanOrEqual(64);
  await card.click();
  const settings = screen(page, 'antyai');
  await expect(settings).toContainText(AI_COPY.settingsLead);
  await expect(settings).toContainText(AI_COPY.passwordTitle);
  for (const { id, name, text } of AI_LEVELS) {
    await expect(levelButton(page, id)).toContainText(name);
    await expect(levelButton(page, id)).toContainText(text);
    await expect(levelButton(page, id)).toHaveAttribute('aria-pressed', String(id === 'warn'));
    expect((await levelButton(page, id).boundingBox()).height).toBeGreaterThanOrEqual(64);
  }
  await expect(page.locator('form, input')).toHaveCount(0);
  await expectNoA11yViolations(page);

  // „Blokuj”: wybrany, na kafelku „Blokuje”, w rozmowie obrazek zasłonięty.
  await levelButton(page, 'block').click();
  await expect(levelButton(page, 'block')).toHaveAttribute('aria-pressed', 'true');
  await expect(levelButton(page, 'warn')).toHaveAttribute('aria-pressed', 'false');
  await expectNoA11yViolations(page);
  await button(page, COPY.btnBack).click();
  await expectAiTile(page, 'block');
  await openAiThreadFromPulpit(page);
  await expect(page.locator('[data-ai-cover]')).toContainText(AI_COPY.blocked);
  await expect(page.locator('[data-ai-ad]')).toHaveCount(0);
  await expect(screen(page, 'ai-thread')).not.toContainText(AI_MESSAGE.link);
  await expectNoA11yViolations(page);
  await button(page, AI_COPY.btnShow).click();
  await expect(page.locator('[data-ai-ad]')).toBeVisible();
  await expect(page.locator('[data-ai-bar]')).toBeVisible();

  // „Usuń”: lista z komunikatem, bez grupy; Wstecz nie wraca do usuniętej wiadomości.
  await button(page, AI_COPY.btnDelete).click();
  await expect(screen(page, 'inbox')).toContainText(AI_COPY.deleted);
  await expect(page.locator(`[data-thread=${AI_MESSAGE.id}]`)).toHaveCount(0);
  await page.goBack();
  await expect(screen(page, 'ai-thread')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('poziom „Wyłączony”: zwykła wiadomość bez oznaczeń i przycisków', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'ai-settings');
  await levelButton(page, 'off').click();
  await expect(levelButton(page, 'off')).toHaveAttribute('aria-pressed', 'true');
  await openAiThreadFromPulpit(page);
  await expect(page.locator('[data-ai-ad]')).toBeVisible();
  await expect(page.locator('[data-ai-bar], [data-ai-why], [data-ai-cover]')).toHaveCount(0);
  await expect(button(page, AI_COPY.btnAsk)).toHaveCount(0);
  await navBar(page).getByRole('button', { name: COPY.navBack }).click();
  await expect(page.locator(`[data-thread=${AI_MESSAGE.id}]`)).not.toContainText(AI_COPY.tag);
});

test('systemowe Wstecz z ustawień prowadzi na ekran aplikacji; reset przywraca „ostrzegaj”', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await gotoStep(page, 'ai-level');
  await expect(levelButton(page, 'block')).toHaveAttribute('aria-pressed', 'true');
  await navBar(page).getByRole('button', { name: COPY.navBack }).click();
  await expectAiTile(page, 'block');
  await page.evaluate(() => new BroadcastChannel('bezpieczny-senior-2').postMessage({ type: 'cmd.reset', payload: {} }));
  await expect(screen(page, 'launcher')).toBeVisible();
  await button(page, COPY.appName).click();
  await expectAiTile(page, 'warn');
});
