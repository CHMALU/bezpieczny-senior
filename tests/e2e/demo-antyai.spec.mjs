import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { STEP_LABELS } from '../../shared/scenario.js';
import { AI_STEPS, AI_STEP_LABELS } from '../../shared/scenario-antyai.js';
import { AI_COPY, AI_MESSAGE } from '../../shared/data-antyai.js';

// Widok demo: trzeci scenariusz „Tryb Anty-AI: reklama z celebrytą” (przycisk i klawisz 3). Projekty demo-720/1080.
const phone = (page) => page.frameLocator(`iframe[title="${COPY.demoPhoneSenior}"]`);
const panel = (page) => page.getByRole('region', { name: COPY.demoTitle });
const steps = (page) => page.getByRole('list', { name: COPY.demoSteps });
const current = (page) => page.locator('[aria-current=step]');

test('klawisz 3 i przycisk: kroki Anty-AI w panelu, Dalej przez wszystkie, Od nowa wraca do kroków SMS-a', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(phone(page).locator('[data-screen=launcher]')).toBeVisible();
  await expect(current(page)).toHaveText(STEP_LABELS.launcher);

  await page.keyboard.press('3');
  await expect(current(page)).toHaveText(AI_STEP_LABELS['ai-new']);
  await expect(steps(page).getByRole('button')).toHaveText(AI_STEPS.map((s) => AI_STEP_LABELS[s]));
  await expect(phone(page).locator('[data-badge]')).toBeVisible();

  for (const step of AI_STEPS.slice(1)) {
    await panel(page).getByRole('button', { name: COPY.demoNext, exact: true }).click();
    await expect(current(page)).toHaveText(AI_STEP_LABELS[step]);
    await expect(current(page)).toHaveCount(1);
  }
  await expect(phone(page).getByText(AI_COPY.deleted)).toBeVisible();

  await panel(page).getByRole('button', { name: COPY.demoReset, exact: true }).click();
  await expect(current(page)).toHaveText(STEP_LABELS.launcher);
  await expect(steps(page).getByRole('button').first()).toHaveText(STEP_LABELS.launcher);

  const start = panel(page).locator('.btn[data-step=ai-new]');
  await expect(start).toHaveAccessibleName(`${AI_COPY.demoStart} ${AI_COPY.demoKey.keys[0]}`);
  await start.click();
  await expect(current(page)).toHaveText(AI_STEP_LABELS['ai-new']);
  await steps(page).getByRole('button', { name: AI_STEP_LABELS['ai-blocked'], exact: true }).click();
  await expect(phone(page).getByText(AI_COPY.blocked)).toBeVisible();
  await expect(phone(page).getByText(AI_MESSAGE.group)).toBeVisible();
  expect(errors).toEqual([]);
});
