// Zrzuty ekranu każdego kroku scenariusza (STEPS): telefon seniora (senior/?demo=1, 390×844, DPR 2) jako
// telefon-<NN>-<krok>.png i widok demo na projektor (1920×1080) jako demo-<NN>-<krok>.png, NN od 01.
// Uruchomienie: systemd-run --user --scope --slice=ciezkie.slice node scripts/screenshots.mjs [adres] [katalog]
// (domyślnie wersja na żywo i katalog zrzuty/).
// Kroki przez polecenie cmd.goto (telefon: kanał jak w testach, demo: przyciski listy kroków w panelu). Ograniczony ruch
// pokazuje od razu stany końcowe (bez wejścia ekranu, pokazu sprawdzania na banerze i w karcie ostrzeżenia).
// Polski głos podstawiony (jak na telefonie z Androidem): widać 🔊 i aktywny przełącznik „Głos”. Zegar stały
// (9 grudnia, 10:25), żeby oba komplety zgadzały się ze sobą. Service worker zablokowany: zawsze świeże pliki.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { STEPS, stateForStep } from '../shared/scenario.js';
import { COPY } from '../shared/data.js';
import { gotoStep, stubVoice } from '../tests/e2e/helpers.mjs';

const [rawBase = 'https://chmalu.github.io/bezpieczny-senior/', dir = 'zrzuty'] = process.argv.slice(2);
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const TIME = new Date(2026, 11, 9, 10, 25);
const nn = (i) => String(i + 1).padStart(2, '0');

// Dokument (strona albo ramka) pokazuje krok: trasa w adresie, czcionki wczytane, skończone animacje zakończone.
async function settled(frame, step) {
  const route = stateForStep(step).route;
  await frame.waitForFunction((r) => location.hash === r, route);
  await frame.evaluate(() => document.fonts.ready);
  await frame.waitForFunction(() => document.getAnimations()
    .every((a) => a.playState === 'finished' || a.effect.getComputedTiming().iterations === Infinity));
}

async function newPage(browser, options) {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'pl-PL' });
  const page = await context.newPage();
  await stubVoice(page);
  await page.clock.setFixedTime(TIME);
  return page;
}

async function phoneShots(browser) {
  const page = await newPage(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
    hasTouch: true });
  await page.goto(`${base}senior/?demo=1`);
  for (const [i, step] of STEPS.entries()) {
    await gotoStep(page, step);
    await settled(page.mainFrame(), step);
    const file = join(dir, `telefon-${nn(i)}-${step}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  await page.context().close();
}

async function demoShots(browser) {
  const page = await newPage(browser, { viewport: { width: 1920, height: 1080 } });
  await page.goto(base);
  await page.frameLocator(`iframe[title="${COPY.demoPhoneSenior}"]`).locator('[data-screen]').waitFor();
  const app = page.frames().find((frame) => frame !== page.mainFrame());
  await page.evaluate(() => document.fonts.ready);
  for (const [i, step] of STEPS.entries()) {
    await page.locator(`.step[data-step=${step}]`).click(); // lista kroków (start też ma data-step)
    await page.mouse.move(0, 0); // bez podświetlenia przycisku pod kursorem
    await settled(app, step);
    await page.locator(`.step[data-step=${step}][aria-current=step]`).waitFor();
    const file = join(dir, `demo-${nn(i)}-${step}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
  await page.context().close();
}

await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
try {
  await phoneShots(browser);
  await demoShots(browser);
} finally {
  await browser.close();
}
