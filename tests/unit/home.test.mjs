import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting, render } from '../../senior/screens/home.js';
import { COPY, SENIOR } from '../../shared/data.js';
import { stateForStep } from '../../shared/scenario.js';

const at = (hours, minutes) => new Date(2026, 11, 9, hours, minutes);
const env = { demo: true, standalone: false, voiceAvailable: false, now: at(19, 30) };
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');

test('greeting: „Dzień dobry” od 5:00 do 17:59, inaczej „Dobry wieczór”', () => {
  assert.equal(greeting(at(4, 59)), COPY.greetingEvening);
  assert.equal(greeting(at(5, 0)), COPY.greetingDay);
  assert.equal(greeting(at(17, 59)), COPY.greetingDay);
  assert.equal(greeting(at(18, 0)), COPY.greetingEvening);
  assert.equal(greeting(at(0, 0)), COPY.greetingEvening);
  assert.equal(greeting(at(23, 59)), COPY.greetingEvening);
});

test('teksty ekranu głównego i wspólnych Wiadomości (dokładnie jak w ustaleniach)', () => {
  assert.equal(COPY.shieldSummary, 'Dziś sprawdzono 12 wiadomości i 4 strony.');
  assert.equal(COPY.shieldStopped, 'Dziś zatrzymano 1 oszustwo.');
  assert.equal(COPY.familyRow, 'Rodzina: Anna (córka)');
  assert.equal(COPY.familyHint, 'dostaje powiadomienia o oszustwach');
  assert.equal(COPY.btnCallShort, 'Zadzwoń');
  assert.equal(COPY.inboxTitle, 'Wiadomości');
  assert.equal(COPY.inboxSources, 'SMS i WhatsApp w jednym miejscu');
});

test('ekran główny: powitanie, Tarcza, duży „Pomóż mi” i wiersz Rodziny z „Zadzwoń”; bez „Wiadomości”', () => {
  const html = render(stateForStep('home'), env);
  assert.match(html, /^\s*<section data-screen="home"/);
  assert.ok(text(html).includes(`${COPY.greetingEvening}, ${SENIOR.name}`));
  assert.ok(text(html).includes(COPY.protected));
  assert.deepEqual([...html.matchAll(/data-action="([\w-]+)"/g)].map((m) => m[1]), ['ai-open-settings', 'open-helper', 'call-anna']);
  assert.match(html, new RegExp(`<button[^>]*class="btn"[^>]*data-action="open-helper"[^>]*>\\s*<svg(?:(?!</button>)[^])*${COPY.btnHelp}`));
  const call = /<button[^>]*data-action="call-anna"[^>]*>(?:(?!<\/button>)[^])*<\/button>/.exec(html)[0];
  assert.match(call, /<svg[^>]*aria-hidden="true"/, 'z ikoną');
  assert.equal(text(call).trim(), COPY.btnCallShort);
  assert.ok(text(html).includes(COPY.familyRow) && text(html).includes(COPY.familyHint));
  assert.ok(!text(html).includes(COPY.btnCallAnna) && !html.includes('open-inbox'));
  assert.ok(html.indexOf(COPY.btnHelp) < html.indexOf(COPY.familyRow), 'Rodzina pod „Pomóż mi”');
});

test('podsumowanie Tarczy: sprawdzone wiadomości, a po zatrzymaniu oszustwa „zatrzymano 1 oszustwo”', () => {
  const summary = (step) => text(render(stateForStep(step), env));
  for (const step of ['launcher', 'sms']) {
    assert.ok(summary(step).includes(COPY.shieldSummary) && !summary(step).includes(COPY.shieldStopped), step);
  }
  for (const step of ['thread', 'blocked', 'call', 'reported', 'home']) {
    assert.ok(summary(step).includes(COPY.shieldStopped) && !summary(step).includes(COPY.shieldSummary), step);
  }
});
