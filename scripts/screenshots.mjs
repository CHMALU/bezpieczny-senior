// Zrzuty ekranu do slajdów i opisu prototypu, każdy krok trzech scenariuszy panelu (SMS, Pomocnik, Anty-AI):
// - telefon seniora (senior/?demo=1, 390×844, DPR 2): telefon-<scenariusz>-<NN>-<krok>.png;
// - widok demo na projektor (1920×1080, oba telefony): demo-<scenariusz>-<NN>-<krok>.png;
// - zdalna pomoc w widoku demo: demo-zdalna-01-zgoda.png, demo-zdalna-02-podglad.png, demo-zdalna-03-anna-dotyka.png;
// - strona sprzedażowa i panel firmy w całości (1280×800, fullPage): oferta.png, firma.png.
// Scenariusz: sms, pomocnik, antyai; NN od 01 w każdym scenariuszu; krok bez przedrostka „help-” i „ai-”.
// Uruchomienie: systemd-run --user --scope --slice=ciezkie.slice node scripts/screenshots.mjs [adres] [katalog]
// (domyślnie wersja na żywo i katalog zrzuty/). Stare pliki w katalogu zostają: usunąć ręcznie.
// Kroki przez polecenie cmd.goto (telefon: kanał jak w testach, demo: przycisk startu scenariusza i lista kroków
// w panelu, przed każdym scenariuszem „Od nowa”). Ograniczony ruch pokazuje od razu stany końcowe. Powiadomienie
// u góry telefonu Anny chowane przed każdym krokiem, więc widać je tylko w kroku, który je wywołał.
// Polski głos podstawiony (jak na telefonie z Androidem): widać 🔊 i aktywny przełącznik „Głos”. Zegar stały
// (9 grudnia, 10:25), żeby komplety zgadzały się ze sobą; przy zdalnej pomocy zegar zatrzymany na czas zrzutu
// „Anna dotyka” (znacznik znika po TAP_MARK_MS). Service worker zablokowany: zawsze świeże pliki.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { STEPS as SMS_STEPS, HELPER_STEPS } from '../shared/scenario.js';
import { AI_STEPS, stateForAnyStep } from '../shared/scenario-antyai.js';
import { START_STEP, HELPER_START_STEP, AI_START_STEP } from '../shared/keys.js';
import { COPY } from '../shared/data.js';
import { FAMILY_COPY } from '../shared/data-rodzina.js';
import { REMOTE_COPY as R } from '../shared/data-zdalna.js';
import { gotoStep, stubVoice } from '../tests/e2e/helpers.mjs';

const [rawBase = 'https://chmalu.github.io/bezpieczny-senior/', dir = 'zrzuty'] = process.argv.slice(2);
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const TIME = new Date(2026, 11, 9, 10, 25);
const nn = (i) => String(i + 1).padStart(2, '0');
const SENIOR = `iframe[title="${COPY.demoPhoneSenior}"]`;
const ANNA = `iframe[title="${FAMILY_COPY.title}"]`;
// Czas na dojście zdarzenia kroku do telefonu Anny (magistrala między ramkami) i jego powiadomienie.
const ANNA_SETTLE_MS = 300;

// Scenariusze panelu: nazwa w plikach, kroki, krok startu (przycisk panelu, przełącza listę kroków).
const SCENARIOS = [
  { name: 'sms', steps: SMS_STEPS, start: START_STEP },
  { name: 'pomocnik', steps: HELPER_STEPS, start: HELPER_START_STEP },
  { name: 'antyai', steps: AI_STEPS, start: AI_START_STEP },
];
const fileName = (kind, scenario, i, step) => `${kind}-${scenario}-${nn(i)}-${step.replace(/^(help|ai)-/, '')}.png`;

async function shoot(target, file, options = {}) {
  const path = join(dir, file);
  await target.screenshot({ path, ...options });
  console.log(path);
}

// Skończone animacje dokumentu (strona albo ramka) zakończone, czcionki wczytane.
async function calm(frame) {
  await frame.evaluate(() => document.fonts.ready);
  await frame.waitForFunction(() => document.getAnimations()
    .every((a) => a.playState === 'finished' || a.effect.getComputedTiming().iterations === Infinity));
}

// Dokument pokazuje krok: trasa w adresie i spokój jak wyżej.
async function settled(frame, step) {
  await frame.waitForFunction((r) => location.hash === r, stateForAnyStep(step).route);
  await calm(frame);
}

// fixedClock: zegar stały (timery płyną); inaczej zegar Playwrighta od TIME, który da się zatrzymać (pauseAt).
async function newPage(browser, options, { fixedClock = true } = {}) {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'pl-PL' });
  const page = await context.newPage();
  await stubVoice(page);
  if (fixedClock) await page.clock.setFixedTime(TIME);
  else await page.clock.install({ time: TIME });
  return page;
}

async function phoneShots(browser) {
  const page = await newPage(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
    hasTouch: true });
  await page.goto(`${base}senior/?demo=1`);
  await page.locator('[data-screen=launcher]').waitFor({ state: 'attached' });
  for (const { name, steps } of SCENARIOS) {
    for (const [i, step] of steps.entries()) {
      await gotoStep(page, step);
      await settled(page.mainFrame(), step);
      await shoot(page, fileName('telefon', name, i, step));
    }
  }
  await page.context().close();
}

// Widok demo z oboma telefonami, gdy obie ramki pokazują swój pierwszy ekran. senior, anna: lokatory ramek;
// seniorFrame, annaFrame: te same ramki jako Frame (evaluate, waitForFunction).
async function openDemo(browser, clockOptions) {
  const page = await newPage(browser, { viewport: { width: 1920, height: 1080 } }, clockOptions);
  await page.goto(base);
  const senior = page.frameLocator(SENIOR);
  const anna = page.frameLocator(ANNA);
  await senior.locator('[data-screen=launcher]').waitFor();
  await anna.locator('[data-screen=family-home]').waitFor();
  const seniorFrame = await (await page.locator(SENIOR).elementHandle()).contentFrame();
  const annaFrame = await (await page.locator(ANNA).elementHandle()).contentFrame();
  await calm(page.mainFrame());
  return { page, senior, anna, seniorFrame, annaFrame };
}

async function demoShots(browser) {
  const { page, seniorFrame, annaFrame } = await openDemo(browser);
  const panel = page.locator('[data-panel]');
  for (const { name, steps, start } of SCENARIOS) {
    await panel.locator('[data-command=reset]').click();
    await seniorFrame.waitForFunction(() => location.hash === '#/launcher');
    await panel.locator(`.btn[data-step=${start}]`).click(); // start scenariusza przełącza listę kroków
    for (const [i, step] of steps.entries()) {
      await annaFrame.evaluate(() => document.querySelector('[data-action=dismiss-heads]')?.click());
      await panel.locator(`.step[data-step=${step}]`).click();
      await page.mouse.move(0, 0); // bez podświetlenia przycisku pod kursorem
      await settled(seniorFrame, step);
      await panel.locator(`.step[data-step=${step}][aria-current=step]`).waitFor();
      await page.waitForTimeout(ANNA_SETTLE_MS);
      await calm(annaFrame);
      await shoot(page, fileName('demo', name, i, step));
    }
  }
  await page.context().close();
}

// Zdalna pomoc: Anna prosi (zgoda u seniorki), seniorka się zgadza (podgląd u Anny), Anna dotyka ikony aplikacji na
// podglądzie (znacznik „Anna dotyka” u seniorki; zegar zatrzymany, żeby znacznik nie zniknął przed zrzutem).
async function remoteShots(browser) {
  const { page, senior, anna, seniorFrame, annaFrame } = await openDemo(browser, { fixedClock: false });
  await anna.getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  const consent = senior.getByRole('alertdialog', { name: R.consentTitle });
  await consent.waitFor();
  await page.mouse.move(0, 0);
  await calm(seniorFrame);
  await calm(annaFrame);
  await shoot(page, 'demo-zdalna-01-zgoda.png');

  await consent.getByRole('button', { name: R.btnAgree }).click();
  await senior.locator('[data-remote-strip]').waitFor();
  await anna.locator('[data-mirror-screen][data-ready=true]').waitFor();
  await anna.frameLocator('iframe[data-mirror]').locator('[data-screen=launcher]').waitFor();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(ANNA_SETTLE_MS);
  await calm(seniorFrame);
  await calm(annaFrame);
  await shoot(page, 'demo-zdalna-02-podglad.png');

  // Punkt środka ikony aplikacji u seniorki przeliczony na podgląd u Anny (jak w tests/e2e/demo-zdalna.spec.mjs).
  const point = await senior.getByRole('button', { name: COPY.appName, exact: true }).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: innerWidth };
  });
  const box = await anna.locator('[data-mirror-touch]').boundingBox();
  const f = box.width / point.width;
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000));
  await page.mouse.click(box.x + point.x * f, box.y + point.y * f);
  await senior.getByText(R.marker).waitFor();
  await page.mouse.move(0, 0);
  await shoot(page, 'demo-zdalna-03-anna-dotyka.png');
  await page.clock.resume();
  await senior.locator('[data-screen=home]').waitFor();
  await page.context().close();
}

// Strona w całości (fullPage) w oknie 1280×800, po wczytaniu czcionek i obrazków.
async function pageShot(browser, path, file) {
  const page = await newPage(browser, { viewport: { width: 1280, height: 800 } });
  await page.goto(`${base}${path}`);
  // Zrzuty na stronie oferty wczytują się leniwie (loading=lazy): przed zrzutem całej strony wszystkie od razu.
  await page.evaluate(() => Promise.all([...document.images].map((img) => {
    img.loading = 'eager';
    return img.decode().catch(() => {});
  })));
  await calm(page.mainFrame());
  await shoot(page, file, { fullPage: true });
  await page.context().close();
}

await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
try {
  await phoneShots(browser);
  await demoShots(browser);
  await remoteShots(browser);
  await pageShot(browser, 'oferta/', 'oferta.png');
  await pageShot(browser, 'firma/', 'firma.png');
} finally {
  await browser.close();
}
