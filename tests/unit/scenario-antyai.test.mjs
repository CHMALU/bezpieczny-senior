// Scenariusz Trybu Anty-AI (shared/scenario-antyai.js): kroki, reduktor, kotwica, Wstecz i zdarzenie dla rodziny.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as base from '../../shared/scenario.js';
import {
  AI_STEPS, AI_STEP_LABELS, AI_THREAD, AI_SETTINGS, AI_INITIAL, STEPS, initialState, stateForStep, stepOf, anchorStep,
  nextStep, prevStep, reduce, navBackAction, eventsForTransition, makeEvent,
} from '../../shared/scenario-antyai.js';
import { EV } from '../../shared/bus.js';
import { keyToCommand, AI_START_STEP } from '../../shared/keys.js';
import { AI_MESSAGE } from '../../shared/data-antyai.js';

test('kroki: SMS bez zmian, potem kroki Anty-AI z etykietami; klawisz 3 startuje pierwszy', () => {
  assert.deepEqual(STEPS, [...base.STEPS, ...AI_STEPS]);
  assert.equal(AI_STEPS[0], AI_START_STEP);
  assert.deepEqual(keyToCommand('3'), { type: 'goto', step: AI_START_STEP });
  for (const step of AI_STEPS) assert.ok(AI_STEP_LABELS[step], step);
});

test('stan początkowy i kroki SMS-a mają domyślny Tryb Anty-AI (ostrzegaj, bez wiadomości)', () => {
  assert.deepEqual(initialState(), { ...base.initialState(), ...AI_INITIAL });
  assert.equal(initialState().aiLevel, 'warn');
  for (const step of base.STEPS) {
    assert.deepEqual(stateForStep(step), { ...base.stateForStep(step), ...AI_INITIAL }, step);
    assert.equal(stepOf(stateForStep(step)), step);
    assert.equal(anchorStep(stateForStep(step)), step);
  }
});

test('każdy krok Anty-AI rozpoznaje sam siebie; Dalej i Wstecz w obrębie scenariusza', () => {
  for (const step of AI_STEPS) {
    assert.equal(stepOf(stateForStep(step)), step);
    assert.equal(anchorStep(stateForStep(step)), step);
    assert.equal(stateForStep(step).sms, 'none');
  }
  assert.equal(nextStep('ai-new'), 'ai-inbox');
  assert.equal(nextStep(AI_STEPS.at(-1)), null);
  assert.equal(prevStep('ai-new'), null);
  assert.equal(prevStep('ai-inbox'), 'ai-new');
  assert.equal(nextStep('call'), 'reported'); // SMS bez zmian
});

test('przebieg: pulpit → lista → rozmowa (przeczytana) → zapytaj → ustawienia → Blokuj → pokaż → usuń', () => {
  let s = stateForStep('ai-new');
  s = reduce(s, { type: 'open', route: '#/inbox' });
  assert.equal(anchorStep(s), 'ai-inbox');
  s = reduce(s, { type: 'openThread', id: AI_MESSAGE.id });
  assert.equal(s.route, AI_THREAD);
  assert.equal(s.ai, 'read');
  assert.equal(stepOf(s), 'ai-warn');
  const asked = reduce(s, { type: 'ai.ask' });
  assert.equal(asked.aiAsked, true);
  assert.deepEqual(eventsForTransition(s, asked), [EV.AI_ASK_FAMILY]);
  assert.deepEqual(eventsForTransition(asked, reduce(asked, { type: 'ai.ask' })), []); // tylko raz
  s = reduce(reduce(asked, { type: 'open', route: '#/home' }), { type: 'open', route: AI_SETTINGS });
  assert.equal(stepOf(s), 'ai-settings');
  s = reduce(s, { type: 'ai.level', level: 'block' });
  assert.equal(stepOf(s), 'ai-level');
  assert.deepEqual(reduce(s, { type: 'ai.level', level: 'zly' }), s); // nieznany poziom nic nie zmienia
  s = reduce(s, { type: 'open', route: AI_THREAD });
  assert.equal(stepOf(s), 'ai-blocked');
  s = reduce(s, { type: 'ai.reveal' });
  assert.equal(s.aiRevealed, true);
  assert.equal(reduce(s, { type: 'ai.level', level: 'block' }).aiRevealed, false); // zmiana poziomu znowu zasłania
  s = reduce(s, { type: 'ai.delete' });
  assert.deepEqual([s.route, s.ai, s.toast], ['#/inbox', 'deleted', 'ai-deleted']);
  assert.equal(stepOf(s), 'ai-deleted');
});

test('rozmowa z reklamą przed jej przyjściem albo po usunięciu prowadzi na listę', () => {
  assert.equal(reduce(initialState(), { type: 'open', route: AI_THREAD }).route, '#/inbox');
  assert.equal(reduce(stateForStep('ai-deleted'), { type: 'open', route: AI_THREAD }).route, '#/inbox');
});

test('reset czyści też Tryb Anty-AI (poziom wraca do „ostrzegaj”)', () => {
  assert.deepEqual(reduce(stateForStep('ai-blocked'), { type: 'reset' }), initialState());
});

test('systemowe Wstecz: z ustawień na ekran aplikacji, z rozmowy z reklamą na listę', () => {
  assert.deepEqual(navBackAction(stateForStep('ai-settings')), { type: 'open', route: '#/home' });
  assert.deepEqual(navBackAction(stateForStep('ai-warn')), { type: 'open', route: '#/inbox' });
  assert.deepEqual(navBackAction(stateForStep('call')), { type: 'hangUp' });
});

test('zdarzenie „Zapytaj rodzinę”: tylko typ, rodzaj i czas, bez treści i nadawcy', () => {
  const event = makeEvent(EV.AI_ASK_FAMILY);
  assert.equal(EV.AI_ASK_FAMILY, 'antyai.ask-family');
  assert.deepEqual(Object.keys(event).sort(), ['at', 'kind', 'type']);
  const json = JSON.stringify(event);
  for (const secret of [AI_MESSAGE.link, AI_MESSAGE.author, AI_MESSAGE.headline, AI_MESSAGE.group, 'Wiśniewski']) {
    assert.ok(!json.includes(secret), secret);
  }
  assert.equal(makeEvent(EV.SMS_SUSPICIOUS).scamType, base.makeEvent(EV.SMS_SUSPICIOUS).scamType);
});

test('skok panelu prosto na krok po zapytaniu też wysyła zdarzenie dla rodziny', () => {
  assert.deepEqual(eventsForTransition(initialState(), stateForStep('ai-asked')), [EV.AI_ASK_FAMILY]);
  assert.deepEqual(eventsForTransition(initialState(), stateForStep('ai-warn')), []);
});
