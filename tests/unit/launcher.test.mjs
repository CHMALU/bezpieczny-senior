import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, render } from '../../senior/screens/launcher.js';
import { stateForStep } from '../../shared/scenario.js';

const text = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');

test('formatDate: dzień tygodnia i data po polsku, miesiąc w dopełniaczu', () => {
  assert.equal(formatDate(new Date(2026, 11, 9)), 'środa, 9 grudnia');
  assert.equal(formatDate(new Date(2026, 10, 1)), 'niedziela, 1 listopada');
  assert.equal(formatDate(new Date(2027, 0, 25)), 'poniedziałek, 25 stycznia');
  assert.equal(formatDate(new Date(2026, 8, 12)), 'sobota, 12 września');
  assert.equal(formatDate(new Date(2026, 9, 2)), 'piątek, 2 października');
});

test('pulpit: zegar z godziną i datą z env.now nad ikonami', () => {
  const env = { demo: true, standalone: false, voiceAvailable: false, now: new Date(2026, 11, 9, 7, 5) };
  const html = render(stateForStep('launcher'), env);
  const widget = /<div[^>]*data-clock-widget[^>]*>[^]*?<\/div>/.exec(html)?.[0] ?? '';
  assert.ok(text(widget).includes('07:05') && text(widget).includes('środa, 9 grudnia'));
  assert.ok(html.indexOf('data-clock-widget') < html.indexOf('app-grid'), 'zegar nad ikonami');
  assert.doesNotMatch(html, /data-clock[ >=]/, 'data-clock zostaje tylko na pasku stanu');
});

test('pulpit: ikona aplikacji pulsuje tylko poza trybem demo (telefon z sali ma wiedzieć, gdzie dotknąć)', () => {
  const env = (demo) => ({ demo, standalone: false, voiceAvailable: false, now: new Date(2026, 11, 9, 7, 5) });
  const ours = (html) => /<button[^>]*data-action="open-app"[^>]*>(?:(?!<\/button>)[^])*<\/button>/.exec(html)[0];
  assert.match(ours(render(stateForStep('launcher'), env(false))), /class="app-icon__tile[^"]*\bis-pulsing\b/);
  assert.doesNotMatch(render(stateForStep('launcher'), env(true)), /is-pulsing/);
});
