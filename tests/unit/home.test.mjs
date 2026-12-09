import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greeting, render } from '../../senior/screens/home.js';
import { COPY, SENIOR } from '../../shared/data.js';
import { stateForStep } from '../../shared/scenario.js';

const at = (hours, minutes) => new Date(2026, 11, 9, hours, minutes);

test('greeting: „Dzień dobry” od 5:00 do 17:59, inaczej „Dobry wieczór”', () => {
  assert.equal(greeting(at(4, 59)), COPY.greetingEvening);
  assert.equal(greeting(at(5, 0)), COPY.greetingDay);
  assert.equal(greeting(at(17, 59)), COPY.greetingDay);
  assert.equal(greeting(at(18, 0)), COPY.greetingEvening);
  assert.equal(greeting(at(0, 0)), COPY.greetingEvening);
  assert.equal(greeting(at(23, 59)), COPY.greetingEvening);
});

test('ekran główny: powitanie z env.now, status i trzy przyciski z akcjami', () => {
  const env = { demo: true, standalone: false, voiceAvailable: false, now: at(19, 30) };
  const html = render(stateForStep('home'), env);
  assert.match(html, /^\s*<section data-screen="home"/);
  assert.ok(html.replace(/<[^>]*>/g, '').includes(`${COPY.greetingEvening}, ${SENIOR.name}`));
  assert.ok(html.includes(COPY.protected));
  for (const [action, label] of [['open-helper', COPY.btnHelp], ['open-inbox', COPY.btnMessages],
    ['call-anna', COPY.btnCallAnna]]) {
    assert.match(html, new RegExp(`<button[^>]*data-action="${action}"[^>]*>\\s*<svg(?:(?!</button>)[^])*${label}`));
  }
});
