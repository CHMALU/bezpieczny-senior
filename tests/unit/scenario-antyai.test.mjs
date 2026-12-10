// Scenariusz Trybu Anty-AI (shared/scenario-antyai.js): kroki, reduktor, kotwica, Wstecz i zdarzenie dla rodziny.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as base from '../../shared/scenario.js';
import {
  AI_STEPS, AI_STEP_LABELS, AI_SETTINGS, AI_INITIAL, FEED_ROUTE, STEPS, initialState, stateForStep, stepOf, anchorStep,
  nextStep, prevStep, reduce, navBackAction, eventsForTransition, makeEvent, aiWarningShown,
} from '../../shared/scenario-antyai.js';
import { EV } from '../../shared/bus.js';
import { keyToCommand, AI_START_STEP } from '../../shared/keys.js';
import { FEED } from '../../shared/data-antyai.js';
import { initialFamilyState, familyReduce } from '../../rodzina/state.js';

test('kroki: SMS bez zmian, potem kroki Anty-AI z etykietami; klawisz 3 startuje pierwszy', () => {
  assert.deepEqual(STEPS, [...base.STEPS, ...AI_STEPS]);
  assert.deepEqual(AI_STEPS, ['ai-pulpit', 'ai-feed', 'ai-soft', 'ai-video', 'ai-why', 'ai-asked', 'ai-settings']);
  assert.equal(AI_STEPS[0], AI_START_STEP);
  assert.deepEqual(keyToCommand('3'), { type: 'goto', step: AI_START_STEP });
  for (const step of AI_STEPS) assert.ok(AI_STEP_LABELS[step], step);
});

test('stan początkowy i kroki SMS-a mają domyślny Tryb Anty-AI (ostrzegaj)', () => {
  assert.deepEqual(initialState(), { ...base.initialState(), ...AI_INITIAL });
  assert.equal(initialState().aiLevel, 'warn');
  for (const step of base.STEPS) {
    assert.deepEqual(stateForStep(step), { ...base.stateForStep(step), ...AI_INITIAL }, step);
    assert.equal(stepOf(stateForStep(step)), step);
    assert.equal(anchorStep(stateForStep(step)), step);
  }
});

test('każdy krok Anty-AI rozpoznaje sam siebie; Dalej i Wstecz w obrębie scenariusza; tablica przewija się do posta', () => {
  for (const step of AI_STEPS) {
    assert.equal(stepOf(stateForStep(step)), step);
    assert.equal(anchorStep(stateForStep(step)), step);
    assert.equal(stateForStep(step).sms, 'none');
  }
  assert.equal(stateForStep('ai-pulpit').route, '#/launcher');
  assert.equal(stateForStep('ai-soft').feedAt, 'pumpkin');
  assert.equal(stateForStep('ai-video').feedAt, 'ad');
  assert.equal(nextStep('ai-pulpit'), 'ai-feed');
  assert.equal(nextStep(AI_STEPS.at(-1)), null);
  assert.equal(prevStep('ai-pulpit'), null);
  assert.equal(prevStep('ai-feed'), 'ai-pulpit');
  assert.equal(nextStep('call'), 'reported'); // SMS bez zmian
});

test('przebieg: pulpit → tablica → etykieta → film widoczny → Dlaczego? → zapytaj → ustawienia', () => {
  let s = stateForStep('ai-pulpit');
  s = reduce(s, { type: 'open', route: FEED_ROUTE });
  assert.equal(s.feedAt, 'top');
  assert.equal(stepOf(s), 'ai-feed');
  s = reduce(s, { type: 'ai.soft' });
  assert.equal(anchorStep(s), 'ai-soft');
  assert.equal(aiWarningShown(s), false);
  s = reduce(s, { type: 'ai.seen' });
  assert.equal(aiWarningShown(s), true);
  assert.equal(anchorStep(s), 'ai-video');
  s = reduce(s, { type: 'ai.why' });
  assert.equal(anchorStep(s), 'ai-why');
  const asked = reduce(s, { type: 'ai.ask' });
  assert.equal(anchorStep(asked), 'ai-asked');
  assert.deepEqual(eventsForTransition(s, asked), [EV.AI_ASK_FAMILY]);
  assert.deepEqual(eventsForTransition(asked, reduce(asked, { type: 'ai.ask' })), []); // tylko raz
  s = reduce(reduce(asked, { type: 'open', route: '#/home' }), { type: 'open', route: AI_SETTINGS });
  assert.equal(anchorStep(s), 'ai-settings');
  assert.deepEqual(reduce(s, { type: 'ai.level', level: 'zly' }), s); // nieznany poziom nic nie zmienia
});

test('poziomy: Blokuj zasłania film do „Pokaż mimo to”, Wyłączony bez nakładki; „Ukryj reklamę” chowa nakładkę', () => {
  const seen = stateForStep('ai-video');
  const blocked = reduce(seen, { type: 'ai.level', level: 'block' });
  assert.equal(aiWarningShown(blocked), false);
  const revealed = reduce(blocked, { type: 'ai.reveal' });
  assert.equal(aiWarningShown(revealed), true);
  assert.equal(reduce(revealed, { type: 'ai.level', level: 'block' }).aiRevealed, false); // zmiana poziomu znowu zasłania
  assert.equal(aiWarningShown(reduce(seen, { type: 'ai.level', level: 'off' })), false);
  const hidden = reduce(seen, { type: 'ai.hide' });
  assert.equal(hidden.aiHidden, true);
  assert.equal(aiWarningShown(hidden), false);
  assert.equal(reduce(hidden, { type: 'ai.level', level: 'warn' }).aiHidden, false);
});

test('reset czyści też Tryb Anty-AI (poziom wraca do „ostrzegaj”)', () => {
  assert.deepEqual(reduce(reduce(stateForStep('ai-settings'), { type: 'ai.level', level: 'block' }), { type: 'reset' }),
    initialState());
});

test('systemowe Wstecz: z tablicy na pulpit, z ustawień na ekran aplikacji', () => {
  assert.deepEqual(navBackAction(stateForStep('ai-why')), { type: 'open', route: '#/launcher' });
  assert.deepEqual(navBackAction(stateForStep('ai-settings')), { type: 'open', route: '#/home' });
  assert.deepEqual(navBackAction(stateForStep('call')), { type: 'hangUp' });
});

test('zdarzenie „Zapytaj rodzinę”: tylko typ, rodzaj filmu i czas, bez treści; telefon Anny pyta o film', () => {
  const event = makeEvent(EV.AI_ASK_FAMILY);
  assert.equal(EV.AI_ASK_FAMILY, 'antyai.ask-family');
  assert.deepEqual(Object.keys(event).sort(), ['at', 'kind', 'type']);
  assert.equal(event.kind, 'film-fb');
  const json = JSON.stringify(event);
  const { ad } = FEED.posts;
  for (const secret of [ad.domain, ad.author, ad.headline, ad.presenter, 'Wiśniewski']) assert.ok(!json.includes(secret));
  const family = familyReduce(initialFamilyState(), { type: event.type, payload: event });
  assert.equal(family.notices[0].title, 'Mama pyta o film');
  assert.equal(family.notices[0].text, 'Czy film na Facebooku jest prawdziwy?');
  assert.equal(makeEvent(EV.SMS_SUSPICIOUS).scamType, base.makeEvent(EV.SMS_SUSPICIOUS).scamType);
});

test('skok panelu prosto na krok po zapytaniu też wysyła zdarzenie dla rodziny', () => {
  assert.deepEqual(eventsForTransition(initialState(), stateForStep('ai-asked')), [EV.AI_ASK_FAMILY]);
  assert.deepEqual(eventsForTransition(initialState(), stateForStep('ai-why')), []);
});

test('Pomocnik w toku ma pierwszeństwo przed krokami Anty-AI', () => {
  const s = { ...stateForStep('ai-feed'), guide: 'listening', route: '#/helper' };
  assert.ok(!AI_STEPS.includes(anchorStep(s)));
});
