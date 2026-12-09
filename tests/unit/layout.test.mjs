import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, PHONE, PANEL_W, MARGIN } from '../../demo/layout.js';

test('stałe układu: ramka 390×844 + 2·16 px, panel 340 px, margines 32 px', () => {
  assert.deepEqual(PHONE, { w: 390 + 2 * 16, h: 844 + 2 * 16 });
  assert.equal(PANEL_W, 340);
  assert.equal(MARGIN, 32);
});

test('fitScale(1280, 720): mniej niż 1, ramka po skali mieści się w wysokości okna z marginesami', () => {
  const scale = fitScale(1280, 720);
  assert.ok(scale < 1, `skala ${scale}`);
  assert.ok(PHONE.h * scale <= 720 - 2 * 32 + 1e-9, `wysokość ${PHONE.h * scale}`);
  // Największa taka skala: wysokość dochodzi do granicy.
  assert.ok(PHONE.h * scale > 720 - 2 * 32 - 0.5, `wysokość ${PHONE.h * scale}`);
});

test('fitScale(1920, 1080) = 1 (nie powiększa ponad naturalny rozmiar)', () => {
  assert.equal(fitScale(1920, 1080), 1);
  assert.equal(fitScale(3840, 2160), 1);
});

test('fitScale: wąskie okno ogranicza szerokość (panel + ramka + 3 marginesy)', () => {
  const scale = fitScale(800, 1080);
  assert.ok(scale < 1, `skala ${scale}`);
  assert.ok(PANEL_W + 3 * MARGIN + PHONE.w * scale <= 800 + 1e-9);
  assert.ok(PANEL_W + 3 * MARGIN + PHONE.w * scale > 800 - 0.5);
});

test('fitScale: własny panel, telefon i margines', () => {
  assert.equal(fitScale(1000, 600, 200, { w: 100, h: 200 }, 50), 1);
  assert.equal(fitScale(1000, 300, 200, { w: 100, h: 400 }, 50), 0.5);
});

test('fitScale: za małe okno → mała dodatnia skala, nie zero ani ujemna', () => {
  const scale = fitScale(300, 200);
  assert.ok(scale > 0 && scale < 0.5, `skala ${scale}`);
});
