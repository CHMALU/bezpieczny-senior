import { test, expect } from '@playwright/test';
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { EV } from '../../shared/bus.js';
import { AUTO_SMS_DELAY_MS, LONG_PRESS_MS } from '../../shared/scenario.js';
import {
  expectNoA11yViolations, guardExternalRequests, gotoStep, installClock, navTop, openStandalone, pauseClock,
} from './helpers.mjs';

// Telefon z sali (QR, bez ?demo): ekran startowy, SMS sam AUTO_SMS_DELAY_MS po wejściu na pulpit (gdziekolwiek senior
// wtedy jest), „Pokaż jeszcze raz” po zakończeniu i ukryty reset (przytrzymanie zegara na pasku stanu).

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
  + 'Version/18.1 Mobile/15E148 Safari/604.1';

const screen = (page, name) => page.locator(`[data-screen=${name}]`);
const banner = (page) => page.locator('[data-banner]');
// Klik w przycisk banera, nie w jego kontener: na początku wjazdu kontener jest jeszcze zwinięty pod paskiem stanu
// i klik w jego środek nie trafiłby w przycisk (Playwright sprawdza trafienie tylko dla wskazanego elementu).
const tapBanner = (page) => page.locator('[data-banner] [data-action=tap-banner]').click();
const tile = (page) => page.locator('[data-action=open-app] .app-icon__tile');
const showAgain = (page) => page.getByRole('button', { name: COPY.showAgain });
const scamItems = (page) => page.locator('[data-thread=scam-inpost]');
const messages = (page) => page.getByRole('button', { name: COPY.inboxTitle });
// Elementy ekranu, które „Pokaż jeszcze raz” zasłania po przewinięciu strony do końca.
const coveredByHint = (page) => page.evaluate(() => {
  window.scrollTo(0, document.documentElement.scrollHeight);
  const hint = document.querySelector('[data-action=show-again]').getBoundingClientRect();
  return [...document.querySelectorAll('[data-screen] :is(h1, h2, p, li, button)')].filter((el) => {
    if (el.closest('.again')) return false;
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > hint.top && r.top < hint.bottom && r.right > hint.left && r.left < hint.right;
  }).map((el) => el.textContent.trim().slice(0, 40));
});
const animationName = (locator) => locator.evaluate((el) => getComputedStyle(el).animationName);

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

// Zdarzenia aplikacji zbiera osobna instancja kanału (jak widok demo).
const collectEvents = (page) => page.addInitScript(() => {
  window.__events = [];
  window.__eventsChannel = new BroadcastChannel('bezpieczny-senior-2');
  window.__eventsChannel.onmessage = ({ data }) => window.__events.push(data.type);
});
const countEvents = (page, type) => page.evaluate((t) => window.__events.filter((e) => e === t).length, type);

// Ekran startowy z zatrzymanym zegarem: od tej chwili czas płynie tylko przez runFor (licznik SMS-a co do milisekundy).
async function openStart(page) {
  await installClock(page);
  await page.goto('senior/');
  await pauseClock(page);
  await expect(screen(page, 'start')).toBeVisible();
}

async function launch(page) {
  await page.getByRole('button', { name: COPY.btnLaunch }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
}

async function enterApp(page) {
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(screen(page, 'home')).toBeVisible();
}

// Przytrzymanie zegara na pasku stanu przez ms (zdarzenia wprost na elemencie, czas z zegara strony).
async function holdClock(page, ms) {
  const clock = page.locator('[data-clock]');
  await clock.dispatchEvent('pointerdown');
  await page.clock.runFor(ms);
  await clock.dispatchEvent('pointerup');
}

test('ekran startowy: zdanie i stopka; odrzucony pełny ekran i tak prowadzi na pulpit (Review Focus 4); ikona nie pulsuje', async ({ page }) => {
  const errors = collectErrors(page);
  const external = guardExternalRequests(page);
  await page.addInitScript(() => {
    window.__fullscreenCalls = 0;
    Element.prototype.requestFullscreen = function () {
      window.__fullscreenCalls += 1;
      return Promise.reject(new Error('nie'));
    };
  });
  await page.goto('senior/');
  const start = screen(page, 'start');
  await expect(start).toContainText(COPY.startLead);
  await expect(start).toContainText(COPY.footer);
  await expect(start.getByRole('heading', { name: COPY.appName })).toBeVisible();
  await expect(start.getByText(COPY.iosHint)).toHaveCount(0);
  await expect(page.locator('[data-statusbar]')).toBeHidden(); // udawany pasek stanu dopiero w „telefonie”
  await expect(page).toHaveURL(/\/senior\/#\/start$/);
  const launchButton = page.getByRole('button', { name: COPY.btnLaunch });
  expect((await launchButton.boundingBox()).height).toBeGreaterThanOrEqual(64);
  await expect(launchButton.locator('svg')).toHaveCount(1);
  await expectNoA11yViolations(page);
  const length = await page.evaluate(() => history.length);

  await launchButton.click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/#\/launcher$/);
  expect(await page.evaluate(() => history.length)).toBe(length); // Wstecz nie wraca na ekran startowy
  expect(await page.evaluate(() => window.__fullscreenCalls)).toBe(1);
  await expect(tile(page)).not.toHaveClass(/pulsing/);
  expect(await animationName(tile(page))).toBe('none');
  await expectNoA11yViolations(page);
  expect(errors).toEqual([]);
  expect(external()).toEqual([]);
});

const FULLSCREEN_STUBS = {
  'brak requestFullscreen': () => { Element.prototype.requestFullscreen = undefined; },
  'requestFullscreen rzuca wyjątek': () => {
    Element.prototype.requestFullscreen = () => { throw new Error('nie'); };
  },
  'pełny ekran działa, blokada obrotu odrzucona': () => {
    Element.prototype.requestFullscreen = function () { window.__fullscreen = this === document.documentElement; return Promise.resolve(); };
    ScreenOrientation.prototype.lock = (o) => { window.__lock = o; return Promise.reject(new Error('nie')); };
  },
  'pełny ekran działa, blokada obrotu rzuca wyjątek': () => {
    Element.prototype.requestFullscreen = function () { window.__fullscreen = this === document.documentElement; return Promise.resolve(); };
    ScreenOrientation.prototype.lock = (o) => { window.__lock = o; throw new Error('nie'); };
  },
};

for (const [name, stub] of Object.entries(FULLSCREEN_STUBS)) {
  test(`„Uruchom”: ${name} → pulpit, bez błędów JS`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(stub);
    await page.goto('senior/');
    await launch(page);
    if (name.startsWith('pełny ekran działa')) {
      expect(await page.evaluate(() => window.__fullscreen)).toBe(true);
      await expect.poll(() => page.evaluate(() => window.__lock)).toBe('portrait'); // pion dopiero na pełnym ekranie
    }
    expect(errors).toEqual([]);
  });
}

test('każde wczytanie na telefonie zaczyna od ekranu startowego, także z adresem ekranu w aplikacji', async ({ page }) => {
  for (const hash of ['#/home', '#/inbox', '#/launcher']) {
    await page.goto('about:blank');
    await page.goto(`senior/${hash}`);
    await expect(screen(page, 'start')).toBeVisible();
    await expect(page).toHaveURL(/\/senior\/#\/start$/);
  }
});

test('po „Uruchom” bez wchodzenia do aplikacji: SMS przychodzi na pulpicie po AUTO_SMS_DELAY_MS, z licznikiem „1”', async ({ page }) => {
  await collectEvents(page);
  await openStart(page);
  await page.clock.runFor(2 * AUTO_SMS_DELAY_MS); // na ekranie startowym licznik nie rusza
  await launch(page);
  await page.clock.runFor(AUTO_SMS_DELAY_MS - 1);
  await expect(banner(page)).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(banner(page)).toBeVisible();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/#\/launcher$/);
  await expect(messages(page).locator('[data-badge]')).toBeVisible();
  await expect(banner(page)).toContainText(SCAM_SMS.from);
  await page.clock.runFor(4 * AUTO_SMS_DELAY_MS);
  await expect(banner(page)).toHaveCount(1);
  await expect.poll(() => countEvents(page, EV.SMS_SUSPICIOUS)).toBe(1);
  await tapBanner(page);
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
});

test('wejście do aplikacji przed czasem: SMS przychodzi na ekranie głównym; licznik liczy od pulpitu, nie przesuwa się', async ({ page }) => {
  await openStart(page);
  await launch(page);
  await page.clock.runFor(2000);
  await enterApp(page);
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: COPY.btnHelp }).click();
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await page.clock.runFor(AUTO_SMS_DELAY_MS - 3000 - 1);
  await expect(banner(page)).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(banner(page)).toBeVisible();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/#\/home$/);
});

test('Wiadomości otwarte przed SMS-em: SMS przychodzi na liście bez banera, potem licznik „1” na pulpicie', async ({ page }) => {
  await collectEvents(page);
  await openStart(page);
  await launch(page);
  await page.clock.runFor(1000);
  await messages(page).click();
  await expect(screen(page, 'inbox')).toBeVisible();
  await expect(scamItems(page)).toHaveCount(0);
  await page.clock.runFor(AUTO_SMS_DELAY_MS - 1000);
  // Lista pokazuje nową podejrzaną wiadomość (etykieta z ⚠), baner nie zasłania listy.
  await expect(scamItems(page)).toHaveCount(1);
  await expect(scamItems(page)).toContainText(COPY.suspiciousLabel);
  await expect(scamItems(page).locator('.icon--warning')).toHaveCount(1);
  await expect(banner(page)).toHaveCount(0);
  await expect.poll(() => countEvents(page, EV.SMS_SUSPICIOUS)).toBe(1);
  // Pulpit: licznik nieprzeczytanej, nadal bez banera; z listy wiadomość otwiera ostrzeżenie.
  await page.getByRole('navigation', { name: COPY.navLabel })
    .getByRole('button', { name: COPY.navHome, exact: true }).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(messages(page).locator('[data-badge]')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await messages(page).click();
  await scamItems(page).click();
  await expect(screen(page, 'thread')).toContainText(COPY.warningTitle);
  await page.goBack();
  await page.goBack();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(messages(page).locator('[data-badge]')).toHaveCount(0);
});

test('„Usuń i zgłoś” → „Pokaż jeszcze raz” → pulpit; drugi raz SMS znów po 5 s, jeden (Review Focus 5)', async ({ page }) => {
  await collectEvents(page);
  await openStart(page);
  await launch(page);
  await enterApp(page);
  await page.clock.runFor(AUTO_SMS_DELAY_MS);
  await tapBanner(page);
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(showAgain(page)).toHaveCount(0); // scenariusz jeszcze trwa
  await page.getByRole('button', { name: COPY.btnDeleteReport }).click();
  const inbox = screen(page, 'inbox');
  await expect(inbox).toContainText(COPY.reportedText);

  // Podpowiedź przypięta do dołu okna, widać ją bez przewijania; przewinięty do końca ekran nie chowa pod nią niczego.
  // Duży przycisk z ikoną i podpisem.
  await expect(showAgain(page)).toBeInViewport({ ratio: 1 });
  expect(await page.locator('.again').evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  expect(await coveredByHint(page)).toEqual([]);
  await expect(showAgain(page)).toBeInViewport({ ratio: 1 });
  expect((await showAgain(page).boundingBox()).height).toBeGreaterThanOrEqual(64);
  await expect(showAgain(page).locator('svg')).toHaveCount(1);
  await expect(showAgain(page)).toHaveText(COPY.showAgain);

  await showAgain(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(showAgain(page)).toHaveCount(0);
  await expect.poll(() => countEvents(page, EV.RESET)).toBe(1);
  // Nowa runda: licznik od wejścia na pulpit, SMS znowu na pulpicie.
  await page.clock.runFor(AUTO_SMS_DELAY_MS - 1);
  await expect(banner(page)).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(banner(page)).toHaveCount(1);
  await page.clock.runFor(2 * AUTO_SMS_DELAY_MS);
  await expect(banner(page)).toHaveCount(1);
  await expect(screen(page, 'launcher')).toBeVisible();
  await messages(page).click();
  await expect(scamItems(page)).toHaveCount(1);
  await expect.poll(() => countEvents(page, EV.SMS_SUSPICIOUS)).toBe(2); // po jednym w każdej rundzie
});

test('reset w trakcie odliczania: przytrzymanie zegara zaczyna licznik od nowa; potem jeden baner i jedna wiadomość (Review Focus 5)', async ({ page }) => {
  await collectEvents(page);
  await openStart(page);
  await launch(page);
  await enterApp(page);
  // Reset 3 s po wejściu na pulpit, przed końcem odliczania: stary licznik przysłałby SMS 2 s później.
  await page.clock.runFor(1000);
  await holdClock(page, LONG_PRESS_MS);
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(page).toHaveURL(/\/senior\/#\/launcher$/);
  await page.clock.runFor(AUTO_SMS_DELAY_MS - 1);
  await expect(banner(page)).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(banner(page)).toHaveCount(1);
  await page.clock.runFor(2 * AUTO_SMS_DELAY_MS);
  await expect(banner(page)).toHaveCount(1);
  await messages(page).click();
  await expect(scamItems(page)).toHaveCount(1);
  await expect.poll(() => countEvents(page, EV.SMS_SUSPICIOUS)).toBe(1);
  expect(await countEvents(page, EV.RESET)).toBe(1);
});

// Rozmowa oszustwa z wiadomością nie dostaje podpowiedzi: po „Rozłącz” następnym krokiem jest „Usuń i zgłoś”, a pasek
// przypięty nad paskiem nawigacji stałby dokładnie na nim. Na innych ekranach podpowiedź jest od zakończenia rundy.
test('Wstecz z połączenia po ostrzeżeniu też kończy scenariusz; podpowiedzi nie ma na połączeniu ani w rozmowie z wiadomością', async ({ page }) => {
  await openStart(page);
  await launch(page);
  await enterApp(page);
  await page.clock.runFor(AUTO_SMS_DELAY_MS);
  await tapBanner(page);
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await expect(screen(page, 'call')).toBeVisible();
  await page.goBack(); // Wstecz telefonu zamiast „Rozłącz”
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(showAgain(page)).toHaveCount(0);
  // Ponowne połączenie: bez podpowiedzi na ekranie połączenia i po „Rozłącz” w rozmowie.
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await expect(screen(page, 'call')).toBeVisible();
  await expect(showAgain(page)).toHaveCount(0);
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(showAgain(page)).toHaveCount(0);
  // Runda i tak zakończona: ekran aplikacji ma podpowiedź.
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(showAgain(page)).toBeVisible();
  await page.clock.resume(); // axe potrzebuje płynącego czasu
  await expectNoA11yViolations(page);
});

test('„Rozłącz” po ostrzeżeniu: „Pokaż jeszcze raz” na ekranie aplikacji i na pulpicie, nad paskiem nawigacji', async ({ page }) => {
  await openStart(page);
  await launch(page);
  await enterApp(page);
  await page.clock.runFor(AUTO_SMS_DELAY_MS);
  await tapBanner(page);
  await page.getByRole('button', { name: COPY.btnCallAnna }).click();
  await page.getByRole('button', { name: COPY.btnHangUp }).click();
  await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
  await expect(showAgain(page)).toHaveCount(0);
  const hintBottom = async () => { const box = await showAgain(page).boundingBox(); return box.y + box.height; };
  await page.getByRole('button', { name: COPY.btnBack }).click();
  await expect(screen(page, 'home')).toBeVisible();
  await expect(showAgain(page)).toBeInViewport({ ratio: 1 }); // bez przewijania
  expect(await coveredByHint(page)).toEqual([]);
  expect(await hintBottom()).toBeLessThanOrEqual(await navTop(page)); // nad paskiem nawigacji
  await page.evaluate(() => { location.hash = '#/launcher'; });
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(showAgain(page)).toBeInViewport({ ratio: 1 });
  await expect(showAgain(page)).toHaveCount(1);
  // Na pulpicie nad dokiem: ikona „Wiadomości” zostaje odsłonięta.
  const dock = await messages(page).locator('.app-icon__tile').boundingBox();
  const hint = await showAgain(page).boundingBox();
  expect(hint.y + hint.height).toBeLessThanOrEqual(dock.y + 2);
  expect(await hintBottom()).toBeLessThanOrEqual(await navTop(page));
  await showAgain(page).click();
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(showAgain(page)).toHaveCount(0);
});

// Element, który przeglądarka widzi w punktach przycisku: środek, górna i dolna krawędź (4 px do środka) i boki na
// wysokości środka (zaokrąglone narożniki nie przyjmują dotknięcia, więc bez nich). Wszystkie mają trafiać w przycisk.
const hitsOwnButton = (locator) => locator.evaluate((button) => {
  const r = button.getBoundingClientRect();
  const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
  const points = [[cx, cy], [cx, r.top + 4], [cx, r.bottom - 4], [r.left + r.height / 2, cy], [r.right - r.height / 2, cy]];
  return points.filter(([x, y]) => !button.contains(document.elementFromPoint(x, y)))
    .map(([x, y]) => `${Math.round(x)},${Math.round(y)}: ${document.elementFromPoint(x, y)?.className}`);
});

// Główna droga na sali: ostrzeżenie → „Zadzwoń do Anny” → „Rozłącz” → „Usuń i zgłoś”. Na pokojowych telefonach
// przycisk ma być cały w oknie i niczym niezasłonięty; „Pokaż jeszcze raz” pojawia się dopiero na liście.
for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test('po „Rozłącz” „Usuń i zgłoś” widać całe, nad paskiem nawigacji; po usunięciu na liście „Pokaż jeszcze raz”', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // pomiary bez przesunięcia z wejścia ekranu
      await openStart(page);
      await launch(page);
      await page.clock.runFor(AUTO_SMS_DELAY_MS);
      await tapBanner(page);
      await page.getByRole('button', { name: COPY.btnCallAnna }).click();
      await page.getByRole('button', { name: COPY.btnHangUp }).click();
      await expect(screen(page, 'thread')).toContainText(SCAM_SMS.text);
      await expect(showAgain(page)).toHaveCount(0);
      const deleteReport = page.getByRole('button', { name: COPY.btnDeleteReport });
      await expect(deleteReport).toBeInViewport({ ratio: 1 });
      const box = await deleteReport.boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(await navTop(page));
      expect(await hitsOwnButton(deleteReport)).toEqual([]);
      await deleteReport.click();
      await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
      await expect(showAgain(page)).toBeInViewport({ ratio: 1 });
      expect(await coveredByHint(page)).toEqual([]);
    });
  });
}

test.describe('iPhone (Safari)', () => {
  test.use({ userAgent: IPHONE_UA });

  test('instrukcja „Do ekranu początkowego”, „Pomiń” prowadzi na pulpit bez pełnego ekranu', async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      window.__fullscreenCalls = 0;
      Element.prototype.requestFullscreen = function () { window.__fullscreenCalls += 1; return Promise.resolve(); };
    });
    await page.goto('senior/');
    const start = screen(page, 'start');
    await expect(start).toContainText(COPY.iosHint);
    await expect(start).toContainText(COPY.startLead);
    await expect(start).toContainText(COPY.footer);
    await expect(page.getByRole('button', { name: COPY.btnLaunch })).toHaveCount(0);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: COPY.btnSkip }).click();
    await expect(screen(page, 'launcher')).toBeVisible();
    await expect(tile(page)).not.toHaveClass(/pulsing/);
    expect(await page.evaluate(() => window.__fullscreenCalls)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test('tryb demo: bez ekranu startowego, SMS-a samego i „Pokaż jeszcze raz”', async ({ page }) => {
  await installClock(page);
  await page.goto('senior/?demo=1');
  await pauseClock(page);
  await expect(screen(page, 'launcher')).toBeVisible();
  await page.clock.runFor(2 * AUTO_SMS_DELAY_MS);
  await expect(banner(page)).toHaveCount(0);
  await enterApp(page);
  await page.clock.runFor(2 * AUTO_SMS_DELAY_MS);
  await expect(banner(page)).toHaveCount(0);
  await gotoStep(page, 'reported');
  await expect(screen(page, 'inbox')).toContainText(COPY.reportedText);
  await expect(showAgain(page)).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/start'; }); // ekranu startowego w demo nie ma
  await expect(screen(page, 'launcher')).toBeVisible();
});

test('tryb demo też ma ukryty reset: krótkie dotknięcie zegara nic nie robi, przytrzymanie wraca na pulpit', async ({ page }) => {
  await collectEvents(page);
  await installClock(page);
  await page.goto('senior/?demo=1#/home');
  await pauseClock(page);
  await gotoStep(page, 'sms');
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(banner(page)).toBeVisible();
  await holdClock(page, LONG_PRESS_MS - 1);
  await page.clock.runFor(2 * LONG_PRESS_MS);
  await expect(banner(page)).toBeVisible();
  await holdClock(page, LONG_PRESS_MS);
  await expect(screen(page, 'launcher')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\?demo=1#\/launcher$/);
  await expect.poll(() => countEvents(page, EV.RESET)).toBe(1);
});

test('openStandalone: przez ekran startowy na ekran główny', async ({ page }) => {
  await openStandalone(page);
  await expect(page).toHaveURL(/\/senior\/#\/home$/);
});
