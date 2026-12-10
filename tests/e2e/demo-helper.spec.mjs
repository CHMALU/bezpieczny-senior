import { test, expect } from '@playwright/test';
import { COPY } from '../../shared/data.js';
import { STEPS, STEP_LABELS, HELPER_STEPS, HELPER_STEP_LABELS } from '../../shared/scenario.js';
import { expectNoA11yViolations, stubVoice } from './helpers.mjs';

// Widok demo ze scenariuszem Pomocnika: start przyciskiem i klawiszem 2, lista kroków przełącza się sama, Dalej przez
// wszystkie kroki, Od nowa wraca do scenariusza SMS; głos czyta krok. Projekty demo-720 i demo-1080.
const FRAME = `iframe[title="${COPY.demoPhoneSenior}"]`;
const phone = (page) => page.frameLocator(FRAME);
const screen = (page, name) => phone(page).locator(`[data-screen=${name}]`);
const appFrame = (page) => page.frames().find((frame) => new URL(frame.url()).pathname.endsWith('/senior/'));
const spoken = (page) => appFrame(page).evaluate(() => window.__spoken);
const panel = (page) => page.getByRole('region', { name: COPY.demoTitle });
const panelButton = (page, name) => panel(page).getByRole('button', { name, exact: true });
const steps = (page) => page.getByRole('list', { name: COPY.demoSteps }).getByRole('button');

async function expectCurrent(page, label) {
  await expect(page.getByRole('list', { name: COPY.demoSteps }).getByRole('button', { name: label, exact: true }))
    .toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[aria-current]')).toHaveCount(1);
}

// Ekran telefonu po każdym kroku Pomocnika.
const SCREEN = {
  'help-app': 'home', 'help-ask': 'helper', 'help-messages': 'launcher', 'help-anna': 'inbox', 'help-add': 'thread',
  'help-gallery': 'gallery', 'help-send': 'preview', 'help-sent': 'thread',
};

test('„Pomocnik: zdjęcie dla Anny”: lista kroków Pomocnika, Dalej przez wszystkie, Wstecz, Od nowa → pulpit i lista SMS', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(steps(page)).toHaveText(STEPS.map((s) => STEP_LABELS[s]));
  await expect(panelButton(page, COPY.demoHelperStart)).toBeVisible();
  await panelButton(page, COPY.demoHelperStart).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(steps(page)).toHaveText(HELPER_STEPS.map((s) => HELPER_STEP_LABELS[s]));
  await expectCurrent(page, HELPER_STEP_LABELS['help-app']);
  await expectNoA11yViolations(page);

  for (const step of HELPER_STEPS.slice(1)) {
    await panelButton(page, COPY.demoNext).click();
    await expect(screen(page, SCREEN[step]), step).toBeVisible();
    await expectCurrent(page, HELPER_STEP_LABELS[step]);
  }
  await expect(phone(page).locator('[data-guide-card]')).toContainText(COPY.guideDone);
  await expect(phone(page).locator('[data-sent-photo]')).toBeVisible();
  await expect(page.locator('.step.is-done')).toHaveCount(HELPER_STEPS.length - 1);
  await panelButton(page, COPY.demoNext).click(); // koniec: bez zmian
  await expectCurrent(page, HELPER_STEP_LABELS['help-sent']);
  await panelButton(page, COPY.demoPrev).click();
  await expect(screen(page, 'preview')).toBeVisible();
  await expectCurrent(page, HELPER_STEP_LABELS['help-send']);
  // Skok z listy kroków.
  await page.getByRole('list', { name: COPY.demoSteps })
    .getByRole('button', { name: HELPER_STEP_LABELS['help-anna'], exact: true }).click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(phone(page).locator('[data-guide-card]')).toContainText(COPY.guideSteps.anna);

  await panelButton(page, COPY.demoReset).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(phone(page).locator('[data-guide]')).toHaveCount(0);
  await expect(steps(page)).toHaveText(STEPS.map((s) => STEP_LABELS[s]));
  await expectCurrent(page, STEP_LABELS.launcher);
  expect(errors).toEqual([]);
});

test('klawisz 2 startuje Pomocnika, 1 scenariusz SMS; klawisze widać na przyciskach scenariuszy', async ({ page }) => {
  await page.goto('');
  await expect(screen(page, 'launcher')).toBeVisible();
  // Klawisze startu na przyciskach scenariuszy (widoczne i w aria-keyshortcuts).
  await expect(panelButton(page, COPY.demoStart)).toHaveAttribute('aria-keyshortcuts', '1');
  await expect(panelButton(page, COPY.demoHelperStart)).toHaveAttribute('aria-keyshortcuts', '2');
  await expect(panelButton(page, COPY.demoHelperStart).locator('kbd')).toHaveText('2');
  await expect(panelButton(page, COPY.demoStart).locator('kbd')).toHaveText('1');
  await page.keyboard.press('2');
  await expect(screen(page, 'home')).toBeVisible();
  await expectCurrent(page, HELPER_STEP_LABELS['help-app']);
  await page.keyboard.press('ArrowRight');
  await expect(screen(page, 'helper')).toContainText(COPY.helperAnswer);
  await expectCurrent(page, HELPER_STEP_LABELS['help-ask']);
  await page.keyboard.press('1');
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, STEP_LABELS.sms);
  await expect(steps(page)).toHaveText(STEPS.map((s) => STEP_LABELS[s]));
});

test('Pomocnik w ramce dotykiem przełącza listę; głos czyta odpowiedź i każdy krok (stub głosu)', async ({ page }) => {
  await stubVoice(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(screen(page, 'launcher')).toBeVisible();
  await appFrame(page).waitForLoadState('load');
  await phone(page).getByRole('button', { name: COPY.appName, exact: true }).click();
  await phone(page).getByRole('button', { name: COPY.btnHelp }).click();
  await expectCurrent(page, HELPER_STEP_LABELS['help-ask']); // samo wejście do Pomocnika przełącza listę
  await phone(page).getByRole('button', { name: COPY.helperQuestion }).click();
  await expect.poll(() => spoken(page)).toEqual([COPY.helperAnswer]);
  await phone(page).getByRole('button', { name: COPY.btnStartGuide }).click();
  await expectCurrent(page, HELPER_STEP_LABELS['help-messages']);
  await expect.poll(() => spoken(page)).toEqual([COPY.helperAnswer, COPY.guideSteps.messages]);
  await panelButton(page, COPY.demoNext).click();
  await expect.poll(() => spoken(page)).toEqual([COPY.helperAnswer, COPY.guideSteps.messages, COPY.guideSteps.anna]);
  // 🔊 w karcie czyta jeszcze raz; wyłączony głos w panelu: krok bez czytania.
  await phone(page).locator('[data-guide-card]').getByRole('button', { name: COPY.btnSpeak }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe(COPY.guideSteps.anna);
  await page.getByRole('switch', { name: COPY.demoVoice }).click();
  const before = (await spoken(page)).length;
  await panelButton(page, COPY.demoNext).click();
  await expect(phone(page).locator('[data-guide-card]')).toContainText(COPY.guideSteps.add);
  expect((await spoken(page)).length).toBe(before);
});
