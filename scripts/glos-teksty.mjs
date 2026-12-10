// Wszystkie teksty, które aplikacja seniora czyta na głos (voice.speak w senior/app.js): ostrzeżenie w rozmowie
// oszustwa, ostrzeżenie Trybu Anty-AI na filmie-reklamie i wszystko, co zwraca guideSpeech (odpowiedź Pomocnika, polecenia kroków, „Gotowe!”). Z tej listy
// scripts/glos.mjs robi nagrania, a test tests/unit/voice-clips.test.mjs pilnuje, że każde ma plik. Nowe miejsce
// czytania na głos = nowy tekst tutaj (bez nagrania głos czyta go syntezą przeglądarki).
import { COPY } from '../shared/data.js';
import { AI_COPY } from '../shared/data-antyai.js';
import { GUIDE, HELPER_STEPS, guideSpeech, initialState, stateForHelperStep } from '../shared/scenario-antyai.js';

export function spokenTexts() {
  const texts = [COPY.warningSpeech, AI_COPY.speech]; // ostrzeżenie w rozmowie oszustwa i na filmie-reklamie
  for (const step of HELPER_STEPS) texts.push(guideSpeech(stateForHelperStep(step)));
  for (const [guide, { route }] of Object.entries(GUIDE)) texts.push(guideSpeech({ ...initialState(), guide, route }));
  return [...new Set(texts.filter((text) => typeof text === 'string' && text !== ''))];
}
