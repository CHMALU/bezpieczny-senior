// Pomocnik („Jak wysłać zdjęcie Annie?”): tabela kroków, reduktor prowadzenia, głos, zdarzenia, ekrany i warstwa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EV } from '../../shared/bus.js';
import { COPY, GUIDE_PHOTO, PHOTOS } from '../../shared/data.js';
import {
  HELPER_STEPS, HELPER_STEP_LABELS, STEPS, GUIDE, GUIDE_STEPS, initialState, reduce, stateForStep, stateForHelperStep,
  stateForAnyStep, helperStepOf, stepOf, exactStep, anchorStep, nextStep, prevStep, navBackAction, guideShown,
  helperBusy, guideSpeech, eventsForTransition, makeEvent, photoRoute,
} from '../../shared/scenario.js';
import * as helper from '../../senior/screens/helper.js';
import * as gallery from '../../senior/screens/gallery.js';
import * as thread from '../../senior/screens/thread.js';
import * as inbox from '../../senior/screens/inbox.js';
import * as launcher from '../../senior/screens/launcher.js';
import { renderGuide } from '../../senior/parts/guide.js';

const ANNA = '#/thread/anna';
const PREVIEW = photoRoute(GUIDE_PHOTO);

test('tabela kroków Pomocnika: etykiety z COPY, stateForHelperStep i helperStepOf odwraca', () => {
  assert.deepEqual(HELPER_STEPS, ['help-app', 'help-ask', 'help-messages', 'help-anna', 'help-add', 'help-gallery',
    'help-send', 'help-sent']);
  assert.deepEqual(Object.keys(HELPER_STEP_LABELS), HELPER_STEPS);
  assert.deepEqual(Object.values(HELPER_STEP_LABELS), ['Ekran aplikacji', 'Pomocnik: pytanie', 'Krok 1: Wiadomości',
    'Krok 2: rozmowa z Anną', 'Krok 3: Dodaj zdjęcie', 'Krok 4: galeria', 'Krok 5: Wyślij', 'Zdjęcie wysłane']);
  for (const step of HELPER_STEPS) {
    assert.equal(helperStepOf(stateForHelperStep(step)), step, step);
    assert.equal(anchorStep(stateForHelperStep(step)), step, step);
    assert.equal(stepOf(stateForHelperStep(step)), null, `${step}: nie jest krokiem SMS`);
    assert.equal(exactStep(stateForHelperStep(step)), step, step);
    assert.equal(stateForHelperStep(step).sms, 'none');
  }
  assert.deepEqual(stateForHelperStep('help-messages'), { ...initialState(), route: '#/launcher', guide: 'messages' });
  assert.deepEqual(stateForHelperStep('help-sent'), { ...initialState(), route: ANNA, guide: 'done', photoSent: 'kwiaty' });
  assert.throws(() => stateForHelperStep('sms'), RangeError);
  // Klucze kroków obu scenariuszy są rozłączne (panel rozpoznaje scenariusz po kroku).
  assert.deepEqual(HELPER_STEPS.filter((s) => STEPS.includes(s)), []);
});

test('następny i poprzedni krok w obrębie scenariusza, bez przejścia do drugiego', () => {
  HELPER_STEPS.forEach((step, i) => {
    assert.equal(nextStep(step), HELPER_STEPS[i + 1] ?? null, step);
    assert.equal(prevStep(step), HELPER_STEPS[i - 1] ?? null, step);
  });
  assert.equal(nextStep('home'), null);
  assert.equal(prevStep('help-app'), null);
  assert.deepEqual(stateForAnyStep('help-gallery'), stateForHelperStep('help-gallery'));
  assert.deepEqual(stateForAnyStep('sms'), stateForStep('sms'));
  for (const odd of ['nieznany', 'constructor', null, undefined]) assert.equal(stateForAnyStep(odd), null);
});

test('kotwica: ekrany tylko Pomocnika i rozmowa w toku; bez Pomocnika jak dotąd (SMS)', () => {
  const at = (route, extra = {}) => ({ ...initialState(), route, ...extra });
  assert.equal(anchorStep(at('#/gallery')), 'help-gallery');
  assert.equal(anchorStep(at(photoRoute('kot'))), 'help-send');
  assert.equal(anchorStep(at(ANNA, { photoSent: 'kwiaty' })), 'help-sent');
  assert.equal(anchorStep(at('#/helper', { guide: 'start' })), 'help-ask');
  assert.equal(anchorStep(at('#/helper', { guide: 'listening' })), 'help-ask');
  assert.equal(anchorStep(at('#/helper')), 'launcher'); // wejście prosto z adresu: kotwica scenariusza SMS
  assert.equal(anchorStep(at('#/home')), 'launcher');
  assert.equal(anchorStep(at(ANNA)), 'thread');
});

test('rozmowa: wejście do Pomocnika, mikrofon („Słucham…”), pytanie, „Zaczynamy” → pulpit, krok 1', () => {
  let s = reduce({ ...initialState(), route: '#/home' }, { type: 'open', route: '#/helper' });
  assert.equal(s.guide, 'start');
  s = reduce(s, { type: 'listen' });
  assert.equal(s.guide, 'listening');
  assert.equal(guideSpeech(s), null);
  s = reduce(s, { type: 'ask' });
  assert.equal(s.guide, 'asked');
  assert.equal(helperStepOf(s), 'help-ask');
  assert.equal(guideSpeech(s), COPY.helperAnswer);
  s = reduce(s, { type: 'startGuide' });
  assert.equal(s.route, '#/launcher');
  assert.equal(s.guide, 'messages');
  assert.equal(guideShown(s), true);
  // Podpowiedź pomija „Słucham…”; „Zaczynamy” bez pytania nic nie robi.
  const hint = reduce(stateForHelperStep('help-app'), { type: 'open', route: '#/helper' });
  assert.equal(reduce(hint, { type: 'ask' }).guide, 'asked');
  assert.deepEqual(reduce(hint, { type: 'startGuide' }), hint);
  // Mikrofon i pytanie tylko w Pomocniku.
  assert.deepEqual(reduce(stateForStep('inbox'), { type: 'listen' }), stateForStep('inbox'));
});

// Dotknięcie celu = zwykła akcja ekranu (open, openThread, sendPhoto).
const TAP_TARGET = {
  messages: { type: 'open', route: '#/inbox' },
  anna: { type: 'openThread', id: 'anna' },
  add: { type: 'open', route: '#/gallery' },
  gallery: { type: 'open', route: PREVIEW },
  send: { type: 'sendPhoto' },
};

test('każdy cel przesuwa prowadzenie o krok; na końcu rozmowa z Anną z wysłanym zdjęciem', () => {
  let s = stateForHelperStep('help-messages');
  const seen = [];
  for (const key of GUIDE_STEPS) {
    assert.equal(s.guide, key);
    assert.equal(s.route, GUIDE[key].route);
    assert.equal(guideSpeech(s), COPY.guideSteps[key]);
    s = reduce(s, TAP_TARGET[key]);
    seen.push(anchorStep(s));
  }
  assert.deepEqual(seen, ['help-anna', 'help-add', 'help-gallery', 'help-send', 'help-sent']);
  assert.equal(s.route, ANNA);
  assert.equal(s.guide, 'done');
  assert.equal(s.photoSent, GUIDE_PHOTO);
  assert.equal(guideSpeech(s), COPY.guideDone);
  s = reduce(s, { type: 'endGuide' });
  assert.equal(s.guide, null);
  assert.equal(s.route, ANNA); // warstwa znika, rozmowa zostaje
  assert.equal(anchorStep(s), 'help-sent');
  assert.equal(guideShown(s), false);
});

test('dotknięcie obok celu: podpowiedź, krok bez zmian; przejście dalej chowa podpowiedź', () => {
  for (const step of ['help-messages', 'help-anna', 'help-add', 'help-gallery', 'help-send']) {
    const s = stateForHelperStep(step);
    const missed = reduce(s, { type: 'guideMiss' });
    assert.deepEqual(missed, { ...s, guideHint: true }, step);
    assert.equal(helperStepOf(missed), step);
    assert.equal(reduce(missed, TAP_TARGET[s.guide]).guideHint, false);
  }
  // Bez celu (koniec) i bez prowadzenia podpowiedzi nie ma.
  assert.equal(reduce(stateForHelperStep('help-sent'), { type: 'guideMiss' }).guideHint, false);
  assert.equal(reduce(stateForStep('inbox'), { type: 'guideMiss' }).guideHint, false);
  // Inne zdjęcie w galerii kończy prowadzenie (warstwa i tak przepuszcza tylko cel).
  assert.equal(reduce(stateForHelperStep('help-gallery'), { type: 'open', route: photoRoute('kot') }).guide, null);
});

test('„Zakończ pomoc” i nawigacja (Ekran główny, Wstecz) kończą prowadzenie', () => {
  for (const step of ['help-messages', 'help-anna', 'help-add', 'help-gallery', 'help-send', 'help-sent']) {
    const s = stateForHelperStep(step);
    const ended = reduce(s, { type: 'endGuide' });
    assert.equal(ended.guide, null, step);
    assert.equal(ended.route, s.route, step);
    if (s.route !== '#/launcher') assert.equal(reduce(s, { type: 'open', route: '#/launcher' }).guide, null, step);
    const back = navBackAction(s);
    if (back) assert.equal(reduce(s, back).guide, null, `${step}: Wstecz`);
  }
  // Wstecz z rozmowy z Pomocnikiem: ekran aplikacji, rozmowa od początku; inna trasa ją kończy.
  const asked = stateForHelperStep('help-ask');
  assert.equal(reduce(asked, navBackAction(asked)).guide, 'start');
  assert.equal(reduce(asked, { type: 'open', route: '#/launcher' }).guide, null);
  assert.equal(reduce(stateForHelperStep('help-app'), { type: 'open', route: '#/inbox' }).guide, null);
});

test('systemowe Wstecz: podgląd → galeria → rozmowa z Anną', () => {
  assert.deepEqual(navBackAction({ ...initialState(), route: PREVIEW }), { type: 'open', route: '#/gallery' });
  assert.deepEqual(navBackAction({ ...initialState(), route: '#/gallery' }), { type: 'open', route: ANNA });
});

test('automatyczny SMS nie przychodzi w trakcie Pomocnika, przychodzi przed nim i po nim', () => {
  for (const step of ['help-ask', 'help-messages', 'help-anna', 'help-add', 'help-gallery', 'help-send', 'help-sent']) {
    const s = stateForHelperStep(step);
    assert.equal(helperBusy(s), true, step);
    assert.deepEqual(reduce(s, { type: 'receiveSms' }), s, step);
  }
  assert.equal(helperBusy(stateForHelperStep('help-app')), false);
  assert.equal(reduce(stateForHelperStep('help-app'), { type: 'receiveSms' }).sms, 'unread');
  const after = reduce(stateForHelperStep('help-sent'), { type: 'endGuide' });
  assert.equal(helperBusy(after), false);
  assert.equal(reduce(after, { type: 'receiveSms' }).sms, 'unread');
});

test('wysłanie zdjęcia: zdarzenie bez zdjęcia; ręcznie (bez Pomocnika) też działa', () => {
  const send = stateForHelperStep('help-send');
  const sent = reduce(send, { type: 'sendPhoto' });
  assert.deepEqual(eventsForTransition(send, sent), [EV.PHOTO_SENT]);
  assert.deepEqual(Object.keys(makeEvent(EV.PHOTO_SENT)), ['type', 'at']);
  const manual = reduce({ ...initialState(), route: photoRoute('kot') }, { type: 'sendPhoto' });
  assert.equal(manual.route, ANNA);
  assert.equal(manual.photoSent, 'kot');
  assert.equal(manual.guide, null);
  assert.deepEqual(reduce(stateForStep('inbox'), { type: 'sendPhoto' }), stateForStep('inbox'));
});

test('reset czyści Pomocnika i wysłane zdjęcie', () => {
  assert.deepEqual(reduce(stateForHelperStep('help-sent'), { type: 'reset' }), initialState());
});

const env = { now: new Date(2026, 11, 10, 10, 0), voiceAvailable: true };

test('ekran Pomocnika: znaczek AI i zdanie o AI na każdym etapie; mikrofon i podpowiedź, „Słucham…”, odpowiedź', () => {
  const at = (guide) => helper.render({ ...initialState(), route: '#/helper', guide }, env);
  for (const guide of [null, 'start', 'listening', 'asked']) {
    const html = at(guide);
    assert.match(html, /class="ai-badge">AI</);
    assert.ok(html.includes(COPY.helperIntro), String(guide));
    assert.doesNotMatch(html, /<input|<form|href=/);
  }
  assert.ok(at('start').includes('data-action="listen"') && at('start').includes(COPY.btnListen));
  assert.ok(at('start').includes('data-action="ask"') && at('start').includes(COPY.helperQuestion));
  assert.ok(at('listening').includes(COPY.helperListening));
  assert.ok(at('asked').includes(COPY.helperAnswer) && at('asked').includes('data-action="start-guide"'));
});

test('cele prowadzenia na ekranach: ikona Wiadomości, rozmowa z Anną, „Dodaj zdjęcie”, zdjęcie, „Wyślij”', () => {
  const s = initialState();
  const html = {
    messages: launcher.render(s, env),
    anna: inbox.render({ ...s, route: '#/inbox' }),
    add: thread.render({ ...s, route: ANNA }, env),
    gallery: gallery.render({ ...s, route: '#/gallery' }),
    send: gallery.render({ ...s, route: PREVIEW }),
  };
  for (const key of GUIDE_STEPS) {
    assert.ok(html[key].includes(`data-guide-target="${GUIDE[key].target}"`), key);
  }
  // Galeria: wszystkie zdjęcia z podpisami; „Dodaj zdjęcie” tylko u Anny; wysłane zdjęcie w dymku.
  for (const { id, label } of PHOTOS) assert.ok(html.gallery.includes(`data-id="${id}"`) && html.gallery.includes(label));
  assert.ok(!thread.render({ ...s, route: '#/thread/przychodnia' }, env).includes('add-photo'));
  const sent = thread.render({ ...s, route: ANNA, photoSent: 'kwiaty' }, env);
  assert.match(sent, /data-sent-photo/);
  assert.match(sent, /role="img" aria-label="Zdjęcie: Kwiaty z działki"/);
  assert.ok(inbox.render({ ...s, route: '#/inbox', photoSent: 'kwiaty' }).includes(COPY.photoPreview));
});

test('warstwa prowadzenia: „Krok N z 5”, polecenie, 🔊 tylko z głosem, podpowiedź, „Zakończ pomoc”; koniec', () => {
  GUIDE_STEPS.forEach((key, i) => {
    const s = stateForHelperStep(HELPER_STEPS[i + 2]);
    const html = renderGuide(s, env);
    assert.ok(html.includes(COPY.guideCount(i + 1, 5)), key);
    assert.ok(html.includes(COPY.guideSteps[key]), key);
    assert.ok(html.includes(`data-guide-for="${GUIDE[key].target}"`), key);
    assert.ok(html.includes('data-action="guide-speak"') && html.includes(COPY.btnEndGuide), key);
    assert.ok(!html.includes(COPY.guideMiss));
    assert.ok(renderGuide({ ...s, guideHint: true }, env).includes(COPY.guideMiss));
    assert.ok(!renderGuide(s, { ...env, voiceAvailable: false }).includes('guide-speak'));
  });
  const done = renderGuide(stateForHelperStep('help-sent'), env);
  assert.ok(done.includes(COPY.guideDone) && done.includes(COPY.btnFinish) && !done.includes('data-guide-ring'));
  assert.equal(renderGuide(initialState(), env), '');
  assert.equal(renderGuide(stateForHelperStep('help-ask'), env), '');
  assert.equal(COPY.guideCount(3, 5), 'Krok 3 z 5');
});
