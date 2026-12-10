// Scenariusz „Tryb Anty-AI: film na Facebooku” jako nakładka na shared/scenario.js: ten moduł eksportuje wszystko
// z scenario.js, a funkcje stanu (initialState, reduce, kroki, kotwica, Wstecz, zdarzenia) zastępuje wersjami, które
// znają też kroki Anty-AI. Aplikacja (senior/app.js) importuje stąd. Bez DOM-u, testowany w Node.
//
// Stan Anty-AI (pola obok stanu SMS-a i Pomocnika):
// - aiDemo: scenariusz ruszył z panelu (krok „Pulpit” to pulpit, ale już krok Anty-AI, nie SMS-a);
// - aiLevel: poziom 'off' | 'warn' (domyślnie) | 'block';
// - aiSoft: otwarte wyjaśnienie miękkiej etykiety przy obrazku z AI;
// - aiSeen: film-reklama był w oknie, więc leży na nim nakładka Bezpiecznego Seniora; aiWhy: otwarte „Dlaczego?”;
// - aiAsked: „Zapytaj rodzinę” (zdarzenie EV.AI_ASK_FAMILY dla telefonu Anny, bez treści);
// - aiHidden: „Ukryj reklamę”; aiRevealed: przy „Blokuj” dotknięte „Pokaż mimo to”;
// - feedAt: post, do którego tablica przewija się w kroku panelu ('top' | 'pumpkin' | 'ad'; 'ad-why': ten sam film,
//   ale po rozwinięciu „Dlaczego?” tablica przewija się jeszcze raz, żeby było widać całą nakładkę).
import * as base from './scenario.js';
import { EV } from './bus.js';
import { AI_COPY, AI_DEFAULT_LEVEL, AI_LEVELS } from './data-antyai.js';
import { AI_START_STEP } from './keys.js';

export * from './scenario.js';

export const FEED_ROUTE = '#/feed';
export const AI_SETTINGS = '#/antyai';
// Rodzaj zdarzenia „Zapytaj rodzinę” (telefon Anny: „Mama pyta, czy film na Facebooku jest prawdziwy.”).
export const AI_EVENT_KIND = 'film-fb';

const LAUNCHER = '#/launcher';
const HOME = '#/home';

export const AI_INITIAL = Object.freeze({
  aiDemo: false, aiLevel: AI_DEFAULT_LEVEL, aiSoft: false, aiSeen: false, aiWhy: false, aiAsked: false,
  aiHidden: false, aiRevealed: false, feedAt: 'top',
});

// Kroki w panelu widoku demo (trzeci scenariusz, klawisz 3).
export const AI_STEPS = ['ai-pulpit', 'ai-feed', 'ai-soft', 'ai-video', 'ai-why', 'ai-asked', 'ai-settings'];
export const AI_STEP_LABELS = AI_COPY.steps;

// Pola, którymi krok różni się od initialState(). Kroki są narastające.
const SEEN = { aiSoft: true, aiSeen: true, feedAt: 'ad' };
const AI_STEP_STATES = {
  'ai-pulpit': { route: LAUNCHER },
  'ai-feed': { route: FEED_ROUTE },
  'ai-soft': { route: FEED_ROUTE, aiSoft: true, feedAt: 'pumpkin' },
  'ai-video': { route: FEED_ROUTE, ...SEEN },
  'ai-why': { route: FEED_ROUTE, ...SEEN, aiWhy: true, feedAt: 'ad-why' },
  'ai-asked': { route: FEED_ROUTE, ...SEEN, aiWhy: true, aiAsked: true, feedAt: 'ad-why' },
  'ai-settings': { route: AI_SETTINGS, ...SEEN, aiWhy: true, aiAsked: true, feedAt: 'ad-why' },
};

export const STEPS = [...base.STEPS, ...AI_STEPS];
// Wszystkie kroki z tabel scenariuszy (SMS, Pomocnik, Anty-AI).
export const ALL_STEPS = [...base.STEPS, ...base.HELPER_STEPS, ...AI_STEPS];

export function initialState() {
  return { ...base.initialState(), ...AI_INITIAL };
}

export function stateForStep(step) {
  if (AI_STEPS.includes(step)) return { ...initialState(), aiDemo: true, ...AI_STEP_STATES[step] };
  return { ...base.stateForStep(step), ...AI_INITIAL };
}

// Stan kroku z dowolnej tabeli (polecenia panelu: goStep w app.js) albo null dla nieznanego kroku.
export function stateForAnyStep(step) {
  if (AI_STEPS.includes(step)) return stateForStep(step);
  const state = base.stateForAnyStep(step);
  return state && { ...state, ...AI_INITIAL };
}

const field = (state, key) => state[key] ?? AI_INITIAL[key];
// Scenariusz Anty-AI trwa: ruszył z panelu albo seniorka jest na tablicy lub w ustawieniach. Pomocnik w toku ma
// pierwszeństwo.
const aiActive = (state) => !state.guide
  && (field(state, 'aiDemo') || state.route === FEED_ROUTE || state.route === AI_SETTINGS);
const MATCH = ['route', 'aiSoft', 'aiSeen', 'aiWhy', 'aiAsked'];

function aiStepOf(state) {
  return AI_STEPS.find((step) => {
    const s = stateForStep(step);
    return MATCH.every((key) => s[key] === field(state, key));
  }) ?? null;
}

export function stepOf(state) {
  return aiActive(state) ? aiStepOf(state) : base.stepOf(state);
}

// Krok dokładnie z tabeli (SMS, Pomocnik albo Anty-AI) albo null.
export function exactStep(state) {
  return aiActive(state) ? aiStepOf(state) : base.exactStep(state);
}

// Kotwica poza tabelą kroków: najdalszy krok, do którego doszła seniorka. Kotwica Pomocnika wygrywa z Anty-AI.
export function anchorStep(state) {
  const fromBase = base.anchorStep(state);
  if (!aiActive(state) || base.HELPER_STEPS.includes(fromBase)) return fromBase;
  const step = aiStepOf(state);
  if (step) return step;
  if (state.route === AI_SETTINGS) return 'ai-settings';
  if (field(state, 'aiAsked')) return 'ai-asked';
  if (field(state, 'aiWhy')) return 'ai-why';
  if (field(state, 'aiSeen')) return 'ai-video';
  if (field(state, 'aiSoft')) return 'ai-soft';
  return state.route === LAUNCHER ? 'ai-pulpit' : 'ai-feed';
}

export function nextStep(step) {
  const i = AI_STEPS.indexOf(step);
  return i < 0 ? base.nextStep(step) : AI_STEPS[i + 1] ?? null;
}

export function prevStep(step) {
  const i = AI_STEPS.indexOf(step);
  if (i < 0) return base.prevStep(step);
  return i < 1 ? null : AI_STEPS[i - 1];
}

// Nakładka Bezpiecznego Seniora leży na filmie-reklamie (do czytania ostrzeżenia na głos w app.js).
export function aiWarningShown(state) {
  if (state.route !== FEED_ROUTE || !field(state, 'aiSeen') || field(state, 'aiHidden')) return false;
  const level = field(state, 'aiLevel');
  return level === 'warn' || (level === 'block' && field(state, 'aiRevealed'));
}

export function reduce(state, action) {
  switch (action.type) {
    case 'ai.soft':
      return { ...state, aiSoft: !field(state, 'aiSoft') };
    case 'ai.seen':
      return { ...state, aiSeen: true };
    case 'ai.why':
      return { ...state, aiWhy: !field(state, 'aiWhy') };
    case 'ai.ask':
      return { ...state, aiAsked: true };
    case 'ai.hide':
      return { ...state, aiHidden: true, aiWhy: false };
    case 'ai.reveal':
      return { ...state, aiRevealed: true, aiSeen: true };
    case 'ai.level':
      return AI_LEVELS.some(({ id }) => id === action.level)
        ? { ...state, aiLevel: action.level, aiRevealed: false, aiHidden: false }
        : { ...state };
    case 'reset':
      return initialState();
    default: {
      const next = base.reduce(state, action);
      // Wejście do aplikacji z tablicą zaczyna od góry (przewijanie do posta tylko w krokach panelu).
      return next.route === FEED_ROUTE && state.route !== FEED_ROUTE ? { ...next, feedAt: 'top' } : next;
    }
  }
}

// Systemowe Wstecz: z tablicy na pulpit, z ustawień Anty-AI na ekran aplikacji.
export function navBackAction(state) {
  if (state.route === FEED_ROUTE) return { type: 'open', route: LAUNCHER };
  if (state.route === AI_SETTINGS) return { type: 'open', route: HOME };
  return base.navBackAction(state);
}

export function eventsForTransition(prev, next) {
  const events = base.eventsForTransition(prev, next);
  if (!field(prev, 'aiAsked') && field(next, 'aiAsked')) events.push(EV.AI_ASK_FAMILY);
  return events;
}

// Zdarzenie „Zapytaj rodzinę”: tylko rodzaj, bez treści posta, nazw i obrazka.
export function makeEvent(type, extra = {}) {
  if (type === EV.AI_ASK_FAMILY) return { type, kind: AI_EVENT_KIND, at: new Date().toISOString() };
  return base.makeEvent(type, extra);
}

export { AI_START_STEP };
