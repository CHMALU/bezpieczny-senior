// Zdalna pomoc: przejścia sesji u seniorki, stan u Anny (prośba, zgoda, odmowa, koniec, reset), skala podglądu
// i przeliczenie punktu dotknięcia na okno seniorki.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EV } from '../../shared/bus.js';
import { REMOTE_EV, seniorStep, fitScale, toSeniorPoint } from '../../shared/remote.js';
import { familyReduce, initialFamilyState, LISTENED } from '../../rodzina/state.js';

const run = (actions, state = initialFamilyState()) =>
  actions.reduce((s, [type, payload]) => familyReduce(s, { type, payload }), state);

test('seniorka: zgoda za każdym razem, odmowa wraca do spoczynku, koniec i reset kończą sesję', () => {
  assert.equal(seniorStep('idle', 'request'), 'consent');
  assert.equal(seniorStep('consent', 'accept'), 'active');
  assert.equal(seniorStep('consent', 'decline'), 'idle');
  assert.equal(seniorStep('active', 'end'), 'idle');
  assert.equal(seniorStep('active', 'reset'), 'idle');
  assert.equal(seniorStep('consent', 'reset'), 'idle');
  // Bez prośby nie ma zgody; prośba w trakcie sesji jej nie przerywa.
  assert.equal(seniorStep('idle', 'accept'), 'idle');
  assert.equal(seniorStep('active', 'request'), 'active');
  assert.equal(seniorStep('nieznana', 'request'), 'nieznana');
});

test('Anna: prośba → zgoda → podgląd → koniec; odmowa; ponowna prośba; reset', () => {
  assert.ok(LISTENED.includes(REMOTE_EV.ANSWER) && LISTENED.includes(REMOTE_EV.END));
  let s = run([['remoteHelp']]);
  assert.equal(s.remote, 'asking');
  assert.equal(familyReduce(s, { type: 'remoteHelp' }), s); // druga prośba nic nie zmienia
  s = run([[REMOTE_EV.ANSWER, { accepted: true }]], s);
  assert.equal(s.remote, 'active');
  assert.equal(run([[REMOTE_EV.ANSWER, { accepted: false }]], s), s); // odpowiedź bez prośby się nie liczy
  assert.equal(run([[REMOTE_EV.END, { by: 'senior' }]], s).remote, 'ended');
  assert.equal(run([['remoteEnd']], s).remote, 'ended');
  s = run([['remoteHelp'], [REMOTE_EV.ANSWER, { accepted: false }]]);
  assert.equal(s.remote, 'declined');
  assert.equal(run([['remoteHelp']], s).remote, 'asking');
  assert.equal(run([[REMOTE_EV.ANSWER, {}]], run([['remoteHelp']])).remote, 'declined'); // bez accepted: true odmowa
  assert.deepEqual(run([['remoteHelp'], [REMOTE_EV.ANSWER, { accepted: true }], [EV.RESET, {}]]), initialFamilyState());
});

test('podgląd: cały ekran seniorki w pudełku, nie większy niż 1:1; punkt dotknięcia w pikselach seniorki', () => {
  const frame = { width: 390, height: 844 };
  assert.equal(fitScale(frame, { width: 300, height: 422 }), 0.5);
  assert.equal(fitScale(frame, { width: 195, height: 2000 }), 0.5);
  assert.equal(fitScale(frame, { width: 1000, height: 2000 }), 1);
  assert.equal(fitScale(null, { width: 100, height: 100 }), 1);
  assert.deepEqual(toSeniorPoint(110, 220, { left: 10, top: 20 }, 0.5), { x: 200, y: 400 });
});
