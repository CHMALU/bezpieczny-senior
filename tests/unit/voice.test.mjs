import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickPolishVoice, createVoice } from '../../shared/voice.js';

const voice = (lang, localService, name = `${lang} ${localService ? 'lokalny' : 'sieciowy'}`) =>
  ({ name, lang, localService, voiceURI: name, default: false });

// Fałszywa synteza mowy: lista głosów do podmiany, dziennik wywołań cancel i speak.
function fakeSynth(voices = []) {
  const synth = new EventTarget();
  synth.voices = voices;
  synth.calls = [];
  synth.getVoices = () => synth.voices;
  synth.cancel = () => synth.calls.push(['cancel']);
  synth.speak = (utterance) => synth.calls.push(['speak', utterance]);
  synth.loadVoices = (next) => {
    synth.voices = next;
    synth.dispatchEvent(new Event('voiceschanged'));
  };
  return synth;
}

class FakeUtterance {
  constructor(text) { this.text = text; this.lang = ''; this.voice = null; }
}

test('pickPolishVoice: lokalny przed sieciowym, bez względu na kolejność', () => {
  const network = voice('pl-PL', false, 'Google polski');
  const local = voice('pl-PL', true, 'Paulina');
  assert.equal(pickPolishVoice([voice('en-US', true), network, local]), local);
  assert.equal(pickPolishVoice([local, network]), local);
});

test('pickPolishVoice: tylko sieciowy → sieciowy', () => {
  const network = voice('pl-PL', false, 'Google polski');
  assert.equal(pickPolishVoice([voice('en-US', true), network]), network);
});

test('pickPolishVoice: pl, pl_PL i wielkie litery też są polskie', () => {
  for (const lang of ['pl', 'pl_PL', 'PL-pl', 'Pl']) {
    const v = voice(lang, true);
    assert.equal(pickPolishVoice([voice('en-GB', true), v]), v, lang);
  }
});

test('pickPolishVoice: brak polskiego → null', () => {
  assert.equal(pickPolishVoice([voice('en-US', true), voice('de-DE', false), voice('pt-PT', true)]), null);
  assert.equal(pickPolishVoice([]), null);
});

test('createVoice: bez polskiego niedostępny, po voiceschanged z polskim dostępny', () => {
  const synth = fakeSynth([voice('en-US', true)]);
  const v = createVoice(synth, FakeUtterance);
  const changes = [];
  v.onAvailabilityChange((available) => changes.push(available));
  assert.equal(v.isAvailable(), false);
  synth.loadVoices([voice('en-US', true), voice('pl-PL', true)]);
  assert.equal(v.isAvailable(), true);
  assert.deepEqual(changes, [true]);
  synth.loadVoices([voice('en-US', true), voice('pl-PL', false)]); // nadal dostępny: bez powiadomienia
  assert.deepEqual(changes, [true]);
  synth.loadVoices([]);
  assert.equal(v.isAvailable(), false);
  assert.deepEqual(changes, [true, false]);
});

test('createVoice: speak przy cichej syntezie od razu wypowiedź pl-PL wybranym głosem, bez cancel', () => {
  const local = voice('pl-PL', true, 'Paulina');
  const synth = fakeSynth([voice('pl-PL', false, 'Google polski'), local]);
  synth.speaking = false;
  synth.pending = false;
  const v = createVoice(synth, FakeUtterance);
  assert.equal(v.isAvailable(), true);
  v.speak('x');
  assert.deepEqual(synth.calls.map(([name]) => name), ['speak']);
  const utterance = synth.calls[0][1];
  assert.ok(utterance instanceof FakeUtterance);
  assert.equal(utterance.text, 'x');
  assert.equal(utterance.lang, 'pl-PL');
  assert.equal(utterance.voice, local);
  v.cancel();
  assert.deepEqual(synth.calls.map(([name]) => name), ['speak', 'cancel']);
});

test('createVoice: speak w trakcie mówienia albo z kolejką najpierw cancel (nowa wypowiedź zastępuje starą)', () => {
  for (const busy of [{ speaking: true, pending: false }, { speaking: false, pending: true }]) {
    const synth = Object.assign(fakeSynth([voice('pl-PL', true)]), busy);
    createVoice(synth, FakeUtterance).speak('x');
    assert.deepEqual(synth.calls.map(([name]) => name), ['cancel', 'speak'], JSON.stringify(busy));
  }
});

test('createVoice: bez polskiego głosu speak nic nie mówi', () => {
  const synth = fakeSynth([voice('en-US', true)]);
  createVoice(synth, FakeUtterance).speak('x');
  assert.equal(synth.calls.filter(([name]) => name === 'speak').length, 0);
});

test('createVoice: bez syntezy wszystko no-op, isAvailable() = false', () => {
  assert.equal(globalThis.speechSynthesis, undefined, 'Node nie ma speechSynthesis');
  for (const v of [createVoice(), createVoice(null), createVoice(fakeSynth([voice('pl-PL', true)]), null)]) {
    assert.equal(v.isAvailable(), false);
    assert.doesNotThrow(() => { v.speak('x'); v.cancel(); v.onAvailabilityChange(() => {}); });
  }
});

test('createVoice: błąd syntezy nie wychodzi na zewnątrz (głos to dodatek)', () => {
  const synth = fakeSynth([voice('pl-PL', true)]);
  synth.speak = () => { throw new Error('synthesis-failed'); };
  synth.cancel = () => { throw new Error('synthesis-failed'); };
  const v = createVoice(synth, FakeUtterance);
  assert.doesNotThrow(() => { v.speak('x'); v.cancel(); });
});
