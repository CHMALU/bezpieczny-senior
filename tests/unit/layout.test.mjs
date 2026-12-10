import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitScale, PHONE, LABEL_H, PANEL_W, MARGIN, PHONES } from '../../demo/layout.js';

// Wysokość telefonu z podpisem nad nim przy skali 1.
const SLOT_H = PHONE.h + LABEL_H;

test('stałe układu: ramka 390×844 + 2·16 px, podpis 56 px, panel 340 px, margines 32 px, dwa telefony', () => {
  assert.deepEqual(PHONE, { w: 390 + 2 * 16, h: 844 + 2 * 16 });
  assert.equal(LABEL_H, 56);
  assert.equal(PANEL_W, 340);
  assert.equal(MARGIN, 32);
  assert.equal(PHONES, 2);
});

test('fitScale(1280, 720): panel i dwa telefony mieszczą się w szerokości okna', () => {
  const scale = fitScale(1280, 720);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale <= 1280, `szerokość przy skali ${scale}`);
});

test('fitScale(1280, 720): mniej niż 1, telefon z podpisem mieści się w wysokości okna z marginesami', () => {
  const scale = fitScale(1280, 720);
  assert.ok(scale < 1, `skala ${scale}`);
  assert.ok(SLOT_H * scale <= 720 - 2 * 32 + 1e-9, `wysokość ${SLOT_H * scale}`);
  // Największa taka skala: wysokość dochodzi do granicy.
  assert.ok(SLOT_H * scale > 720 - 2 * 32 - 0.5, `wysokość ${SLOT_H * scale}`);
});

test('fitScale(1920, 1080) > 1: bez górnej granicy telefony wypełniają wysokość okna (sala widzi większy tekst)', () => {
  const scale = fitScale(1920, 1080);
  assert.ok(scale > 1.05, `skala ${scale}`);
  assert.ok(Math.abs(SLOT_H * scale - (1080 - 2 * 32)) < 1e-9, `wysokość ${SLOT_H * scale}`);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale <= 1920);
  assert.ok(fitScale(3840, 2160) > 2);
});

test('fitScale: wąskie okno ogranicza szerokość (panel + dwie ramki + 4 marginesy)', () => {
  const scale = fitScale(1200, 1080);
  assert.ok(scale < 1, `skala ${scale}`);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale <= 1200 + 1e-9);
  assert.ok(PANEL_W + 4 * MARGIN + 2 * PHONE.w * scale > 1200 - 0.5);
});

test('fitScale: własny panel, telefon, margines, liczba telefonów i podpis', () => {
  assert.equal(fitScale(1000, 600, 200, { w: 100, h: 200 }, 50, 2, 0), 2.5);
  assert.equal(fitScale(1000, 300, 200, { w: 100, h: 400 }, 50, 2, 0), 0.5);
  // Podpis 100 px nad telefonem 200 px: wysokość 300 px na 300 px okna bez marginesów.
  assert.equal(fitScale(1000, 400, 200, { w: 100, h: 200 }, 50, 2, 100), 1);
  // Jeden telefon: panel + ramka + 3 marginesy.
  assert.equal(fitScale(550, 1080, 200, { w: 200, h: 100 }, 50, 1, 0), 1);
  assert.equal(fitScale(450, 1080, 200, { w: 200, h: 100 }, 50, 1, 0), 0.5);
});

test('fitScale: za małe okno → mała dodatnia skala, nie zero ani ujemna', () => {
  const scale = fitScale(300, 200);
  assert.ok(scale > 0 && scale < 0.5, `skala ${scale}`);
});
