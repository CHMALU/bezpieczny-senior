import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { STEPS, STEP_LABELS } from '../../shared/scenario.js';
import { expectNoA11yViolations, guardExternalRequests, stubVoice } from './helpers.mjs';

// Widok demo (projektor): panel prezentera obok telefonu seniora w ramce. Projekty demo-720 i demo-1080.
const FRAME = `iframe[title="${COPY.demoPhoneSenior}"]`;
const phone = (page) => page.frameLocator(FRAME);
const screen = (page, name) => phone(page).locator(`[data-screen=${name}]`);
// Ramka seniora jako obiekt Frame (do evaluate w dokumencie aplikacji); obok jest też ramka telefonu Anny.
const appFrame = (page) => page.frames().find((frame) => new URL(frame.url()).pathname.endsWith('/senior/'));
const ANNA_FRAME = 'iframe[title="Telefon Anny"]';
const SENIOR_DEVICE = '[data-slot=senior] .device';
const ANNA_DEVICE = '[data-slot=rodzina] .device';
// Miejsce telefonu na scenie: podpis nad ramką i ramka.
const SENIOR_SLOT = '[data-slot=senior]';
const spoken = (page) => appFrame(page).evaluate(() => window.__spoken);

const panel = (page) => page.getByRole('region', { name: COPY.demoTitle });
const panelButton = (page, name) => panel(page).getByRole('button', { name, exact: true });
const stepButton = (page, step) =>
  page.getByRole('list', { name: COPY.demoSteps }).getByRole('button', { name: STEP_LABELS[step], exact: true });
const voiceSwitch = (page) => page.getByRole('switch', { name: COPY.demoVoice });

// Bieżący krok w panelu: dokładnie jeden przycisk listy ma aria-current="step".
async function expectCurrent(page, step) {
  await expect(stepButton(page, step)).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('[aria-current]')).toHaveCount(1);
}

// Błędy JS strony i ramki zbierane od początku testu.
function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

async function openDemo(page) {
  await page.goto('');
  await expect(screen(page, 'launcher')).toBeVisible();
}

test('układ: ramka i panel w oknie, podpisy telefonów, stopka, tytuł z COPY, bez zapytań na zewnątrz i pól, a11y', async ({ page }) => {
  const external = guardExternalRequests(page);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // axe bez czekania na wejście ekranu w ramce
  await openDemo(page);
  await expectCurrent(page, 'launcher');
  const { width, height } = page.viewportSize();
  const labels = page.locator('.device-label');
  await expect(labels).toHaveText(['Halina, 75 lat', 'Anna, córka']);
  for (const box of [await page.locator(FRAME).boundingBox(), await page.locator(SENIOR_DEVICE).boundingBox(),
    await page.locator(ANNA_FRAME).boundingBox(), await page.locator(ANNA_DEVICE).boundingBox(),
    await panel(page).boundingBox(), await labels.first().boundingBox(), await labels.last().boundingBox()]) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }
  await expect(page.getByText(COPY.footer)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]))
    .toEqual([width, height]);

  await expect(page).toHaveTitle(COPY.demoTitle);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(COPY.demoTitle);
  const iframe = page.locator(FRAME);
  await expect(iframe).toHaveAttribute('src', 'senior/?demo=1');
  await expect(iframe).toHaveAttribute('width', '390');
  await expect(iframe).toHaveAttribute('height', '844');
  // Telefon Anny obok telefonu seniora, ten sam rozmiar ramki.
  const anna = page.locator(ANNA_FRAME);
  await expect(anna).toBeVisible();
  await expect(anna).toHaveAttribute('src', 'rodzina/?demo=1');
  await expect(anna).toHaveAttribute('width', '390');
  await expect(anna).toHaveAttribute('height', '844');
  expect((await anna.boundingBox()).x).toBeGreaterThan((await iframe.boundingBox()).x);

  // Podpis nad telefonem, nie na nim.
  const seniorLabel = await labels.first().boundingBox();
  expect(seniorLabel.y + seniorLabel.height).toBeLessThanOrEqual((await page.locator(SENIOR_DEVICE).boundingBox()).y + 1);

  // Panel: przyciski, lista kroków z STEPS w tej kolejności (nad nią nazwa scenariusza), przełącznik głosu, podpowiedź
  // klawiszy zwinięta pod „Klawisze”.
  for (const name of [COPY.demoStart, COPY.demoPrev, COPY.demoNext, COPY.demoReset]) {
    await expect(panelButton(page, name)).toBeVisible();
  }
  await expect(panelButton(page, COPY.demoStart)).toHaveClass(/btn--primary/);
  await expect(panelButton(page, COPY.demoHelperStart)).not.toHaveClass(/btn--primary/);
  await expect(page.locator('#steps-title')).toHaveText(`${COPY.demoSteps}: ${COPY.demoStart}`);
  await expect(page.getByRole('list', { name: COPY.demoSteps }).getByRole('button'))
    .toHaveText(STEPS.map((step) => STEP_LABELS[step]));
  await expect(page.getByRole('list', { name: COPY.demoSteps }).getByRole('button')).toHaveText([
    'Pulpit telefonu', 'SMS przychodzi', 'Lista wiadomości', 'Ostrzeżenie w rozmowie', 'Blokada linku',
    'Telefon do Anny', 'Usunięta i zgłoszona', 'Ekran aplikacji',
  ]);
  await expect(voiceSwitch(page)).toBeVisible();
  // Opis głosu tylko dla czytnika ekranu (aria-describedby przełącznika), nie dla sali.
  await expect(page.getByText(COPY.demoVoiceHint)).toHaveClass(/visually-hidden/);
  await expect(page.getByRole('list', { name: COPY.demoKeysTitle })).toBeHidden();
  await page.getByText(COPY.demoKeysTitle, { exact: true }).click();
  for (const { keys, label } of COPY.demoKeys) {
    for (const key of keys) await expect(page.locator('kbd', { hasText: key }).first()).toBeVisible();
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.locator('input, form, a[href]')).toHaveCount(0);
  await expect(phone(page).locator('input, form, a[href]')).toHaveCount(0);
  await expect(page.frameLocator(ANNA_FRAME).locator('input, form, a[href]')).toHaveCount(0);
  // Bez service workera (testy go blokują, zob. senior-pwa.spec.mjs) notki o pracy bez internetu nie ma.
  await expect(page.locator('[data-offline]')).toBeHidden();

  await expectNoA11yViolations(page);
  expect(external()).toEqual([]);
});

test('„Fałszywy SMS (InPost)”: baner na pulpicie w ramce, w panelu bieżący krok „SMS przychodzi”', async ({ page }) => {
  await openDemo(page);
  await panelButton(page, COPY.demoStart).click();
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(phone(page).locator('[data-badge]')).toBeVisible();
  await expectCurrent(page, 'sms');
});

test('Dalej z „Usunięta i zgłoszona” → „Ekran aplikacji” (zatrzymane oszustwo), dalej koniec', async ({ page }) => {
  await openDemo(page);
  await stepButton(page, 'reported').click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await expectCurrent(page, 'reported');
  await panelButton(page, COPY.demoNext).click();
  await expect(screen(page, 'home')).toContainText(COPY.shieldStopped);
  await expectCurrent(page, 'home');
  await expect(stepButton(page, 'home')).toHaveText(STEP_LABELS.home);
  await panelButton(page, COPY.demoNext).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expectCurrent(page, 'home');
  await panelButton(page, COPY.demoPrev).click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await expectCurrent(page, 'reported');
});

test('Dalej, Wstecz, skok z listy kroków, Od nowa', async ({ page }) => {
  await openDemo(page);
  await panelButton(page, COPY.demoStart).click();
  await expectCurrent(page, 'sms');
  // Z „SMS przychodzi” (krok 2 z 8) trzy razy Dalej: lista, rozmowa, blokada.
  for (let i = 0; i < 3; i += 1) await panelButton(page, COPY.demoNext).click();
  await expect(screen(page, 'blocked')).toBeVisible();
  await expectCurrent(page, 'blocked');
  await panelButton(page, COPY.demoPrev).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expectCurrent(page, 'thread');
  await stepButton(page, 'call').click();
  await expect(screen(page, 'call')).toBeVisible();
  await expectCurrent(page, 'call');
  await panelButton(page, COPY.demoReset).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expectCurrent(page, 'launcher');
  await expect(phone(page).locator('[data-banner]')).toHaveCount(0);
});

test('klawisze na stronie: 1 start, PageDown/spacja/→ dalej, ←/PageUp wstecz, 0 od nowa', async ({ page }) => {
  await openDemo(page);
  await page.keyboard.press('1');
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, 'sms');
  await page.keyboard.press('PageDown');
  await expect(screen(page, 'inbox')).toBeVisible();
  await expectCurrent(page, 'inbox');
  await page.keyboard.press('ArrowLeft');
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, 'sms');
  await page.keyboard.press('0');
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(phone(page).locator('[data-banner]')).toHaveCount(0);
  await expectCurrent(page, 'launcher');
  await page.keyboard.press(' ');
  await expectCurrent(page, 'sms');
  await page.keyboard.press('ArrowRight');
  await expectCurrent(page, 'inbox');
  await page.keyboard.press('PageUp');
  await expectCurrent(page, 'sms');
  // Strona się nie przewinęła (spacja i PageDown przewijają domyślnie).
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
});

test('spacja po kliknięciu przycisku panelu myszą: dalej, nie drugi raz ten przycisk', async ({ page }) => {
  await openDemo(page);
  await panelButton(page, COPY.demoStart).click();
  await expectCurrent(page, 'sms');
  await page.keyboard.press(' ');
  await expectCurrent(page, 'inbox');
});

test('klawisze z fokusem w ramce (Review Focus: klawisze w ramce)', async ({ page }) => {
  await openDemo(page);
  // Kliknięcie w niebo na zrzucie pulpitu (pod paskiem stanu, z dala od ikon) przenosi fokus do ramki.
  await screen(page, 'launcher').click({ position: { x: 8, y: 60 } });
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('IFRAME');
  await page.keyboard.press('PageDown');
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, 'sms');
  await page.keyboard.press('PageDown');
  await expect(screen(page, 'inbox')).toBeVisible();
  await expectCurrent(page, 'inbox');
  await page.keyboard.press('1');
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, 'sms');
  await page.keyboard.press('0');
  await expect(screen(page, 'launcher')).toBeVisible();
  await expectCurrent(page, 'launcher');
});

// Ekran aplikacji przed SMS-em nie jest krokiem („Ekran aplikacji” to koniec scenariusza): panel wskazuje krok kotwicy
// (pulpit), Wstecz wraca na sam pulpit, a Dalej liczy od niego.
test('klik w ikonę aplikacji w ramce przed SMS-em → bieżący „Pulpit telefonu”; Wstecz → pulpit, Dalej → „SMS przychodzi”', async ({ page }) => {
  await openDemo(page);
  await phone(page).getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expectCurrent(page, 'launcher');
  await panelButton(page, COPY.demoPrev).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expectCurrent(page, 'launcher');
  await phone(page).getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await panelButton(page, COPY.demoNext).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(phone(page).locator('[data-banner]')).toBeVisible();
  await expectCurrent(page, 'sms');
});

// Pasek nawigacji w ramce się nie przebudowuje: z fokusem na klikniętym „Wstecz” spacja nacisnęłaby go drugi raz
// (lista → pulpit) zamiast „Dalej”.
test('spacja po kliknięciu myszą przycisku w telefonie: dalej, nie drugi raz ten przycisk', async ({ page }) => {
  await openDemo(page);
  await stepButton(page, 'thread').click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await phone(page).getByRole('navigation', { name: COPY.navLabel })
    .getByRole('button', { name: COPY.navBack, exact: true }).click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expectCurrent(page, 'inbox'); // lista po przeczytaniu: krok kotwicy
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('IFRAME');
  await page.keyboard.press(' ');
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expectCurrent(page, 'thread');
});

// Pasek nawigacji jest częścią aplikacji, więc jest też w ramce; bieżący krok „Pulpit telefonu” (STEP_LABELS).
test('„Ekran główny” na pasku nawigacji w ramce → pulpit, panel pokazuje „Pulpit telefonu”', async ({ page }) => {
  await openDemo(page);
  await phone(page).getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await phone(page).getByRole('navigation', { name: COPY.navLabel })
    .getByRole('button', { name: COPY.navHome, exact: true }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expectCurrent(page, 'launcher');
});

test('10× PageDown szybko, Od nowa, skok na „Telefon do Anny”, Rozłącz (Review Focus 5)', async ({ page }) => {
  const errors = collectErrors(page);
  await openDemo(page);
  for (let i = 0; i < 10; i += 1) await page.keyboard.press('PageDown');
  await expectCurrent(page, 'home');
  await expect(screen(page, 'home')).toContainText(COPY.shieldStopped);
  await expect(phone(page).locator('[data-banner]')).toHaveCount(0);
  await phone(page).getByRole('navigation', { name: COPY.navLabel })
    .getByRole('button', { name: COPY.navHome, exact: true }).click();
  await phone(page).getByRole('button', { name: COPY.inboxTitle, exact: true }).click();
  await expect(phone(page).locator('[data-thread=scam-inpost]')).toHaveCount(0);

  await panelButton(page, COPY.demoReset).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await stepButton(page, 'call').click();
  await expect(screen(page, 'call')).toBeVisible();
  await expectCurrent(page, 'call');
  await phone(page).getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expectCurrent(page, 'thread');
  await expect(phone(page).locator('[data-banner]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('panel wczytany po ramce: i tak pokazuje bieżący krok', async ({ page }) => {
  // demo.js przychodzi później niż aplikacja w ramce: jej pierwsze zdarzenie kroku idzie w próżnię.
  await page.route('**/demo/demo.js', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 1500); });
    await route.continue();
  });
  await openDemo(page);
  await expectCurrent(page, 'launcher');
});

test('Głos: bez nagrań i bez polskiego głosu przełącznik nieaktywny z opisem, bez błędów (Review Focus 3)', async ({ page }) => {
  const errors = collectErrors(page);
  await stubVoice(page, { polish: false, clips: false });
  await openDemo(page);
  await expect(voiceSwitch(page)).toBeDisabled();
  await expect(page.getByText(COPY.demoNoVoice)).toBeVisible();
  await stepButton(page, 'thread').click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(phone(page).getByRole('button', { name: COPY.btnSpeak })).toHaveCount(0);
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});

// Komputer z projektorem: Chrome na Linuksie bez polskiego głosu syntezy, ale z nagraniami.
test('Głos: bez polskiego głosu syntezy przełącznik działa, ramka czyta nagranie', async ({ page }) => {
  await stubVoice(page, { polish: false });
  await openDemo(page);
  await expect(voiceSwitch(page)).toBeEnabled();
  await expect(voiceSwitch(page)).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(COPY.demoNoVoice)).toBeHidden();
  await stepButton(page, 'thread').click();
  await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
  await expect(phone(page).getByRole('button', { name: COPY.btnSpeak })).toBeVisible();
});

test('Głos: przełącznik wyłącza czytanie w ramce, także po przeładowaniu ramki', async ({ page }) => {
  await stubVoice(page);
  await openDemo(page);
  const sw = voiceSwitch(page);
  await expect(sw).toBeEnabled();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(COPY.demoNoVoice)).toBeHidden();
  await stepButton(page, 'thread').click();
  await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);

  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await panelButton(page, COPY.demoReset).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await stepButton(page, 'thread').click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  expect(await spoken(page)).toEqual([COPY.warningSpeech]);

  // Przeładowana ramka zaczyna z czytaniem włączonym; panel wysyła swoje ustawienie jeszcze raz.
  await appFrame(page).evaluate(() => location.reload());
  await expect(screen(page, 'launcher')).toBeVisible();
  await appFrame(page).waitForLoadState('load');
  await stepButton(page, 'thread').click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  expect(await spoken(page)).toEqual([]);

  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await panelButton(page, COPY.demoReset).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await stepButton(page, 'thread').click();
  await expect.poll(() => spoken(page)).toEqual([COPY.warningSpeech]);
});

// Baner rozwija się 280 ms i odsuwa ekran w dół: klik w trakcie trafiałby w ekran pod nim. Testy historii bez ruchu.
test('Wstecz w ramce po „Rozłącz” wraca o jeden ekran', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDemo(page);
  await panelButton(page, COPY.demoStart).click(); // pulpit z banerem: dalej wpis 0
  await expect(screen(page, 'launcher')).toBeVisible();
  await phone(page).locator('[data-banner] button').click(); // rozmowa: wpis 1
  await expect(screen(page, 'thread')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnCallAnna }).click(); // połączenie: wpis 2
  await expect(screen(page, 'call')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnHangUp }).click(); // własne history.back() aplikacji
  await expect(screen(page, 'thread')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnBack, exact: true }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.appName, exact: true }).click(); // wpis 1
  await expect(screen(page, 'home')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnHelp }).click();
  await expect(screen(page, 'helper')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnBack, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
});

test('Wstecz w ramce: powrót aplikacji, który cofnął wpis strony, nie połyka następnego Wstecz', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDemo(page);
  await panelButton(page, COPY.demoStart).click(); // pulpit z banerem: wpis 0
  await expect(screen(page, 'launcher')).toBeVisible();
  await phone(page).locator('[data-banner] button').click(); // rozmowa: wpis 1
  await expect(screen(page, 'thread')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnCallAnna }).click(); // połączenie: wpis 2
  await expect(screen(page, 'call')).toBeVisible();
  // Historia ramki jest wspólna ze stroną: wpis strony nad wpisem połączenia. history.back() aplikacji po
  // „Rozłącz” cofa wtedy wpis strony, a ramka nie dostaje popstate.
  await page.evaluate(() => history.pushState(null, '', '#strona'));
  await phone(page).getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toBeVisible();
  await expect(page).not.toHaveURL(/#strona$/);
  await stepButton(page, 'inbox').click(); // lista w miejscu wpisu połączenia
  await expect(screen(page, 'inbox')).toBeVisible();
  await phone(page).locator('[data-thread=scam-inpost]').click(); // rozmowa: wpis 4
  await expect(screen(page, 'thread')).toBeVisible();
  await phone(page).getByRole('button', { name: COPY.btnBack, exact: true }).click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(phone(page).locator('[data-thread=scam-inpost]')).toBeVisible();
});

test('skala liczona przy zmianie rozmiaru okna; 1280×600 (projektor bez pełnego ekranu) też się mieści', async ({ page }) => {
  await openDemo(page);
  // Okno 720p z paskami przeglądarki: podpisy, ramki, panel i stopka nadal w oknie, bez przewijania.
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect.poll(async () => (await page.locator(SENIOR_SLOT).boundingBox()).height).toBeCloseTo(600 - 2 * 32, 0);
  // Panel najdłuższy przy liście kroków Pomocnika (8 kroków, dłuższe nazwy).
  await page.keyboard.press('2');
  await expect(page.locator('#steps-title')).toContainText(COPY.demoHelperStart);
  for (const box of [await page.locator(SENIOR_DEVICE).boundingBox(), await page.locator(ANNA_DEVICE).boundingBox(),
    await page.locator('.device-label').first().boundingBox(), await panel(page).boundingBox()]) {
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(600);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
  }
  await expect(page.getByText(COPY.footer)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(600);
  // Większe okno: ramka z podpisem rośnie do wysokości okna bez marginesów.
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect.poll(async () => (await page.locator(SENIOR_SLOT).boundingBox()).height).toBeCloseTo(768 - 2 * 32, 0);
  // 1080p: bez górnej granicy skali telefony są większe niż naturalny rozmiar (ekran 844 px).
  await page.setViewportSize({ width: 1920, height: 1080 });
  await expect.poll(async () => (await page.locator(SENIOR_SLOT).boundingBox()).height).toBeCloseTo(1080 - 2 * 32, 0);
  expect((await page.locator(FRAME).boundingBox()).height).toBeGreaterThan(900);
});
