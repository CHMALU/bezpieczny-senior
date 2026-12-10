import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, PHONE, PANEL_W, MARGIN, PHONES } from '../../demo/layout.js';

test('stałe układu: ramka 390×844 + 2·16 px, panel 340 px, margines 32 px, dwa telefony (seniorka i Anna)', () => {
  assert.deepEqual(PHONE, { w: 390 + 2 * 16, h: 844 + 2 * 16 });
  assert.equal(PANEL_W, 340);
  assert.equal(MARGIN, 32);
  assert.equal(PHONES, 2);
});

test('fitScale(1280, 720): panel i dwa telefony mieszczą się w szerokości okna', () => {
  const scale = fitScale(1280, 720);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale <= 1280, `szerokość przy skali ${scale}`);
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

test('fitScale: wąskie okno ogranicza szerokość (panel + dwie ramki + 4 marginesy)', () => {
  const scale = fitScale(1200, 1080);
  assert.ok(scale < 1, `skala ${scale}`);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale <= 1200 + 1e-9);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale > 1200 - 0.5);
});

test('fitScale: własny panel, telefon, margines i liczba telefonów', () => {
  assert.equal(fitScale(1000, 600, 200, { w: 100, h: 200 }, 50), 1);
  assert.equal(fitScale(1000, 300, 200, { w: 100, h: 400 }, 50), 0.5);
  // Jeden telefon: panel + ramka + 3 marginesy.
  assert.equal(fitScale(550, 1080, 200, { w: 200, h: 100 }, 50, 1), 1);
  assert.equal(fitScale(450, 1080, 200, { w: 200, h: 100 }, 50, 1), 0.5);
});

test('fitScale: za małe okno → mała dodatnia skala, nie zero ani ujemna', () => {
  const scale = fitScale(300, 200);
  assert.ok(scale > 0 && scale < 0.5, `skala ${scale}`);
});
