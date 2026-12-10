// Stan aplikacji rodziny (telefon Anny): powiadomienia ze zdarzeń magistrali bez treści SMS-a i numeru nadawcy,
// połączenie od mamy, reset.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EV } from '../../shared/bus.js';
import { SCAM_SMS } from '../../shared/data.js';
import { NOTICE_TEXT, NOTICE_TITLE, WEEK_START, FAMILY_COPY, plural } from '../../shared/data-rodzina.js';
import { familyReduce, initialFamilyState, EXTRA_EV } from '../../rodzina/state.js';
import { makeEvent } from '../../shared/scenario.js';

const run = (actions, state = initialFamilyState()) =>
  actions.reduce((s, [type, payload]) => familyReduce(s, { type, payload }), state);

test('zdarzenia SMS → powiadomienia z rodzajem oszustwa, bez treści i numeru; nowe na górze', () => {
  const s = run([EV.SMS_SUSPICIOUS, EV.LINK_BLOCKED, EV.SMS_REPORTED].map((type) => [type, makeEvent(type)]));
  assert.deepEqual(s.notices.map((n) => n.kind), ['reported', 'link', 'sms']);
  assert.equal(s.notices[2].title, 'Podejrzany SMS u mamy');
  assert.equal(s.notices[2].text, 'Dopłata do paczki. Ostrzegliśmy mamę.');
  assert.equal(s.notices[1].title, NOTICE_TITLE.link());
  assert.equal(s.notices[1].text, NOTICE_TEXT.link());
  const all = JSON.stringify(s);
  for (const secret of [SCAM_SMS.text, SCAM_SMS.from, SCAM_SMS.link]) assert.ok(!all.includes(secret), secret);
  assert.equal(s.week.stopped, WEEK_START.stopped + 1);
});

test('ten sam rodzaj drugi raz zastępuje poprzedni; Anty-AI i zdjęcie po samym typie', () => {
  const s = run([[EV.LINK_BLOCKED, {}], [EV.LINK_BLOCKED, {}], [EXTRA_EV.ANTYAI_ASK, {}], [EXTRA_EV.PHOTO_SENT, {}]]);
  assert.deepEqual(s.notices.map((n) => n.kind), ['photo', 'antyai', 'link']);
  assert.equal(s.notices[1].title, 'Mama pyta o reklamę'); // bez rodzaju: ogólnie o reklamie
  assert.equal(s.notices[1].text, 'Czy reklama jest prawdziwa?');
  const film = run([[EXTRA_EV.ANTYAI_ASK, { kind: 'film-fb' }]]).notices[0];
  assert.deepEqual([film.title, film.text], ['Mama pyta o film', 'Czy film na Facebooku jest prawdziwy?']);
});

test('odmiana liczników tygodnia: 1, 2–4, 5+, 12–14, 22', () => {
  const forms = FAMILY_COPY.weekHelper;
  assert.deepEqual([1, 2, 4, 5, 6, 11, 12, 14, 21, 22, 25, 47, 102, 112].map((n) => `${n} ${plural(n, forms)}`), [
    '1 pytanie do Pomocnika', '2 pytania do Pomocnika', '4 pytania do Pomocnika', '5 pytań do Pomocnika',
    '6 pytań do Pomocnika', '11 pytań do Pomocnika', '12 pytań do Pomocnika', '14 pytań do Pomocnika',
    '21 pytań do Pomocnika', '22 pytania do Pomocnika', '25 pytań do Pomocnika', '47 pytań do Pomocnika',
    '102 pytania do Pomocnika', '112 pytań do Pomocnika',
  ]);
  assert.equal(plural(47, FAMILY_COPY.weekChecked), 'sprawdzonych wiadomości');
  assert.equal(plural(3, FAMILY_COPY.weekStopped), 'zatrzymane oszustwa');
  assert.equal(plural(0, FAMILY_COPY.weekStopped), 'zatrzymanych oszustw');
});

// Podgląd zdalnej pomocy (rodzina/ekran.html) pokazuje ekran seniorki jej stylami: bez któregoś arkusza (np. feed.css)
// ekran mamy u Anny się rozsypuje.
test('podgląd zdalnej pomocy ma te same arkusze stylów co aplikacja seniorki, w tej samej kolejności', () => {
  const sheets = (path) => [...readFileSync(new URL(path, import.meta.url), 'utf8')
    .matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(sheets('../../rodzina/ekran.html'), sheets('../../senior/index.html'));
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
