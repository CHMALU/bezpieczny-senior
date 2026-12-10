import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EV } from '../../shared/bus.js';
import { SCAM_SMS } from '../../shared/data.js';
import {
  STEPS, STEP_LABELS, initialState, stateForStep, stepOf, anchorStep, nextStep, prevStep, reduce, eventsForTransition,
  makeEvent, navBackAction, SCAN_MS, CHECK_STEP_MS, AUTO_SMS_DELAY_MS, LONG_PRESS_MS,
} from '../../shared/scenario.js';

const SCAM_THREAD = '#/thread/scam-inpost';
// Ekran aplikacji przed SMS-em (nie jest krokiem: krok „Ekran aplikacji” to koniec scenariusza).
const HOME_BEFORE_SMS = { ...initialState(), route: '#/home' };

// --- Testy z planu ---

test('stateForStep zgodny z tabelą i stepOf odwraca', () => {
  for (const s of STEPS) assert.equal(stepOf(stateForStep(s)), s);
  assert.deepEqual(stateForStep('sms'), { ...initialState(), route: '#/launcher', sms: 'unread', banner: true });
});

test('kolejność kroków', () => {
  assert.equal(nextStep('launcher'), 'sms'); assert.equal(nextStep('reported'), 'home'); assert.equal(nextStep('home'), null);
  assert.equal(prevStep('launcher'), null);
});

test('SMS przychodzi na pulpicie; na końcu ekran aplikacji po zatrzymanym oszustwie', () => {
  assert.deepEqual(STEPS, ['launcher', 'sms', 'inbox', 'thread', 'blocked', 'call', 'reported', 'home']);
  assert.equal(STEP_LABELS.home, 'Ekran aplikacji');
  assert.equal(STEP_LABELS.sms, 'SMS przychodzi');
  assert.equal(stateForStep('sms').route, '#/launcher');
  assert.equal(stateForStep('sms').banner, true);
  assert.equal(stateForStep('home').route, '#/home');
  assert.equal(stateForStep('home').sms, 'deleted');
  assert.equal(stateForStep('home').finished, true);
  // Para trasa + stan SMS-a jednoznaczna dla każdego kroku.
  const keys = STEPS.map((step) => `${stateForStep(step).route} ${stateForStep(step).sms}`);
  assert.equal(new Set(keys).size, STEPS.length);
});

test('drugi SMS nie przychodzi', () => {
  const once = reduce(stateForStep('launcher'), { type: 'receiveSms' });
  assert.deepEqual(reduce(once, { type: 'receiveSms' }), once);
});

test('usunięta wiadomość nie otwiera się ponownie', () => {
  const s = reduce(stateForStep('reported'), { type: 'open', route: '#/thread/scam-inpost' });
  assert.equal(s.route, '#/inbox');
});

test('połączenie z blokady wraca do rozmowy', () => {
  const s = reduce(reduce(stateForStep('blocked'), { type: 'call' }), { type: 'hangUp' });
  assert.equal(s.route, '#/thread/scam-inpost'); assert.equal(s.finished, true);
});

test('zdarzenia przejść', () => {
  assert.deepEqual(eventsForTransition(stateForStep('launcher'), stateForStep('call')), [EV.SMS_SUSPICIOUS, EV.CALL_STARTED]);
  assert.deepEqual(eventsForTransition(stateForStep('call'), stateForStep('reported')), [EV.SMS_REPORTED]);
});

test('zdarzenie nie niesie treści SMS-a ani numeru', () => {
  const json = JSON.stringify(makeEvent(EV.SMS_SUSPICIOUS));
  for (const bad of [SCAM_SMS.text, SCAM_SMS.link, '7700']) assert.ok(!json.includes(bad));
  assert.equal(JSON.parse(json).openedLink, false);
});

// --- Kroki ---

test('stan początkowy: pulpit, bez SMS-a', () => {
  assert.deepEqual(initialState(), {
    route: '#/launcher', sms: 'none', banner: false, toast: null, finished: false, returnTo: null,
    guide: null, photoSent: null, guideHint: false,
  });
});

test('tabela kroków: wszystkie pola', () => {
  const base = initialState();
  const table = {
    launcher: base,
    sms: { ...base, route: '#/launcher', sms: 'unread', banner: true },
    inbox: { ...base, route: '#/inbox', sms: 'unread' },
    thread: { ...base, route: SCAM_THREAD, sms: 'read' },
    blocked: { ...base, route: '#/blocked', sms: 'read', returnTo: SCAM_THREAD },
    call: { ...base, route: '#/call', sms: 'read', returnTo: SCAM_THREAD },
    reported: { ...base, route: '#/inbox', sms: 'deleted', toast: 'reported', finished: true },
    home: { ...base, route: '#/home', sms: 'deleted', finished: true },
  };
  assert.deepEqual(Object.keys(table), STEPS);
  for (const step of STEPS) assert.deepEqual(stateForStep(step), table[step], step);
  assert.deepEqual(Object.keys(STEP_LABELS), STEPS);
});

test('stateForStep daje za każdym razem nowy obiekt i odrzuca nieznany krok', () => {
  const first = stateForStep('call');
  first.route = '#/home';
  assert.equal(stateForStep('call').route, '#/call');
  assert.throws(() => stateForStep('helper'), RangeError);
});

test('nextStep i prevStep na całej ścieżce', () => {
  STEPS.forEach((step, i) => {
    assert.equal(nextStep(step), STEPS[i + 1] ?? null, step);
    assert.equal(prevStep(step), STEPS[i - 1] ?? null, step);
  });
  for (const odd of ['helper', null, undefined]) {
    assert.equal(nextStep(odd), null);
    assert.equal(prevStep(odd), null);
  }
});

test('stepOf rozpoznaje krok po trasie i stanie SMS-a, poza tabelą daje null', () => {
  const afterHangUp = { ...stateForStep('thread'), finished: true };
  const toastGone = { ...stateForStep('reported'), toast: null };
  const smsNotYetOpened = { ...stateForStep('sms'), banner: false };
  assert.equal(stepOf(afterHangUp), 'thread');
  assert.equal(stepOf(toastGone), 'reported');
  assert.equal(stepOf(smsNotYetOpened), 'sms');
  assert.equal(stepOf({ ...initialState(), route: '#/helper' }), null);
  assert.equal(stepOf({ ...stateForStep('inbox'), route: '#/thread/anna' }), null);
  assert.equal(stepOf({ ...initialState(), route: '#/home', sms: 'read' }), null);
  assert.equal(stepOf(HOME_BEFORE_SMS), null, 'ekran aplikacji przed SMS-em nie jest krokiem');
  assert.equal(stepOf({ ...initialState(), route: '#/launcher', sms: 'read' }), null);
  assert.equal(stepOf({ ...stateForStep('home'), toast: null, finished: false }), 'home');
  assert.equal(stepOf(reduce(HOME_BEFORE_SMS, { type: 'call' })), null);
});

test('anchorStep: krok z tabeli, a poza nią krok według trasy', () => {
  for (const step of STEPS) assert.equal(anchorStep(stateForStep(step)), step, step);
  const at = (route, extra = {}) => ({ ...initialState(), route, ...extra });
  // Pulpit, ekran aplikacji i Pomocnik według stanu SMS-a: przed nim pulpit, nieprzeczytany „SMS przychodzi”,
  // przeczytany ostrzeżenie w rozmowie, po usunięciu pulpit → zgłoszenie, aplikacja → „Ekran aplikacji”.
  const cases = [
    [at('#/launcher'), 'launcher'],
    [at('#/launcher', { sms: 'unread' }), 'sms'],
    [at('#/launcher', { sms: 'unread', banner: true }), 'sms'],
    [at('#/launcher', { sms: 'read' }), 'thread'],
    [at('#/launcher', { sms: 'deleted' }), 'reported'],
    [at('#/home'), 'launcher'],
    [at('#/home', { sms: 'unread', banner: true }), 'sms'],
    [at('#/home', { sms: 'unread' }), 'sms'],
    [at('#/home', { sms: 'read' }), 'thread'],
    [at('#/home', { sms: 'deleted' }), 'home'],
    [at('#/helper'), 'launcher'],
    [at('#/helper', { sms: 'unread', banner: true }), 'sms'],
    [at('#/helper', { sms: 'read' }), 'thread'],
    [at('#/helper', { sms: 'deleted' }), 'home'],
    [at('#/start'), 'launcher'],
    [at('#/inbox'), 'inbox'],
    [at('#/inbox', { sms: 'read' }), 'inbox'],
    [at('#/inbox', { sms: 'deleted' }), 'reported'],
    [at('#/thread/anna'), 'thread'],
    [at('#/thread/przychodnia', { sms: 'deleted' }), 'thread'],
    [at('#/blocked'), 'blocked'],
    [at('#/call'), 'call'],
    [at('#/call', { sms: 'deleted' }), 'call'],
    [at('#/nieznana'), null],
  ];
  for (const [state, step] of cases) assert.equal(anchorStep(state), step, `${state.route} ${state.sms}`);
});

test('Dalej i Wstecz od kroku kotwicy: z Pomocnika i aplikacji przed SMS-em dalej jest SMS, z końca nie ma dalej', () => {
  assert.equal(nextStep(anchorStep({ ...initialState(), route: '#/helper' })), 'sms');
  assert.equal(prevStep(anchorStep({ ...initialState(), route: '#/helper' })), null);
  assert.equal(nextStep(anchorStep(HOME_BEFORE_SMS)), 'sms');
  assert.equal(nextStep(anchorStep({ ...initialState(), route: '#/inbox', sms: 'deleted' })), 'home');
  assert.equal(nextStep(anchorStep({ ...initialState(), route: '#/launcher', sms: 'deleted' })), 'home');
  assert.equal(nextStep(anchorStep({ ...initialState(), route: '#/launcher', sms: 'read' })), 'blocked');
  assert.equal(nextStep(anchorStep(stateForStep('home'))), null);
  assert.equal(prevStep(anchorStep(stateForStep('home'))), 'reported');
});

// --- Reduktor ---

test('akcje prowadzą przez stany z tabeli', () => {
  const path = [
    [{ type: 'receiveSms' }, stateForStep('sms')],
    [{ type: 'open', route: '#/inbox' }, stateForStep('inbox')],
    [{ type: 'openThread', id: 'scam-inpost' }, stateForStep('thread')],
    [{ type: 'tapLink' }, stateForStep('blocked')],
    [{ type: 'call' }, stateForStep('call')],
    [{ type: 'hangUp' }, { ...stateForStep('thread'), finished: true, returnTo: SCAM_THREAD }],
    [{ type: 'deleteAndReport' }, { ...stateForStep('reported'), returnTo: SCAM_THREAD }],
    [{ type: 'dismissToast' }, { ...stateForStep('reported'), returnTo: SCAM_THREAD, toast: null }],
    [{ type: 'open', route: '#/home' }, { ...stateForStep('home'), returnTo: SCAM_THREAD }],
    [{ type: 'reset' }, initialState()],
  ];
  let state = initialState();
  for (const [action, expected] of path) {
    state = reduce(state, action);
    assert.deepEqual(state, expected, action.type);
  }
});

test('dotknięcie banera otwiera rozmowę oszustwa jako przeczytaną', () => {
  assert.deepEqual(reduce(stateForStep('sms'), { type: 'openThread', id: 'scam-inpost' }), stateForStep('thread'));
});

test('wejście na rozmowę oszustwa przez open działa jak openThread', () => {
  for (const step of ['sms', 'inbox', 'thread', 'reported']) {
    const state = stateForStep(step);
    assert.deepEqual(reduce(state, { type: 'open', route: SCAM_THREAD }),
      reduce(state, { type: 'openThread', id: 'scam-inpost' }), step);
  }
  const s = reduce(stateForStep('sms'), { type: 'open', route: SCAM_THREAD });
  assert.equal(s.sms, 'read');
  assert.equal(s.banner, false);
  assert.equal(stepOf(s), 'thread');
});

test('zwykła rozmowa nie zmienia SMS-a ani banera', () => {
  const s = reduce(stateForStep('sms'), { type: 'openThread', id: 'anna' });
  assert.deepEqual(s, { ...stateForStep('sms'), route: '#/thread/anna' });
});

test('baner chowa się tylko przy wejściu do rozmowy oszustwa lub listy', () => {
  const sms = stateForStep('sms');
  assert.equal(reduce(sms, { type: 'open', route: '#/helper' }).banner, true);
  assert.equal(reduce(sms, { type: 'open', route: '#/thread/anna' }).banner, true);
  assert.equal(reduce(sms, { type: 'open', route: '#/inbox' }).banner, false);
  assert.equal(reduce(sms, { type: 'open', route: SCAM_THREAD }).banner, false);
  assert.equal(reduce(sms, { type: 'open', route: '#/helper' }).route, '#/helper');
});

test('SMS przychodzi przy otwartej liście Wiadomości: bez banera (lista sama go pokazuje), na innych ekranach z banerem', () => {
  const list = { ...initialState(), route: '#/inbox' };
  const onList = reduce(list, { type: 'receiveSms' });
  assert.deepEqual(onList, { ...list, sms: 'unread', banner: false });
  assert.equal(stepOf(onList), 'inbox');
  assert.deepEqual(eventsForTransition(list, onList), [EV.SMS_SUSPICIOUS]);
  for (const route of ['#/launcher', '#/home', '#/helper', '#/thread/anna', '#/call']) {
    assert.equal(reduce({ ...initialState(), route }, { type: 'receiveSms' }).banner, true, route);
  }
});

test('rozmowa oszustwa przed przyjściem SMS-a (np. stary wpis historii po resecie) prowadzi na listę', () => {
  for (const before of [stateForStep('launcher'), HOME_BEFORE_SMS]) {
    for (const action of [{ type: 'open', route: SCAM_THREAD }, { type: 'openThread', id: 'scam-inpost' }]) {
      const s = reduce(before, action);
      assert.deepEqual(s, { ...before, route: '#/inbox' }, `${before.route} + ${action.type}`);
      assert.deepEqual(eventsForTransition(before, s), [], 'bez zdarzenia o podejrzanym SMS-ie');
    }
  }
});

test('usunięta wiadomość nie otwiera się też przez openThread', () => {
  const s = reduce(stateForStep('reported'), { type: 'openThread', id: 'scam-inpost' });
  assert.equal(s.route, '#/inbox');
  assert.equal(s.sms, 'deleted');
});

test('drugi SMS nie przychodzi także po przeczytaniu i usunięciu', () => {
  for (const step of ['sms', 'inbox', 'thread', 'reported']) {
    assert.deepEqual(reduce(stateForStep(step), { type: 'receiveSms' }), stateForStep(step), step);
  }
});

test('link w rozmowie prowadzi do blokady z powrotem do rozmowy', () => {
  assert.deepEqual(reduce(stateForStep('thread'), { type: 'tapLink' }), stateForStep('blocked'));
});

test('połączenie wraca tam, skąd dzwoniono', () => {
  const fromHome = reduce(HOME_BEFORE_SMS, { type: 'call' });
  assert.equal(fromHome.route, '#/call');
  assert.equal(fromHome.returnTo, '#/home');
  const back = reduce(fromHome, { type: 'hangUp' });
  assert.equal(back.route, '#/home');
  assert.equal(back.finished, false, 'bez SMS-a scenariusz się nie kończy');

  const fromThread = reduce(stateForStep('thread'), { type: 'call' });
  assert.equal(fromThread.returnTo, SCAM_THREAD);
  assert.equal(reduce(fromThread, { type: 'hangUp' }).route, SCAM_THREAD);

  const afterReport = reduce(reduce(stateForStep('reported'), { type: 'call' }), { type: 'hangUp' });
  assert.equal(afterReport.route, '#/inbox');
  assert.equal(afterReport.finished, true);
});

test('wyjście z połączenia inną drogą niż „Rozłącz” (Wstecz, adres) też kończy scenariusz po ostrzeżeniu', () => {
  for (const route of [SCAM_THREAD, '#/home', '#/inbox', '#/launcher']) {
    const left = reduce(stateForStep('call'), { type: 'open', route });
    assert.equal(left.finished, true, route);
  }
  // Bez przeczytanego ostrzeżenia nie: połączenie przed SMS-em i przy nieprzeczytanym SMS-ie.
  const beforeSms = reduce(HOME_BEFORE_SMS, { type: 'call' });
  assert.equal(reduce(beforeSms, { type: 'open', route: '#/home' }).finished, false);
  const unread = reduce(stateForStep('sms'), { type: 'call' });
  assert.equal(reduce(unread, { type: 'open', route: '#/home' }).finished, false);
  assert.equal(reduce(unread, { type: 'hangUp' }).finished, false);
  assert.equal(reduce(unread, { type: 'hangUp' }).route, '#/launcher', 'z pulpitu z banerem na pulpit');
  // Wejście na inne ekrany poza połączeniem nie kończy scenariusza.
  assert.equal(reduce(stateForStep('blocked'), { type: 'open', route: SCAM_THREAD }).finished, false);
  assert.equal(reduce(stateForStep('thread'), { type: 'open', route: '#/home' }).finished, false);
});

test('powtórne „Zadzwoń” i „Rozłącz” poza połączeniem nic nie zmieniają', () => {
  const call = stateForStep('call');
  assert.deepEqual(reduce(call, { type: 'call' }), call);
  const thread = stateForStep('thread');
  assert.deepEqual(reduce(thread, { type: 'hangUp' }), thread);
});

test('usuń i zgłoś: lista z komunikatem, scenariusz skończony', () => {
  assert.deepEqual(reduce(stateForStep('thread'), { type: 'deleteAndReport' }), stateForStep('reported'));
  assert.equal(reduce(stateForStep('sms'), { type: 'deleteAndReport' }).banner, false, 'baner usuniętej wiadomości znika');
  assert.equal(reduce(stateForStep('reported'), { type: 'dismissToast' }).toast, null);
});

test('reset wraca do stanu początkowego, nieznana akcja nic nie zmienia', () => {
  for (const step of STEPS) assert.deepEqual(reduce(stateForStep(step), { type: 'reset' }), initialState(), step);
  assert.deepEqual(reduce(stateForStep('call'), { type: 'nope' }), stateForStep('call'));
});

test('reduktor zwraca nowy obiekt i nie zmienia stanu wejściowego', () => {
  const actions = [
    { type: 'open', route: '#/inbox' }, { type: 'open', route: SCAM_THREAD }, { type: 'receiveSms' },
    { type: 'openThread', id: 'scam-inpost' }, { type: 'openThread', id: 'anna' }, { type: 'tapLink' },
    { type: 'call' }, { type: 'hangUp' }, { type: 'deleteAndReport' }, { type: 'dismissToast' }, { type: 'reset' },
    { type: 'nope' },
  ];
  for (const step of STEPS) {
    for (const action of actions) {
      const state = Object.freeze(stateForStep(step));
      assert.notEqual(reduce(state, action), state, `${step} + ${action.type}`);
    }
  }
});

// --- Systemowe Wstecz (pasek nawigacji) ---

test('systemowe Wstecz: jawna mapa ekranów (pulpit nic, aplikacja i lista → pulpit, Pomocnik → ekran główny…)', () => {
  const at = (step, route) => ({ ...stateForStep(step), route });
  const cases = [
    [stateForStep('launcher'), null],
    [stateForStep('sms'), null],
    [stateForStep('home'), { type: 'open', route: '#/launcher' }],
    [HOME_BEFORE_SMS, { type: 'open', route: '#/launcher' }],
    [at('sms', '#/home'), { type: 'open', route: '#/launcher' }],
    [stateForStep('inbox'), { type: 'open', route: '#/launcher' }],
    [stateForStep('reported'), { type: 'open', route: '#/launcher' }],
    [at('home', '#/helper'), { type: 'open', route: '#/home' }],
    [stateForStep('thread'), { type: 'open', route: '#/inbox' }],
    [at('inbox', '#/thread/anna'), { type: 'open', route: '#/inbox' }],
    [stateForStep('blocked'), { type: 'open', route: SCAM_THREAD }],
    [{ ...stateForStep('blocked'), returnTo: null }, { type: 'open', route: SCAM_THREAD }],
    [stateForStep('call'), { type: 'hangUp' }],
    [at('home', '#/start'), null],
    [at('home', '#/nieznana'), null],
  ];
  for (const [state, action] of cases) assert.deepEqual(navBackAction(state), action, `${state.route} ${state.sms}`);
});

test('systemowe Wstecz z połączenia działa jak „Rozłącz”: powrót, skąd dzwoniono, koniec rundy po ostrzeżeniu', () => {
  const back = (state) => reduce(state, navBackAction(state));
  const fromThread = back(stateForStep('call'));
  assert.equal(fromThread.route, SCAM_THREAD);
  assert.equal(fromThread.finished, true);
  const fromHome = back(reduce(HOME_BEFORE_SMS, { type: 'call' }));
  assert.equal(fromHome.route, '#/home');
  assert.equal(fromHome.finished, false);
  assert.equal(back(stateForStep('blocked')).route, SCAM_THREAD);
});

// --- Zdarzenia ---

test('zdarzenia kolejnych kroków', () => {
  const expected = {
    sms: [EV.SMS_SUSPICIOUS], inbox: [], thread: [], blocked: [EV.LINK_BLOCKED],
    call: [EV.CALL_STARTED], reported: [EV.SMS_REPORTED], home: [],
  };
  for (const [step, events] of Object.entries(expected)) {
    assert.deepEqual(eventsForTransition(stateForStep(prevStep(step)), stateForStep(step)), events, step);
  }
});

test('bez zmiany kroku i przy resecie nie ma zdarzeń', () => {
  for (const step of STEPS) assert.deepEqual(eventsForTransition(stateForStep(step), stateForStep(step)), [], step);
  assert.deepEqual(eventsForTransition(stateForStep('reported'), initialState()), []);
});

test('makeEvent: typ, rodzaj oszustwa, czas ISO i dodatkowe pola', () => {
  const event = makeEvent(EV.CALL_STARTED, { afterScam: true });
  assert.equal(event.type, EV.CALL_STARTED);
  assert.equal(event.scamType, 'doplata-do-paczki');
  assert.equal(event.openedLink, false);
  assert.equal(event.afterScam, true);
  assert.equal(new Date(event.at).toISOString(), event.at);
});

test('stałe czasu pokazu sprawdzania: baner SCAN_MS, jedno sprawdzenie w karcie CHECK_STEP_MS', () => {
  assert.equal(SCAN_MS, 1000);
  assert.equal(CHECK_STEP_MS, 600);
});

test('tryb samodzielny: SMS 5 s po wejściu na pulpit, ukryty reset po 2 s przytrzymania zegara', () => {
  assert.equal(AUTO_SMS_DELAY_MS, 5000);
  assert.equal(LONG_PRESS_MS, 2000);
});
