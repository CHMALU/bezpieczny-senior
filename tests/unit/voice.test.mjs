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

test('pickPolishVoice: naturalny (Natural, Online, Neural, Google) przed zwykłym, bez względu na kolejność', () => {
  const google = voice('pl-PL', false, 'Google polski');
  const espeak = voice('pl-PL', true, 'espeak-ng Polish');
  const zofia = voice('pl-PL', false, 'Microsoft Zofia Online (Natural) - Polish (Poland)');
  const neural = voice('pl', true, 'pl-PL-MarekNeural');
  assert.equal(pickPolishVoice([voice('en-US', true, 'Google US English'), espeak, google]), google);
  assert.equal(pickPolishVoice([google, espeak]), google);
  assert.equal(pickPolishVoice([espeak, zofia]), zofia);
  // Remis jakości: lokalny (działa bez internetu) przed sieciowym, potem pierwszy z listy.
  assert.equal(pickPolishVoice([zofia, neural]), neural);
  assert.equal(pickPolishVoice([google, zofia]), google);
});

test('pickPolishVoice: zwykłe głosy: lokalny przed sieciowym, bez względu na kolejność', () => {
  const network = voice('pl-PL', false, 'Polski sieciowy');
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
  const synth = fakeSynth([voice('pl-PL', false, 'Polski sieciowy'), local]);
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

// Fałszywy element <audio>: dziennik play/pause w audio.log, play zwraca obietnicę (domyślnie spełnioną).
function fakeAudio({ mp3 = 'probably', play = () => Promise.resolve() } = {}) {
  const log = [];
  const made = [];
  class FakeAudio {
    constructor() { this.src = ''; made.push(this); }
    canPlayType(type) { return type === 'audio/mpeg' ? mp3 : ''; }
    play() { log.push(['play', this.src]); return play(this.src); }
    pause() { log.push(['pause']); }
  }
  return Object.assign(FakeAudio, { log, made });
}

const CLIPS = { 'Uwaga.': 'uwaga-1234.mp3' };
const DIR = 'https://example.test/bezpieczny-senior/audio/';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('nagrania: tekst z nagraniem gra plik (bez syntezy), dostępny także bez polskiego głosu', () => {
  const synth = fakeSynth([voice('en-US', true)]);
  const Audio = fakeAudio();
  const v = createVoice(synth, FakeUtterance, { clips: CLIPS, Audio, dir: DIR });
  assert.equal(v.isAvailable(), true);
  v.speak('Uwaga.');
  assert.deepEqual(Audio.log.at(-1), ['play', `${DIR}uwaga-1234.mp3`]);
  assert.equal(synth.calls.length, 0);
  // Bez nagrania i bez polskiego głosu: cisza.
  v.speak('Inny tekst');
  assert.equal(synth.calls.filter(([name]) => name === 'speak').length, 0);
});

test('nagrania: nowa wypowiedź zatrzymuje poprzednią, jeden element na stronę; cancel zatrzymuje nagranie', () => {
  const synth = fakeSynth([voice('pl-PL', true)]);
  const Audio = fakeAudio();
  const v = createVoice(synth, FakeUtterance, { clips: { ...CLIPS, 'Krok.': 'krok.mp3' }, Audio, dir: DIR });
  v.speak('Uwaga.');
  v.speak('Krok.');
  assert.deepEqual(Audio.log.filter(([name]) => name === 'play').map(([, src]) => src),
    [`${DIR}uwaga-1234.mp3`, `${DIR}krok.mp3`]);
  assert.equal(Audio.made.length, 2); // jeden do sprawdzenia MP3, jeden odtwarzacz
  const before = Audio.log.length;
  v.cancel();
  assert.deepEqual(Audio.log.slice(before), [['pause']]);
  assert.deepEqual(synth.calls.map(([name]) => name), ['cancel']);
  // Tekst bez nagrania: nagranie milknie, czyta synteza.
  v.speak('Bez nagrania');
  assert.deepEqual(Audio.log.at(-1), ['pause']);
  assert.equal(synth.calls.at(-1)[1].text, 'Bez nagrania');
});

test('nagrania: przeglądarka bez MP3 → synteza jak dotąd; bez MP3 i bez polskiego głosu niedostępny', () => {
  const Audio = fakeAudio({ mp3: '' });
  const withPolish = fakeSynth([voice('pl-PL', true)]);
  createVoice(withPolish, FakeUtterance, { clips: CLIPS, Audio, dir: DIR }).speak('Uwaga.');
  assert.equal(withPolish.calls.at(-1)[1].text, 'Uwaga.');
  assert.equal(Audio.log.length, 0);
  assert.equal(createVoice(fakeSynth([]), FakeUtterance, { clips: CLIPS, Audio, dir: DIR }).isAvailable(), false);
  assert.equal(createVoice(null, null, { clips: CLIPS, Audio: fakeAudio(), dir: DIR }).isAvailable(), true);
});

test('nagrania: plik, którego przeglądarka nie wczyta (NotSupportedError), czyta synteza; blokada i przerwanie nie', async () => {
  for (const [name, read] of [['NotSupportedError', true], ['NotAllowedError', false], ['AbortError', false]]) {
    const synth = fakeSynth([voice('pl-PL', true)]);
    const Audio = fakeAudio({ play: () => Promise.reject(new DOMException('x', name)) });
    createVoice(synth, FakeUtterance, { clips: CLIPS, Audio, dir: DIR }).speak('Uwaga.');
    await flush();
    assert.equal(synth.calls.some(([call]) => call === 'speak'), read, name);
  }
  // Spóźniony błąd starego nagrania po nowej wypowiedzi albo po cancel: bez syntezy.
  const synth = fakeSynth([voice('pl-PL', true)]);
  let reject;
  const Audio = fakeAudio({ play: () => new Promise((_, r) => { reject = r; }) });
  const v = createVoice(synth, FakeUtterance, { clips: CLIPS, Audio, dir: DIR });
  v.speak('Uwaga.');
  v.cancel();
  reject(new DOMException('x', 'NotSupportedError'));
  await flush();
  assert.equal(synth.calls.some(([call]) => call === 'speak'), false);
});

test('nagrania: błąd odtwarzania nie wychodzi na zewnątrz', () => {
  const Audio = fakeAudio({ play: () => { throw new Error('media'); } });
  const v = createVoice(fakeSynth([]), FakeUtterance, { clips: CLIPS, Audio, dir: DIR });
  assert.doesNotThrow(() => { v.speak('Uwaga.'); v.cancel(); });
});
