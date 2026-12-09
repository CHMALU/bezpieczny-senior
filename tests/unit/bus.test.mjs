import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHANNEL, CMD, EV, createBus } from '../../shared/bus.js';

// Fałszywa fabryka kanałów ze wspólnym rejestrem: postMessage dostarcza wiadomość pozostałym otwartym instancjom
// o tej samej nazwie (nadawca jej nie dostaje), jak BroadcastChannel.
function fakeChannels() {
  const open = new Set();
  return (name) => {
    const channel = {
      name,
      onmessage: null,
      postMessage(data) {
        for (const other of open) {
          if (other !== channel && other.name === name) other.onmessage?.({ data: structuredClone(data) });
        }
      },
      close() { open.delete(channel); },
    };
    open.add(channel);
    return channel;
  };
}

test('emit z A dochodzi do on w B z payloadem, na kanale CHANNEL', () => {
  const names = [];
  const fake = fakeChannels();
  const factory = (name) => { names.push(name); return fake(name); };
  const a = createBus(factory);
  const b = createBus(factory);
  const got = [];
  b.on(CMD.GOTO, (payload) => got.push(payload));
  a.emit(CMD.GOTO, { step: 'sms' });
  assert.deepEqual(got, [{ step: 'sms' }]);
  assert.deepEqual(names, [CHANNEL, CHANNEL]);
});

test('po unsubscribe wiadomość nie dochodzi', () => {
  const factory = fakeChannels();
  const a = createBus(factory);
  const b = createBus(factory);
  const got = [];
  const unsubscribe = b.on(EV.STEP, (payload) => got.push(payload));
  a.emit(EV.STEP, { step: 'home' });
  unsubscribe();
  a.emit(EV.STEP, { step: 'sms' });
  assert.deepEqual(got, [{ step: 'home' }]);
});

test('handler innego typu milczy', () => {
  const factory = fakeChannels();
  const a = createBus(factory);
  const b = createBus(factory);
  let calls = 0;
  b.on(CMD.NEXT, () => calls++);
  a.emit(CMD.PREV);
  a.emit(EV.SMS_SUSPICIOUS, { scamType: 'doplata-do-paczki' });
  assert.equal(calls, 0);
});

test('wiadomość ma kształt { type, payload }, payload domyślnie {}', () => {
  const factory = fakeChannels();
  const raw = factory(CHANNEL);
  const seen = [];
  raw.onmessage = ({ data }) => seen.push(data);
  const bus = createBus(factory);
  bus.emit(CMD.RESET);
  bus.emit(EV.STEP, { step: 'call' });
  assert.deepEqual(seen, [{ type: CMD.RESET, payload: {} }, { type: EV.STEP, payload: { step: 'call' } }]);

  // Wiadomość wysłana wprost na kanał (np. z testu e2e) bez payloadu.
  const got = [];
  bus.on(CMD.NEXT, (payload) => got.push(payload));
  raw.postMessage({ type: CMD.NEXT });
  assert.deepEqual(got, [{}]);
});

test('close odłącza magistralę od kanału', () => {
  const factory = fakeChannels();
  const a = createBus(factory);
  const b = createBus(factory);
  let calls = 0;
  b.on(CMD.RESET, () => calls++);
  b.close();
  a.emit(CMD.RESET);
  assert.equal(calls, 0);
});

test('domyślnie działa na prawdziwym BroadcastChannel', async () => {
  const a = createBus();
  const b = createBus();
  try {
    const received = new Promise((resolve) => b.on(CMD.VOICE, resolve));
    a.emit(CMD.VOICE, { on: true });
    assert.deepEqual(await received, { on: true });
  } finally {
    a.close();
    b.close();
  }
});
