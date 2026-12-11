import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { FAMILY_COPY, NOTICE_TEXT, NOTICE_TITLE, MAMA } from '../../shared/data-rodzina.js';
import { STEP_LABELS } from '../../shared/scenario.js';
import { expectNoA11yViolations, guardExternalRequests } from './helpers.mjs';

// Telefon Anny (rodzina/?demo=1) obok telefonu seniora w widoku demo. Projekty demo-720 i demo-1080.
const SENIOR = `iframe[title="${COPY.demoPhoneSenior}"]`;
const ANNA = `iframe[title="${FAMILY_COPY.title}"]`;
const senior = (page) => page.frameLocator(SENIOR);
const anna = (page) => page.frameLocator(ANNA);
const panelButton = (page, name) =>
  page.getByRole('region', { name: COPY.demoTitle }).getByRole('button', { name, exact: true });
const stepButton = (page, step) =>
  page.getByRole('list', { name: COPY.demoSteps }).getByRole('button', { name: STEP_LABELS[step], exact: true });
const notice = (page, kind) => anna(page).locator(`[data-notice=${kind}]`);
const LABEL = 'dopłata do paczki';

test('telefon Anny: obok seniora, powiadomienia z kroków SMS bez treści i numeru, połączenie od mamy, reset, a11y', async ({ page }) => {
  const external = guardExternalRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(senior(page).locator('[data-screen=launcher]')).toBeVisible();
  await expect(anna(page).locator('[data-screen=family-home]')).toBeVisible();
  await expect(anna(page).getByText(FAMILY_COPY.noticesEmpty)).toBeVisible();
  const s = await page.locator(SENIOR).boundingBox();
  const a = await page.locator(ANNA).boundingBox();
  expect(a.x).toBeGreaterThanOrEqual(s.x + s.width);
  expect(Math.abs(a.y - s.y)).toBeLessThan(1);
  expect(a.height).toBeCloseTo(s.height, 0);

  // SMS przychodzi → powiadomienie u góry i na liście (tytuł, opis; najnowsze z tłem „nowe”), licznik tygodnia.
  await panelButton(page, COPY.demoStart).click();
  await expect(notice(page, 'sms')).toContainText(NOTICE_TITLE.sms());
  await expect(notice(page, 'sms')).toContainText(NOTICE_TEXT.sms(LABEL));
  await expect(notice(page, 'sms')).toHaveClass(/notice--new/);
  const heads = anna(page).locator('[data-heads]');
  await expect(heads).toContainText(NOTICE_TITLE.sms());
  await expect(heads).toContainText(NOTICE_TEXT.sms(LABEL));
  await expect(anna(page).locator('.week')).toContainText('48 sprawdzonych wiadomości');
  await expect(anna(page).locator('.week')).toContainText('3 zatrzymane oszustwa');
  // Kropka za każdą sprawdzoną wiadomość, zatrzymane oszustwa czerwone (na końcu).
  await expect(anna(page).locator('.week__dots .week__dot')).toHaveCount(48);
  await expect(anna(page).locator('.week__dots .week__dot--stopped')).toHaveCount(3);
  await expect(anna(page).locator('.shield-state')).toContainText(FAMILY_COPY.shieldStopped);
  // W demo powiadomienie u góry zostaje do następnego kroku seniorki (puenta kroku nie znika po kilku sekundach).
  await stepButton(page, 'inbox').click();
  await expect(heads.locator('button')).toHaveCount(0);
  await stepButton(page, 'blocked').click();
  await expect(notice(page, 'link')).toContainText(NOTICE_TEXT.link());
  await expect(notice(page, 'link')).toHaveClass(/notice--new/);
  await expect(notice(page, 'sms')).not.toHaveClass(/notice--new/);

  // Telefon do Anny → połączenie przychodzące od „Mama”; seniorka się rozłącza → koniec połączenia u Anny.
  await stepButton(page, 'call').click();
  const call = anna(page).locator('[data-screen=family-call]');
  await expect(call.getByRole('heading', { level: 1 })).toHaveText(MAMA.name);
  await expect(call).toContainText(FAMILY_COPY.callIncoming);
  await expect(call).toContainText(FAMILY_COPY.callAfterScam(LABEL));
  await expectNoA11yViolations(page);
  await senior(page).getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(call).toHaveCount(0);
  await expect(anna(page).locator('[data-screen=family-home]')).toBeVisible();

  await stepButton(page, 'reported').click();
  await expect(notice(page, 'reported')).toContainText(NOTICE_TEXT.reported());
  await expect(anna(page).locator('[data-notice]')).toHaveCount(3);
  // Prywatność: u Anny nigdy treść SMS-a, numer nadawcy ani link.
  const shown = await anna(page).locator('body').innerHTML();
  for (const secret of [SCAM_SMS.text, SCAM_SMS.from, SCAM_SMS.link]) expect(shown).not.toContain(secret);
  await expect(anna(page).locator('input, form, a[href]')).toHaveCount(0);
  await expectNoA11yViolations(page);

  // Od nowa → powiadomienia znikają.
  await panelButton(page, COPY.demoReset).click();
  await expect(anna(page).locator('[data-notice]')).toHaveCount(0);
  await expect(anna(page).getByText(FAMILY_COPY.noticesEmpty)).toBeVisible();
  expect(external()).toEqual([]);
});

test('telefon Anny samodzielnie: „Zdalna pomoc” wysyła prośbę, „Zadzwoń” i „Rozłącz”, a11y', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('rodzina/');
  // Rozmiary zwykłej aplikacji: przyciski w jednym wierszu, po 56 px (średni przycisk Material 3).
  for (const name of [FAMILY_COPY.btnCallMama, FAMILY_COPY.btnRemote]) {
    expect((await page.getByRole('button', { name }).boundingBox()).height).toBe(56);
  }
  await page.getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  await expect(page.getByText(FAMILY_COPY.remoteSent)).toBeVisible();
  await expect(page.getByRole('button', { name: FAMILY_COPY.btnRemoteSent })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: FAMILY_COPY.btnCallMama }).click();
  const call = page.locator('[data-screen=family-call]');
  await expect(call.getByRole('heading', { level: 1 })).toHaveText(MAMA.name);
  await expect(call).toContainText(FAMILY_COPY.callConnecting);
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: FAMILY_COPY.btnHangUp }).click();
  await expect(page.locator('[data-screen=family-home]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expectNoA11yViolations(page);
});
