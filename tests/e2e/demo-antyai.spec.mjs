import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { STEP_LABELS } from '../../shared/scenario.js';
import { AI_STEPS, AI_STEP_LABELS } from '../../shared/scenario-antyai.js';
import { AI_COPY, FEED } from '../../shared/data-antyai.js';
import { FAMILY_COPY } from '../../shared/data-rodzina.js';

// Widok demo: trzeci scenariusz „Tryb Anty-AI: film na Facebooku” (przycisk i klawisz 3). Projekty demo-720/1080.
const phone = (page) => page.frameLocator(`iframe[title="${COPY.demoPhoneSenior}"]`);
const anna = (page) => page.frameLocator(`iframe[title="${FAMILY_COPY.title}"]`);
const panel = (page) => page.getByRole('region', { name: COPY.demoTitle });
const steps = (page) => page.getByRole('list', { name: COPY.demoSteps });
const current = (page) => page.locator('[aria-current=step]');
const next = (page) => panel(page).getByRole('button', { name: COPY.demoNext, exact: true });

test('klawisz 3: Pulpit → Facebook → obrazek AI → film z ostrzeżeniem → Dlaczego? → Zapytaj rodzinę (telefon Anny) '
  + '→ Ustawienia; Od nowa wraca do kroków SMS-a', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(phone(page).locator('[data-screen=launcher]')).toBeVisible();
  await expect(current(page)).toHaveText(STEP_LABELS.launcher);

  await page.keyboard.press('3');
  await expect(current(page)).toHaveText(AI_STEP_LABELS['ai-pulpit']);
  await expect(steps(page).getByRole('button')).toHaveText(AI_STEPS.map((s) => AI_STEP_LABELS[s]));
  await expect(phone(page).locator('[data-action=open-feed]')).toBeVisible();

  const checks = {
    'ai-feed': () => expect(phone(page).getByText(FEED.posts.cake.author)).toBeInViewport(),
    'ai-soft': () => expect(phone(page).getByText(AI_COPY.softText)).toBeInViewport(),
    'ai-video': () => expect(phone(page).locator('[data-ai-layer]')).toBeInViewport(),
    'ai-why': () => expect(phone(page).getByText(AI_COPY.reasons[0])).toBeInViewport(),
    'ai-asked': async () => {
      await expect(anna(page).locator('.notice__title')).toContainText(['Mama pyta o film']);
      await expect(anna(page).locator('.notice__text')).toContainText(['Czy film na Facebooku jest prawdziwy?']);
    },
    'ai-settings': () => expect(phone(page).locator('[data-screen=antyai]')).toBeVisible(),
  };
  for (const step of AI_STEPS.slice(1)) {
    await next(page).click();
    await expect(current(page)).toHaveText(AI_STEP_LABELS[step]);
    await expect(current(page)).toHaveCount(1);
    await checks[step]();
  }

  await panel(page).getByRole('button', { name: COPY.demoReset, exact: true }).click();
  await expect(current(page)).toHaveText(STEP_LABELS.launcher);
  await expect(steps(page).getByRole('button').first()).toHaveText(STEP_LABELS.launcher);

  const start = panel(page).locator('.btn[data-step=ai-pulpit]');
  await expect(start).toHaveAccessibleName(AI_COPY.demoStart);
  await start.click();
  await expect(current(page)).toHaveText(AI_STEP_LABELS['ai-pulpit']);
  // Seniorka sama otwiera tablicę: panel idzie za nią.
  await phone(page).locator('[data-action=open-feed]').click();
  await expect(current(page)).toHaveText(AI_STEP_LABELS['ai-feed']);
  expect(errors).toEqual([]);
});
