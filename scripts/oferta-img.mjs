// Zrzuty telefonu seniora na stronę sprzedażową: oferta/img/<krok>.webp (600×1298, WebP jakość 82).
// Uruchomienie (lokalny serwer albo wersja na żywo):
//   systemd-run --user --scope --slice=ciezkie.slice node scripts/oferta-img.mjs [adres]
// Kroki jak w scripts/screenshots.mjs: senior/?demo=1 przy 390×844 (DPR 2), ograniczony ruch (od razu stany końcowe),
// zegar stały 10:25, polecenie cmd.goto przez kanał. Konwersja PNG → WebP: Python z Pillow (python3 -c).
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stateForStep } from '../shared/scenario.js';
import { gotoStep, stubVoice } from '../tests/e2e/helpers.mjs';

const [rawBase = 'http://localhost:4173/bezpieczny-senior/'] = process.argv.slice(2);
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const STEPS = ['sms', 'thread', 'blocked', 'home'];
const OUT = new URL('../oferta/img/', import.meta.url).pathname;

const CONVERT = `
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert("RGB")
img = img.resize((600, round(600 * img.height / img.width)), Image.LANCZOS)
img.save(dst, "WEBP", quality=82, method=6)
`;

const tmp = await mkdtemp(join(tmpdir(), 'oferta-img-'));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'pl-PL' });
  const page = await context.newPage();
  await stubVoice(page);
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 25));
  await page.goto(`${base}senior/?demo=1`);
  await page.evaluate(() => document.fonts.ready);
  for (const step of STEPS) {
    await gotoStep(page, step);
    await page.waitForFunction((r) => location.hash === r, stateForStep(step).route);
    await page.waitForFunction(() => document.getAnimations()
      .every((a) => a.playState === 'finished' || a.effect.getComputedTiming().iterations === Infinity));
    const png = join(tmp, `${step}.png`);
    await page.screenshot({ path: png });
    execFileSync('python3', ['-I', '-c', CONVERT, png, join(OUT, `${step}.webp`)]);
    console.log(join(OUT, `${step}.webp`));
  }
} finally {
  await browser.close();
}
