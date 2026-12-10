import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateLine, greeting, recentItems, render } from '../../senior/screens/home.js';
import { COPY, SENIOR } from '../../shared/data.js';
import { HOME_COPY } from '../../shared/data-home.js';
import { AI_COPY, AI_LEVELS } from '../../shared/data-antyai.js';
import { stateForAnyStep, stateForStep } from '../../shared/scenario-antyai.js';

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
  assert.equal(COPY.btnCallShort, 'Zadzwoń');
  assert.equal(COPY.inboxTitle, 'Wiadomości');
  assert.equal(COPY.inboxSources, 'SMS i WhatsApp w jednym miejscu');
  assert.equal(HOME_COPY.relation, 'córka');
});

test('data słownie: dzień tygodnia wielką literą i miesiąc w dopełniaczu', () => {
  assert.equal(dateLine(new Date(2026, 11, 10, 10, 24)), 'Czwartek, 10 grudnia');
  assert.equal(dateLine(new Date(2027, 0, 1)), 'Piątek, 1 stycznia');
});

test('licznik nowych wiadomości po polsku', () => {
  assert.deepEqual([1, 2, 4, 5, 12, 22, 25].map(HOME_COPY.messagesNew),
    ['1 nowa', '2 nowe', '4 nowe', '5 nowych', '12 nowych', '22 nowe', '25 nowych']);
});

// Przycisk z data-action (cały element, do sprawdzania treści).
const buttonOf = (html, action) => new RegExp(`<button[^>]*data-action="${action}"[^>]*>(?:(?!</button>)[^])*</button>`).exec(html)[0];

test('ekran główny: powitanie z datą, Tarcza, „Pomóż mi”, wiersze Wiadomości i Trybu Anty-AI, Anna z „Zadzwoń”, Ostatnio', () => {
  const html = render(stateForStep('launcher'), env);
  assert.match(html, /^\s*<section data-screen="home"/);
  assert.ok(text(html).includes(`${COPY.greetingEvening}, ${SENIOR.name}`));
  assert.ok(text(html).includes('Środa, 9 grudnia'));
  assert.ok(text(html).includes(COPY.protected));
  // Kolejność: Pomocnik, kafelki ochrony, telefon do Anny (w karcie rodziny); bez dużego „Zadzwoń do Anny”.
  assert.deepEqual([...html.matchAll(/data-action="([\w-]+)"/g)].map((m) => m[1]),
    ['open-helper', 'open-inbox', 'ai-open-settings', 'call-anna']);
  assert.ok(!text(html).includes(COPY.btnCallAnna));
  // Każdy przycisk z ikoną i podpisem; stan kafelka i podpis „Pomóż mi” są opisem (nazwa się nie zmienia).
  for (const [action, label, description] of [['open-helper', COPY.btnHelp, HOME_COPY.helpSub],
    ['open-inbox', COPY.inboxTitle, HOME_COPY.messagesChecked], ['ai-open-settings', AI_COPY.homeCard, 'Ostrzega']]) {
    const button = buttonOf(html, action);
    assert.match(button, /<svg[^>]*aria-hidden="true"/, action);
    const id = /aria-describedby="([\w-]+)"/.exec(button)[1];
    const described = new RegExp(`<span[^>]*id="${id}" aria-hidden="true">((?:(?!</span>)[^])*(?:<span[^>]*></span>)?[^<]*)</span>`).exec(button);
    assert.ok(described && text(described[1]).trim() === description, `${action}: ${description}`);
    assert.equal(text(button.replace(described[0], '')).trim(), label, action);
  }
  const call = buttonOf(html, 'call-anna');
  assert.match(call, /<svg[^>]*aria-hidden="true"/, 'z ikoną');
  assert.equal(text(call).trim(), COPY.btnCallShort);
  assert.match(call, /aria-describedby="family-anna"/);
  assert.match(html, /id="family-anna"[^>]*>(?:(?!<\/p>)[^])*Anna(?:(?!<\/p>)[^])*córka/);
  // Mało pojemników: „Ochrona” to jedna lista wierszy, bez kafelków i bez listy funkcji rodziny (brzmiała jak oferta).
  assert.match(html, /<ul class="home-list" aria-labelledby="home-protection">/);
  assert.doesNotMatch(html, /home-tile|home-family__features/);
  for (const title of [HOME_COPY.protectionTitle, HOME_COPY.familyTitle, HOME_COPY.recentTitle]) {
    assert.match(html, new RegExp(`<h2[^>]*>${title}</h2>`), title);
  }
  assert.ok(html.indexOf(COPY.btnHelp) < html.indexOf(HOME_COPY.familyTitle), 'Rodzina pod „Pomóż mi”');
});

test('kafelki: licznik nowych wiadomości i poziom Trybu Anty-AI ze stanu', () => {
  const status = (state, id) => text(new RegExp(`id="${id}"[^>]*>((?:(?!</button>)[^])*)`).exec(render(state, env))[1]).trim();
  assert.equal(status(stateForStep('launcher'), 'home-inbox-status'), HOME_COPY.messagesChecked);
  assert.equal(status(stateForStep('sms'), 'home-inbox-status'), '1 nowa');
  for (const { id, short } of AI_LEVELS) {
    assert.equal(status({ ...stateForStep('launcher'), aiLevel: id }, 'home-ai-status'), short);
  }
  assert.deepEqual(AI_LEVELS.map(({ short }) => short), ['Wyłączony', 'Ostrzega', 'Blokuje']);
});

test('Ostatnio: wpisy z dzisiaj ze stanu (oszustwo najpierw), potem z poprzednich dni, najwyżej trzy', () => {
  const texts = (state) => recentItems(state).map(({ text: t }) => t);
  const earlier = HOME_COPY.recentEarlier.map(({ text: t }) => t);
  assert.deepEqual(texts(stateForStep('launcher')), earlier);
  assert.deepEqual(texts(stateForStep('sms')), [HOME_COPY.recent.smsNew, ...earlier]);
  assert.deepEqual(texts(stateForStep('thread')), [HOME_COPY.recent.smsStopped, ...earlier]);
  assert.deepEqual(texts(stateForStep('home')), [HOME_COPY.recent.smsReported, ...earlier]);
  assert.deepEqual(texts(stateForAnyStep('help-sent')),
    [HOME_COPY.recent.photoSent('Kwiaty z działki'), earlier[0], earlier[1]]);
  assert.equal(HOME_COPY.recent.photoSent('Kwiaty z działki'), 'Wysłano Annie zdjęcie: kwiaty z działki.');
  assert.deepEqual(texts({ ...stateForAnyStep('ai-video'), sms: 'deleted', photoSent: 'kot' }),
    [HOME_COPY.recent.smsReported, HOME_COPY.recent.aiFlagged, HOME_COPY.recent.photoSent('Kot')]);
  assert.deepEqual(texts({ ...stateForAnyStep('ai-video'), aiLevel: 'off' }), earlier); // bez nakładki nie ma wpisu
  // W widoku: dzień nad treścią, oszustwo z czerwoną tarczą (jedyna czerwień ekranu).
  const html = render(stateForStep('home'), env);
  assert.match(html, /home-recent__item--fraud"><span class="home-recent__icon"><svg class="mark"/);
  assert.ok(html.includes(`>${HOME_COPY.today}</span><span class="home-recent__text">${HOME_COPY.recent.smsReported}<`));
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
