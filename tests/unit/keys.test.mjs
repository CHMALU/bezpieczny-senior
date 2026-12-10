import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyToCommand, keyEventCommand, HELPER_START_STEP } from '../../shared/keys.js';

test('keyToCommand: →, PageDown, spacja = dalej; ←, PageUp = wstecz; 1 = start (sms); 2 = Pomocnik; 0 = od nowa', () => {
  for (const key of ['ArrowRight', 'PageDown', ' ']) assert.deepEqual(keyToCommand(key), { type: 'next' }, key);
  for (const key of ['ArrowLeft', 'PageUp']) assert.deepEqual(keyToCommand(key), { type: 'prev' }, key);
  assert.deepEqual(keyToCommand('1'), { type: 'goto', step: 'sms' });
  assert.deepEqual(keyToCommand('2'), { type: 'goto', step: 'help-app' });
  assert.equal(HELPER_START_STEP, 'help-app');
  assert.deepEqual(keyToCommand('0'), { type: 'reset' });
});

test('keyToCommand: inne klawisze → null', () => {
  for (const key of ['a', 'Enter', 'Escape', '4', 'ArrowUp', 'Tab', 'constructor', '']) {
    assert.equal(keyToCommand(key), null, key);
  }
});

test('keyToCommand: każde wywołanie daje nowy obiekt (zmiana wyniku nie psuje następnych)', () => {
  const first = keyToCommand('1');
  first.step = 'call';
  assert.deepEqual(keyToCommand('1'), { type: 'goto', step: 'sms' });
});

// Zdarzenie klawisza jak w przeglądarce: cel z closest() (przycisk albo zwykły element).
const target = (isButton) => ({ closest: (selector) => (isButton && selector.includes('button') ? {} : null) });
const keydown = (key, extra = {}) => ({
  key, altKey: false, ctrlKey: false, metaKey: false, isComposing: false, defaultPrevented: false,
  target: target(false), ...extra,
});

test('keyEventCommand: klawisz bez modyfikatorów → polecenie', () => {
  assert.deepEqual(keyEventCommand(keydown('PageDown')), { type: 'next' });
  assert.deepEqual(keyEventCommand(keydown(' ')), { type: 'next' });
  assert.deepEqual(keyEventCommand(keydown('0')), { type: 'reset' });
  assert.equal(keyEventCommand(keydown('a')), null);
});

test('keyEventCommand: Alt/Ctrl/Cmd (np. Alt+← = wstecz przeglądarki), pisanie IME, obsłużone → null', () => {
  for (const extra of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { isComposing: true },
    { defaultPrevented: true }]) {
    assert.equal(keyEventCommand(keydown('ArrowLeft', extra)), null, JSON.stringify(extra));
  }
});

test('keyEventCommand: spacja na przycisku naciska przycisk (null), strzałki i PageDown na przycisku działają', () => {
  const onButton = { target: target(true) };
  assert.equal(keyEventCommand(keydown(' ', onButton)), null);
  assert.deepEqual(keyEventCommand(keydown('PageDown', onButton)), { type: 'next' });
  assert.deepEqual(keyEventCommand(keydown('ArrowLeft', onButton)), { type: 'prev' });
  assert.deepEqual(keyEventCommand(keydown('1', onButton)), { type: 'goto', step: 'sms' });
});

test('keyEventCommand: cel bez closest (np. document) nie rzuca', () => {
  assert.deepEqual(keyEventCommand(keydown(' ', { target: {} })), { type: 'next' });
  assert.deepEqual(keyEventCommand(keydown(' ', { target: null })), { type: 'next' });
});
