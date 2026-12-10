import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { COPY } from '../../shared/data.js';
import { CLIPS } from '../../shared/voice-clips.js';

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

// Aplikacja poza trybem demo (telefon z sali) na ekranie głównym, jak po zeskanowaniu QR: ekran startowy, „Uruchom”
// (w Chromium bez iPhone'a w userAgent), ikona na pulpicie. Wejście na pulpit uruchamia licznik SMS-a
// (AUTO_SMS_DELAY_MS).
export async function openStandalone(page) {
  await page.goto('senior/');
  await page.getByRole('button', { name: COPY.btnLaunch }).click();
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
}

// Podmiana głosu przed skryptami strony (każda ramka ma własną). Synteza: getVoices zwraca kopię window.__voices:
// angielski i polski lokalny albo tylko angielski; test może dopisać głos i wysłać voiceschanged. speak dopisuje
// tekst wypowiedzi do window.__spoken, cancel liczy window.__cancels. Utterance też podmieniona: prawdziwa
// SpeechSynthesisUtterance przyjmuje tylko prawdziwe głosy. Nagrania (shared/voice-clips.js): play nic nie gra, tylko
// dopisuje tekst nagrania do window.__spoken (adres do window.__played); clips: false = przeglądarka bez MP3.
const CLIP_TEXTS = Object.fromEntries(Object.entries(CLIPS).map(([text, file]) => [file, text]));
export const stubVoice = (page, { polish = true, clips = true } = {}) => page.addInitScript(([withPolish, texts]) => {
  window.__spoken = [];
  window.__played = [];
  window.__cancels = 0;
  window.__voices = [{ name: 'English', lang: 'en-US', localService: true, default: true, voiceURI: 'en' }];
  if (withPolish) window.__voices.push({ name: 'Polski', lang: 'pl-PL', localService: true, default: false, voiceURI: 'pl' });
  const synth = new EventTarget();
  Object.assign(synth, {
    speaking: false, pending: false, paused: false,
    getVoices: () => [...window.__voices],
    speak: (utterance) => { window.__spoken.push(utterance.text); },
    cancel: () => { window.__cancels += 1; },
    pause() {}, resume() {},
  });
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, get: () => synth });
  window.SpeechSynthesisUtterance = class {
    constructor(text = '') { this.text = text; this.lang = ''; this.voice = null; }
  };
  if (!texts) {
    HTMLMediaElement.prototype.canPlayType = () => '';
    return;
  }
  HTMLMediaElement.prototype.play = function play() {
    window.__played.push(this.src);
    window.__spoken.push(texts[this.src.split('/').pop()] ?? this.src);
    return Promise.resolve();
  };
}, [polish, clips ? CLIP_TEXTS : null]);

// Polecenie panelu wysłane z drugiej instancji kanału (jak widok demo).
export const sendCommand = (page, type, payload = {}) => page.evaluate(([t, p]) =>
  new BroadcastChannel('bezpieczny-senior-2').postMessage({ type: t, payload: p }), [type, payload]);
export const gotoStep = (page, step) => sendCommand(page, 'cmd.goto', { step });

// Krok „SMS przychodzi” (pulpit z banerem), potem ikona aplikacji: ekran główny aplikacji z banerem. Baner leży na
// zrzucie nad ikonami, więc ikonę da się dotknąć w trakcie jego wjazdu.
export async function openAppWithBanner(page) {
  await gotoStep(page, 'sms');
  await expect(page.locator('[data-screen=launcher] [data-badge]')).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible();
  await page.getByRole('button', { name: COPY.appName, exact: true }).click();
  await expect(page.locator('[data-screen=home]')).toBeVisible();
  await expect(page.locator('[data-banner]')).toBeVisible();
}

// Elementy ekranu (domyślnie tekst, ikony, przyciski), które baner choćby częściowo zasłania. Na pulpicie baner leży
// na zrzucie jak powiadomienie w telefonie (może przykryć widżet z zegarem), więc tam sprawdza się tylko przyciski.
export const PULPIT_BUTTONS = '[data-screen=launcher] button';
export const coveredByBanner = (page, selector = '[data-screen] :is(h1, h2, p, li, button, svg, span)') =>
  page.evaluate((sel) => {
    const b = document.querySelector('[data-banner]').getBoundingClientRect();
    return [...document.querySelectorAll(sel)].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right;
    }).map((el) => el.textContent.trim().slice(0, 40) || el.className.baseVal || el.className);
  }, selector);

// Pasek nawigacji Androida (parts/navbar.js) i jego górna krawędź w pikselach strony.
export const navBar = (page) => page.getByRole('navigation', { name: COPY.navLabel });
export const navTop = async (page) => (await navBar(page).boundingBox()).y;

// Pulpit: zrzut ekranu telefonu 1080×2340 w kontenerze [data-pulpit]. imageRect: prostokąt elementu w pikselach zrzutu
// (cx, cy: środek); pulpitAt: punkt zrzutu w pikselach strony.
export const IMAGE = { w: 1080, h: 2340 };

export async function imageRect(page, locator) {
  const box = await page.locator('[data-pulpit]').boundingBox();
  const el = await locator.boundingBox();
  const sx = IMAGE.w / box.width;
  const sy = IMAGE.h / box.height;
  const left = (el.x - box.x) * sx;
  const top = (el.y - box.y) * sy;
  const width = el.width * sx;
  const height = el.height * sy;
  return { left, top, width, height, right: left + width, bottom: top + height, cx: left + width / 2, cy: top + height / 2 };
}

export async function pulpitAt(page, x, y) {
  const box = await page.locator('[data-pulpit]').boundingBox();
  return [box.x + (x * box.width) / IMAGE.w, box.y + (y * box.height) / IMAGE.h];
}

// Ekran aplikacji (może się przewijać): bez przewijania karta Tarczy i „Pomóż mi” są w całości w oknie nad paskiem
// nawigacji (także pod powiadomieniem).
export async function expectHomeTopAboveNav(page, label = '') {
  expect(await page.evaluate(() => window.scrollY), label).toBe(0);
  const top = await navTop(page);
  for (const target of [page.locator('[data-screen=home] .status-ok'), page.getByRole('button', { name: COPY.btnHelp, exact: true })]) {
    await expect(target).toBeInViewport({ ratio: 1 });
    const box = await target.boundingBox();
    expect(box.y + box.height, label).toBeLessThanOrEqual(top);
  }
}

// Ekran aplikacji przewinięty: „Zadzwoń” (przewinięty na środek okna) i ostatni wpis „Ostatnio” (strona przewinięta do
// końca) w całości nad paskiem nawigacji, nic się pod nim nie chowa; potem z powrotem na górę.
export async function expectHomeEndAboveNav(page, label = '') {
  const top = await navTop(page);
  const call = page.getByRole('button', { name: COPY.btnCallShort, exact: true });
  const last = page.locator('[data-screen=home] .home-recent__item').last();
  for (const [target, scroll] of [[call, (el) => el.scrollIntoView({ block: 'center' })],
    [last, () => window.scrollTo(0, document.documentElement.scrollHeight)]]) {
    await target.evaluate(scroll);
    await expect(target).toBeInViewport({ ratio: 1 });
    const box = await target.boundingBox();
    expect(box.y + box.height, label).toBeLessThanOrEqual(top);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}
