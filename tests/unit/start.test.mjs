import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isIOS, startMode, render } from '../../senior/screens/start.js';
import { COPY } from '../../shared/data.js';
import { initialState } from '../../shared/scenario.js';

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
    + 'Version/18.1 Mobile/15E148 Safari/604.1',
  // iPad od iPadOS 13 podaje się jako Mac; zdradza go ekran dotykowy.
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 '
    + 'Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 '
    + 'Mobile Safari/537.36',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 '
    + 'Safari/537.36',
};

const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('startMode: demo albo PWA → skip, iPhone → ios, inaczej fullscreen', () => {
  assert.equal(startMode({ demo: true, standalone: false, ios: false }), 'skip');
  assert.equal(startMode({ demo: false, standalone: true, ios: true }), 'skip');
  assert.equal(startMode({ demo: false, standalone: false, ios: true }), 'ios');
  assert.equal(startMode({ demo: false, standalone: false, ios: false }), 'fullscreen');
});

test('isIOS: iPhone, iPad jako „Macintosh” z ekranem dotykowym; Android i komputer nie', () => {
  assert.equal(isIOS(UA.iphone, 5), true);
  assert.equal(isIOS(UA.iphone, 0), true);
  assert.equal(isIOS(UA.ipad, 5), true);
  assert.equal(isIOS(UA.ipad, 0), false); // prawdziwy Mac
  assert.equal(isIOS(UA.android, 5), false);
  assert.equal(isIOS(UA.windows, 0), false);
});

test('ekran startowy (Android): nazwa ze znakiem tarczy, zdanie, „Uruchom”, stopka; bez instrukcji iPhone’a', () => {
  const html = render(initialState(), { start: 'fullscreen' });
  assert.match(html, /^\s*<section data-screen="start"/);
  assert.match(html, /<h1[^>]*>\s*<svg class="mark[^]*?Bezpieczny Senior[^]*?<\/h1>/);
  for (const t of [COPY.startLead, COPY.btnLaunch, COPY.footer]) assert.ok(text(html).includes(t), t);
  assert.match(html, new RegExp(`<button[^>]*data-action="launch"[^>]*>\\s*<svg(?:(?!</button>)[^])*${COPY.btnLaunch}`));
  assert.ok(!text(html).includes(COPY.iosHint));
  assert.ok(!text(html).includes(COPY.btnSkip));
});

test('ekran startowy (iPhone): instrukcja „Do ekranu początkowego” i „Pomiń”, bez „Uruchom”', () => {
  const html = render(initialState(), { start: 'ios' });
  for (const t of [COPY.startLead, COPY.iosHint, COPY.btnSkip, COPY.footer]) assert.ok(text(html).includes(t), t);
  assert.match(html, new RegExp(`<button[^>]*data-action="launch"[^>]*>\\s*<svg(?:(?!</button>)[^])*${COPY.btnSkip}`));
  assert.ok(!text(html).includes(COPY.btnLaunch));
});
