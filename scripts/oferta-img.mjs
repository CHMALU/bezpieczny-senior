// Zrzuty telefonów na stronę sprzedażową: oferta/img/<nazwa>.webp (600 px szerokości, WebP jakość 80).
// Uruchomienie (lokalny serwer albo wersja na żywo):
//   systemd-run --user --scope --slice=ciezkie.slice node scripts/oferta-img.mjs [adres] [katalog]
// Telefon seniora (senior/?demo=1) i telefon Anny (rodzina/?demo=1) w jednym kontekście przeglądarki, więc łączy je
// magistrala (BroadcastChannel) jak w widoku demo. Oba 390×844 (DPR 2), ograniczony ruch (od razu stany końcowe), głos
// podstawiony, zegar stały 10:25. Kroki przez polecenie cmd.goto (jak panel), zdalna pomoc przez przyciski telefonów.
// Konwersja PNG → WebP: Python z Pillow (python3 -I -c).
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { FAMILY_COPY } from '../shared/data-rodzina.js';
import { REMOTE_COPY as R } from '../shared/data-zdalna.js';
import { gotoStep, stubVoice } from '../tests/e2e/helpers.mjs';

const [rawBase = 'http://localhost:4173/bezpieczny-senior/', outDir] = process.argv.slice(2);
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const OUT = outDir ? resolve(outDir) : new URL('../oferta/img/', import.meta.url).pathname;

const CONVERT = `
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert("RGB")
img = img.resize((600, round(600 * img.height / img.width)), Image.LANCZOS)
img.save(dst, "WEBP", quality=80, method=6)
`;

const tmp = await mkdtemp(join(tmpdir(), 'oferta-img-'));
await mkdir(OUT, { recursive: true });

// Skończone animacje zakończone, czcionki wczytane, chwila na przewinięcie tablicy i przerysowanie.
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.getAnimations()
    .every((a) => a.playState === 'finished' || a.effect.getComputedTiming().iterations === Infinity));
  await page.waitForTimeout(400);
}

async function shot(page, name) {
  await settle(page);
  const png = join(tmp, `${name}.png`);
  await page.screenshot({ path: png });
  execFileSync('python3', ['-I', '-c', CONVERT, png, join(OUT, `${name}.webp`)]);
  console.log(join(OUT, `${name}.webp`));
}

// Krok scenariusza na telefonie seniora; wait: element, który musi być widoczny.
async function step(senior, name, wait) {
  await gotoStep(senior, name);
  await senior.locator(wait).first().waitFor();
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'pl-PL' });
  await context.clock.setFixedTime(new Date(2026, 11, 9, 10, 25));
  const senior = await context.newPage();
  const anna = await context.newPage();
  await stubVoice(senior);
  await stubVoice(anna);
  await anna.goto(`${base}rodzina/?demo=1`);
  await senior.goto(`${base}senior/?demo=1`);
  await anna.locator('[data-screen=family-home]').waitFor();
  await senior.locator('[data-screen=launcher]').waitFor();

  // Pomocnik: krok 3 („Dodaj zdjęcie” podświetlone), potem wysłane zdjęcie (powiadomienie u Anny).
  await step(senior, 'help-add', '[data-screen=thread]');
  await shot(senior, 'guide');
  await step(senior, 'help-sent', '[data-screen=thread]');
  await anna.locator('[data-notice=photo]').waitFor();

  // Tryb Anty-AI: nakładka na filmie-reklamie, potem „Zapytaj rodzinę” (powiadomienie u Anny).
  await step(senior, 'ai-video', '[data-screen=feed]');
  await shot(senior, 'ai-video');
  await step(senior, 'ai-asked', '[data-screen=feed]');
  await anna.locator('[data-notice=antyai]').waitFor();

  // Scenariusz SMS: powiadomienie na pulpicie, rozmowa z kartą Tarczy, blokada linku, połączenie od mamy u Anny.
  await step(senior, 'sms', '[data-banner]');
  await shot(senior, 'sms');
  await step(senior, 'thread', '[data-screen=thread]');
  await shot(senior, 'thread');
  await step(senior, 'blocked', '[data-screen=blocked]');
  await shot(senior, 'blocked');
  await step(senior, 'call', '[data-screen=call]');
  await anna.locator('[data-screen=family-call]').waitFor();
  await shot(anna, 'anna-call');
  await step(senior, 'reported', '[data-screen=inbox]');
  await anna.locator('[data-screen=family-home]').waitFor();

  // Ekran aplikacji po zatrzymanym oszustwie; u Anny lista powiadomień, najnowsze o SMS-ie (bez powiadomienia u góry).
  await step(senior, 'home', '[data-screen=home]');
  await shot(senior, 'home');
  await anna.evaluate(() => document.querySelector('[data-heads]').replaceChildren());
  await shot(anna, 'anna-notices');

  // Zdalna pomoc: prośba u Anny → zgoda u seniorki → pasek u seniorki i podgląd ekranu u Anny.
  await anna.getByRole('button', { name: FAMILY_COPY.btnRemote }).click();
  const consent = senior.getByRole('alertdialog', { name: R.consentTitle });
  await consent.waitFor();
  await shot(senior, 'consent');
  await consent.getByRole('button', { name: R.btnAgree }).click();
  await senior.locator('[data-remote-strip]').waitFor();
  await anna.locator('[data-mirror-screen][data-ready=true]').waitFor();
  await anna.frameLocator('iframe[data-mirror]').locator('[data-screen=home]').waitFor();
  await shot(senior, 'strip');
  await shot(anna, 'mirror');
} finally {
  await browser.close();
}
