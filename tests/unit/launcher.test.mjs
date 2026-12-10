import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, render } from '../../senior/screens/launcher.js';
import { COPY } from '../../shared/data.js';
import { stateForStep } from '../../shared/scenario.js';

const text = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
const env = (extra = {}) => ({ demo: true, standalone: false, voiceAvailable: false, showAgain: false,
  now: new Date(2026, 11, 9, 7, 5), ...extra });
const buttonOf = (html, action) =>
  new RegExp(`<button[^>]*data-action="${action}"[^>]*>(?:(?!</button>)[^])*</button>`).exec(html)?.[0] ?? '';

test('formatDate: data po polsku jak na polskim Samsungu („śr., 9 grudnia”)', () => {
  assert.equal(formatDate(new Date(2026, 11, 9)), 'śr., 9 grudnia');
  assert.equal(formatDate(new Date(2026, 10, 1)), 'niedz., 1 listopada');
  assert.equal(formatDate(new Date(2027, 0, 25)), 'pon., 25 stycznia');
});

test('pulpit: polskie podpisy ikon ze zrzutu i opis pogody (ozdoba, aria-hidden, bez angielskich nazw)', () => {
  const html = render(stateForStep('launcher'), env());
  const texts = /<div class="pulpit__texts" aria-hidden="true">[^]*?<\/div>/.exec(html)?.[0] ?? '';
  for (const label of ['Aparat', 'Galeria', 'Portfel', 'Dysk', 'Notatki Keep', 'Przelotne opady']) {
    assert.ok(text(texts).includes(label), label);
  }
  for (const english of ['Camera', 'Gallery', 'Wallet', 'Drive', 'Keep Notes', 'Showers']) {
    assert.ok(!text(html).includes(english), english);
  }
  assert.doesNotMatch(texts, /<button/);
});

test('pulpit: kontener zrzutu, zegar z godziną i datą z env.now w miejscu zegara ze zrzutu', () => {
  const html = render(stateForStep('launcher'), env());
  assert.match(html, /^<section data-screen="launcher"/);
  assert.match(html, /<div[^>]*data-pulpit/);
  const widget = /<div[^>]*data-clock-widget[^>]*>[^]*?<\/div>/.exec(html)?.[0] ?? '';
  assert.ok(text(widget).includes('07:05') && text(widget).includes('śr., 9 grudnia'));
  assert.match(widget, /<time[^>]*data-widget-time[^>]*datetime="07:05"/);
  assert.doesNotMatch(html, /data-clock[ >=]/, 'data-clock zostaje tylko na pasku stanu');
});

test('pulpit: trzy przyciski: nasza aplikacja z podpisem, „Facebook” (Tryb Anty-AI) i „Wiadomości” w doku', () => {
  const html = render(stateForStep('launcher'), env());
  assert.deepEqual([...html.matchAll(/data-action="([\w-]+)"/g)].map((m) => m[1]), ['open-app', 'open-feed', 'open-inbox']);
  assert.equal(text(buttonOf(html, 'open-feed')).trim(), 'Facebook');
  const app = buttonOf(html, 'open-app');
  assert.equal(text(app).trim(), COPY.appName);
  assert.match(app, /class="app-icon__tile/);
  assert.match(app, /<svg[^>]*aria-hidden="true"/);
  const messages = buttonOf(html, 'open-inbox');
  assert.match(messages, /class="app-icon__tile/);
  assert.match(messages, new RegExp(`<span class="visually-hidden">${COPY.inboxTitle}</span>`), 'nazwa bez podpisu na zdjęciu');
});

test('pulpit: licznik „1” na „Wiadomościach” tylko przy nieprzeczytanym SMS-ie', () => {
  const messages = (step) => buttonOf(render(stateForStep(step), env()), 'open-inbox');
  assert.match(messages('sms'), /data-badge[^>]*>1</);
  assert.ok(text(messages('sms')).includes(`1 ${COPY.unread}`), 'czytnik ekranu słyszy „1 nieprzeczytana”');
  for (const step of ['launcher', 'home', 'thread', 'reported']) assert.doesNotMatch(messages(step), /data-badge/, step);
});

test('pulpit: ikona aplikacji nie pulsuje (SMS przychodzi sam na pulpicie, nie trzeba wchodzić do aplikacji)', () => {
  for (const demo of [false, true]) {
    for (const step of ['launcher', 'sms']) {
      assert.doesNotMatch(render(stateForStep(step), env({ demo })), /pulsing/, `${step}, demo: ${demo}`);
    }
  }
});

test('pulpit: „Pokaż jeszcze raz” nad dokiem tylko przy env.showAgain', () => {
  assert.doesNotMatch(render(stateForStep('reported'), env()), /show-again/);
  const html = render(stateForStep('reported'), env({ demo: false, showAgain: true }));
  const again = buttonOf(html, 'show-again');
  assert.ok(again, 'przycisk');
  assert.equal(text(again).trim(), COPY.showAgain);
  assert.ok(html.indexOf('data-pulpit') < html.indexOf('show-again'), 'w obrębie zrzutu');
});
