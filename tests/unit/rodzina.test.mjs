// Stan aplikacji rodziny (telefon Anny): powiadomienia ze zdarzeń magistrali bez treści SMS-a i numeru nadawcy,
// połączenie od mamy, reset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EV } from '../../shared/bus.js';
import { SCAM_SMS } from '../../shared/data.js';
import { NOTICE_TEXT, WEEK_START } from '../../shared/data-rodzina.js';
import { familyReduce, initialFamilyState, EXTRA_EV } from '../../rodzina/state.js';
import { makeEvent } from '../../shared/scenario.js';

const run = (actions, state = initialFamilyState()) =>
  actions.reduce((s, [type, payload]) => familyReduce(s, { type, payload }), state);

test('zdarzenia SMS → powiadomienia z rodzajem oszustwa, bez treści i numeru; nowe na górze', () => {
  const s = run([EV.SMS_SUSPICIOUS, EV.LINK_BLOCKED, EV.SMS_REPORTED].map((type) => [type, makeEvent(type)]));
  assert.deepEqual(s.notices.map((n) => n.kind), ['reported', 'link', 'sms']);
  assert.equal(s.notices[2].text, 'Mama dostała podejrzanego SMS-a (dopłata do paczki). Ostrzegliśmy ją.');
  assert.equal(s.notices[1].text, NOTICE_TEXT.link());
  const all = JSON.stringify(s);
  for (const secret of [SCAM_SMS.text, SCAM_SMS.from, SCAM_SMS.link]) assert.ok(!all.includes(secret), secret);
  assert.equal(s.week.stopped, WEEK_START.stopped + 1);
});

test('ten sam rodzaj drugi raz zastępuje poprzedni; Anty-AI i zdjęcie po samym typie', () => {
  const s = run([[EV.LINK_BLOCKED, {}], [EV.LINK_BLOCKED, {}], [EXTRA_EV.ANTYAI_ASK, {}], [EXTRA_EV.PHOTO_SENT, {}]]);
  assert.deepEqual(s.notices.map((n) => n.kind), ['photo', 'antyai', 'link']);
  assert.equal(s.notices[1].text, 'Mama pyta, czy reklama jest prawdziwa.'); // bez rodzaju: ogólnie o reklamie
});

test('mama dzwoni po ostrzeżeniu; krok inny niż „call” kończy połączenie; reset czyści wszystko', () => {
  let s = run([[EV.CALL_STARTED, makeEvent(EV.CALL_STARTED, { afterScam: true })], [EV.STEP, { step: 'call' }]]);
  assert.equal(s.call.mode, 'incoming');
  assert.equal(s.call.afterScam, true);
  s = familyReduce(s, { type: 'answer' });
  assert.equal(s.call.mode, 'active');
  s = familyReduce(s, { type: EV.STEP, payload: { step: 'thread' } });
  assert.equal(s.call, null);
  s = run([[EV.SMS_SUSPICIOUS, {}], ['remoteHelp'], ['callMama'], [EV.STEP, { step: 'thread' }]], s);
  assert.equal(s.call.from, 'anna'); // połączenie Anny nie zależy od kroków seniorki
  assert.equal(s.remote, 'asking');
  assert.deepEqual(familyReduce(s, { type: EV.RESET }), initialFamilyState());
});
