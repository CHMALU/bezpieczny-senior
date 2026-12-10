import { test, expect } from '@playwright/test';
import {
  PULPIT_BUTTONS, coveredByBanner, expectNoA11yViolations, installClock, pauseClock, sendCommand as send,
  gotoStep as goto, openAppWithBanner,
} from './helpers.mjs';
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { TOAST_MS } from '../../senior/screens/inbox.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // Zdarzenia aplikacji zbiera osobna instancja kanału (trzymana w window, żeby jej nie sprzątnął GC).
    window.__events = [];
    window.__eventsChannel = new BroadcastChannel('bezpieczny-senior-2');
    window.__eventsChannel.onmessage = ({ data }) => window.__events.push(data);
    // Każdy ekran, który choć na chwilę pojawił się w widoku (także przekierowany zaraz potem).
    window.__screens = [];
    new MutationObserver(() => {
      const screen = document.querySelector('[data-screen]');
      const scam = screen?.dataset.screen === 'thread' && screen.textContent.includes('Oplac do dzis');
      const name = screen && `${screen.dataset.screen}${scam ? ':scam' : ''}`;
      if (name && window.__screens.at(-1) !== name) window.__screens.push(name);
    }).observe(document, { childList: true, subtree: true });
  });
});

const screens = (page) => page.evaluate(() => window.__screens.splice(0));
const screen = (page, name) => page.locator(`[data-screen=${name}]`);

test('pełna ścieżka i zdarzenia bez treści', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // ścieżka i axe bez czekania na pokaz sprawdzania
  await page.clock.install(); await page.goto('senior/?demo=1#/home'); await goto(page, 'sms');
  const banner = page.locator('[data-banner]'); await expect(banner).toContainText(COPY.bannerTitle);
  await expect(screen(page, 'launcher')).toBeVisible(); // SMS przychodzi na pulpicie
  await expect(page.locator('a[href]')).toHaveCount(0);
  await banner.click();
  const thread = page.locator('[data-screen=thread]');
  await expect(thread).toContainText(SCAM_SMS.text); await expect(thread).toContainText(COPY.warningTitle);
  for (const r of COPY.reasons) await expect(thread).toContainText(r);
  await expect(page.locator('a[href]')).toHaveCount(0); await expect(page.locator('form, input')).toHaveCount(0);
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: SCAM_SMS.link }).click();
  await expect(page.locator('[data-screen=blocked]')).toContainText(COPY.blockText); await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await expect(page.locator('[data-screen=call]')).toContainText(DAUGHTER.label);
  await expect(page.getByText(COPY.callConnecting)).toBeVisible();
  await page.clock.runFor(3000); await expect(page.locator('[data-screen=call]')).toContainText(/00:0\d/);
  await page.getByRole('button', { name: COPY.btnHangUp }).click(); await expect(thread).toBeVisible();
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(page.locator('[data-screen=inbox]')).toContainText(COPY.reportedText);
  await expect(page.locator('[data-thread=scam-inpost]')).toHaveCount(0);
  const ev = await page.evaluate(() => window.__events);
  expect(ev.map(e => e.type).filter(t => t.startsWith('alert') || t.startsWith('call')))
    .toEqual(['alert.sms-suspicious', 'alert.link-blocked', 'call.started', 'alert.sms-reported']);
  expect(JSON.stringify(ev)).not.toMatch(/7700|inpost-doplata|paczka/);
});

test('Wstecz nie wraca do połączenia, blokady ani usuniętej wiadomości', async ({ page }) => {
  await page.goto('senior/?demo=1'); // pulpit: wpis 0
  await goto(page, 'sms'); await expect(page.locator('[data-banner]')).toBeVisible(); // SMS na pulpicie: dalej wpis 0
  await expect(screen(page, 'launcher')).toBeVisible();
  await page.getByRole('button', { name: COPY.inboxTitle }).click(); // lista z pulpitu: wpis 1
  await page.locator('[data-thread=scam-inpost]').click(); // rozmowa: wpis 2
  await page.getByRole('button', { name: SCAM_SMS.link }).click(); // blokada: wpis 3
  await page.getByRole('button', { name: COPY.btnCallAnna }).click(); // połączenie zastępuje blokadę
  await expect(screen(page, 'call')).toBeVisible();

  // Po „Rozłącz” jedno Wstecz: lista, nie połączenie.
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toBeVisible();
  await screens(page);
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  expect(await screens(page)).toEqual(['inbox']);

  // Z blokady „Wróć”, potem Wstecz: lista, nie blokada.
  await page.locator('[data-thread=scam-inpost]').click();
  await page.getByRole('button', { name: SCAM_SMS.link }).click();
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await screens(page);
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  expect(await screens(page)).toEqual(['inbox']);

  // „Usuń i zgłoś” z blokady, potem dwa razy Wstecz: nigdy rozmowa oszustwa ani blokada.
  await page.locator('[data-thread=scam-inpost]').click();
  await page.getByRole('button', { name: SCAM_SMS.link }).click();
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await screens(page);
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  await expect(page.getByText(COPY.reportedText)).toHaveCount(0);
  await page.goBack(); await expect(screen(page, 'inbox')).toBeVisible();
  await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible();
  const seen = await screens(page);
  expect(seen.filter((s) => s === 'thread:scam' || s === 'blocked' || s === 'call')).toEqual([]);
  await expect(page.locator('[data-thread=scam-inpost]')).toHaveCount(0);
});

test('„Usuń i zgłoś” z rozmowy otwartej z listy: Wstecz od razu na pulpit', async ({ page }) => {
  await page.goto('senior/?demo=1');
  await goto(page, 'sms'); await expect(page.locator('[data-banner]')).toBeVisible();
  await expect(screen(page, 'launcher')).toBeVisible();
  await page.getByRole('button', { name: COPY.inboxTitle }).click();
  await page.locator('[data-thread=scam-inpost]').click();
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await screens(page);
  await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible();
  await page.goForward(); await expect(screen(page, 'inbox')).toBeVisible();
  await expect(page.getByText(COPY.reportedText)).toHaveCount(0); // komunikat nie wraca
  expect((await screens(page)).filter((s) => s === 'thread:scam')).toEqual([]);
});

test('skok panelu do połączenia i blokady: „Rozłącz” i „Wróć” do rozmowy, Wstecz na pulpit', async ({ page }) => {
  const launcher = screen(page, 'launcher');
  await page.goto('senior/?demo=1'); await expect(launcher).toBeVisible();
  await goto(page, 'call'); await expect(screen(page, 'call')).toBeVisible();
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await page.goBack(); await expect(launcher).toBeVisible();

  await goto(page, 'blocked'); await expect(screen(page, 'blocked')).toBeVisible();
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await screens(page);
  await page.goBack(); await expect(launcher).toBeVisible();
  expect(await screens(page)).toEqual(['launcher']);
});

test('połączenie z ekranu głównego wraca na ekran główny; zdarzenie bez SMS-a ma afterScam: false', async ({ page }) => {
  await page.goto('senior/?demo=1#/home');
  await page.getByRole('button', { name: COPY.btnCallShort, exact: true }).click();
  await expect(screen(page, 'call')).toContainText(DAUGHTER.label);
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/home$/);
  const calls = await page.evaluate(() => window.__events.filter((e) => e.type === 'call.started'));
  expect(calls).toHaveLength(1);
  expect(calls[0].payload).toMatchObject({ type: 'call.started', afterScam: false, openedLink: false });
});

test('lista: etykieta tekstowa przy oszustwie, a11y', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // ścieżka i axe bez czekania na pokaz sprawdzania
  await page.goto('senior/?demo=1#/home'); await goto(page, 'inbox');
  const list = screen(page, 'inbox');
  await expect(list).toBeVisible();
  const items = list.locator('[data-thread]');
  await expect(items).toHaveCount(1 + THREADS.length);
  await expect(items.first()).toHaveAttribute('data-thread', SCAM_SMS.id);
  await expect(items.first()).toContainText(COPY.suspiciousLabel);
  for (const t of THREADS) await expect(list.locator(`[data-thread=${t.id}]`)).toContainText(t.text);
  await expectNoA11yViolations(page);
  await list.locator('[data-thread=anna]').click();
  const anna = screen(page, 'thread');
  await expect(anna).toContainText(THREADS[0].text);
  await expect(anna.locator('[data-bubble]')).toHaveCount(1 + THREADS[0].earlier.length);
  await expect(anna).not.toContainText(COPY.warningTitle);
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(list).toBeVisible();
});

test('podwójne dotknięcie banera daje jeden wpis historii (na pulpicie i na ekranie głównym)', async ({ page }) => {
  // Przycisk, nie kontener banera: zwinięty na początku wjazdu kontener sam przyjąłby klik (zob. senior-motion).
  const tap = page.locator('[data-banner] [data-action=tap-banner]');
  await page.goto('senior/?demo=1#/home'); await goto(page, 'sms');
  await expect(screen(page, 'launcher')).toBeVisible();
  let length = await page.evaluate(() => history.length);
  await tap.dblclick();
  await expect(screen(page, 'thread')).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length + 1);
  await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible();

  await openAppWithBanner(page);
  length = await page.evaluate(() => history.length);
  await tap.dblclick();
  await expect(screen(page, 'thread')).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length + 1);
  await page.goBack(); await expect(screen(page, 'home')).toBeVisible();
  await expect(page.locator('[data-banner]')).toHaveCount(0);
});

test('podwójne kliknięcie „Rozłącz” zostawia rozmowę z SMS-em (drugie nie trafia w przycisk rozmowy)', async ({ page }) => {
  // Bez wejścia ekranu z przesunięciem drugie kliknięcie trafia dokładnie tam, gdzie leży przycisk rozmowy.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('senior/?demo=1#/home'); await goto(page, 'thread');
  const callAnna = await page.getByRole('button', { name: COPY.btnCallAnna }).boundingBox();
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  const hangUp = page.getByRole('button', { name: COPY.btnHangUp });
  const box = await hangUp.boundingBox();
  // Punkt „Rozłącz” najbliżej środka „Zadzwoń do Anny” z rozmowy (dolne przyciski rozmowy leżą obok siebie).
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo + 4), hi - 4);
  const at = {
    x: clamp(callAnna.x + callAnna.width / 2, box.x, box.x + box.width) - box.x,
    y: clamp(callAnna.y + callAnna.height / 2, box.y, box.y + box.height) - box.y,
  };
  await hangUp.dblclick({ position: at });
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  // Założenie testu: w miejscu kliknięcia rozmowa ma przycisk („Zadzwoń do Anny” albo „Usuń i zgłoś”), więc drugie
  // kliknięcie by go trafiło.
  const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[data-action]')?.dataset.action,
    [box.x + at.x, box.y + at.y]);
  expect(['call-anna', 'delete-report']).toContain(under);
  const types = await page.evaluate(() => window.__events.map((e) => e.type));
  expect(types).not.toContain('alert.sms-reported');
  expect(types.filter((t) => t === 'call.started')).toHaveLength(1);
  await expect(screen(page, 'call')).toHaveCount(0);
});

test('baner nie zasłania treści ekranu: pulpit, ekran główny, Pomocnik', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // układ po wjeździe banera, bez czekania na animację
  await page.goto('senior/?demo=1');
  await goto(page, 'sms'); await expect(page.locator('[data-banner]')).toBeVisible();
  await expect(screen(page, 'launcher')).toBeVisible();
  expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
  expect(await coveredByBanner(page)).toEqual([]);
  await page.getByRole('button', { name: COPY.btnHelp }).click(); await expect(screen(page, 'helper')).toBeVisible();
  expect(await coveredByBanner(page)).toEqual([]);
  await page.goBack(); await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible();
  expect(await coveredByBanner(page, PULPIT_BUTTONS)).toEqual([]);
});

test('baner na każdym ekranie, dopóki SMS nie jest otwarty; licznik znika po przeczytaniu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // ścieżka i axe bez czekania na pokaz sprawdzania
  await page.goto('senior/?demo=1'); await goto(page, 'sms');
  const banner = page.locator('[data-banner]');
  await expect(banner).toHaveAttribute('role', 'status');
  await expect(banner).toContainText(SCAM_SMS.from);
  await expectNoA11yViolations(page);
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible(); await expect(banner).toBeVisible();
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await expect(screen(page, 'helper')).toBeVisible(); await expect(banner).toBeVisible();
  await page.goBack(); await page.goBack(); // pulpit (wpis startowy)
  await expect(screen(page, 'launcher')).toBeVisible(); await expect(banner).toBeVisible();
  await expect(banner).toHaveCount(1);
  await banner.click();
  await expect(screen(page, 'thread')).toBeVisible(); await expect(banner).toHaveCount(0);
  await page.goBack(); await expect(screen(page, 'launcher')).toBeVisible(); await expect(banner).toHaveCount(0);
  await expect(page.getByRole('button', { name: COPY.inboxTitle, exact: true })).toBeVisible(); // bez „1 nieprzeczytana”
});

test('komunikat o zgłoszeniu znika po TOAST_MS i nie wraca', async ({ page }) => {
  await installClock(page); await page.goto('senior/?demo=1#/home'); await pauseClock(page); await goto(page, 'thread');
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  const toast = page.getByText(COPY.reportedText);
  await expect(toast).toBeVisible();
  await page.clock.runFor(TOAST_MS - 1); await expect(toast).toBeVisible();
  await page.clock.runFor(1); await expect(toast).toHaveCount(0);
  await goto(page, 'reported'); await expect(toast).toBeVisible(); // skok panelu na krok „zgłoszenie” pokazuje go znowu
  await page.getByRole('button', { name: COPY.navBack }).click(); // następna nawigacja chowa komunikat
  await expect(screen(page, 'home')).toBeVisible();
  await page.goForward(); await expect(screen(page, 'inbox')).toBeVisible();
  await expect(toast).toHaveCount(0);
});

test('polecenia panelu: Dalej, Wstecz, nieznany krok, Od nowa; zdarzenia kroku', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('senior/?demo=1#/helper');
  await send(page, 'cmd.next'); // Pomocnik przed SMS-em nie jest krokiem: kotwica „pulpit”, dalej „SMS przychodzi”
  await expect(page.locator('[data-banner]')).toBeVisible(); await expect(screen(page, 'launcher')).toBeVisible();
  await send(page, 'cmd.prev'); await expect(page.locator('[data-banner]')).toHaveCount(0);
  await expect(screen(page, 'launcher')).toBeVisible();
  await goto(page, 'nieznany'); await goto(page, 'constructor'); await send(page, 'cmd.goto');
  await send(page, 'cmd.next'); await expect(page.locator('[data-banner]')).toBeVisible(); // bus dalej działa
  for (let i = 0; i < 10; i++) await send(page, 'cmd.next');
  await expect(screen(page, 'home')).toContainText(COPY.shieldStopped); // koniec: „Ekran aplikacji”
  await expect(page.locator('[data-banner]')).toHaveCount(0);
  await send(page, 'cmd.next'); await expect(screen(page, 'home')).toBeVisible(); // koniec: bez zmian
  await send(page, 'cmd.reset'); await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  const ev = await page.evaluate(() => window.__events.filter((e) => e.type.startsWith('scenario.')));
  expect(ev.at(-2)).toEqual({ type: 'scenario.reset', payload: {} });
  expect(ev.at(-1)).toEqual({ type: 'scenario.step', payload: { step: 'launcher' } });
  const steps = ev.filter((e) => e.type === 'scenario.step').map((e) => e.payload.step);
  expect(steps.slice(0, 3)).toEqual(['launcher', 'sms', 'launcher']); // start na Pomocniku (kotwica: pulpit), Dalej, Wstecz
  expect(steps).toContain('reported');
  expect(steps).toContain('home');
  expect(errors).toEqual([]);
  // Po resecie stare wpisy historii nie pokazują rozmowy oszustwa ani blokady.
  await screens(page);
  for (let i = 0; i < 3; i++) await page.goBack();
  expect((await screens(page)).filter((s) => s === 'thread:scam' || s === 'blocked' || s === 'call')).toEqual([]);
});
