// Scenariusz „Tryb Anty-AI: reklama z celebrytą” jako nakładka na shared/scenario.js: ten moduł eksportuje wszystko
// z scenario.js, a funkcje stanu (initialState, reduce, kroki, kotwica, Wstecz, zdarzenia) zastępuje wersjami, które
// znają też kroki Anty-AI. Aplikacja (senior/app.js) importuje stąd. Bez DOM-u, testowany w Node.
//
// Stan Anty-AI (pola obok stanu SMS-a):
// - ai: wiadomość z reklamą w grupie WhatsApp: 'none' (jeszcze nie przyszła) | 'unread' | 'read' | 'deleted';
// - aiLevel: poziom trybu 'off' | 'warn' (domyślnie) | 'block';
// - aiAsked: seniorka dotknęła „Zapytaj rodzinę” (zdarzenie EV.AI_ASK_FAMILY dla telefonu Anny, bez treści);
// - aiRevealed: przy „Blokuj” dotknęła „Pokaż mimo to” (zmiana poziomu znowu zasłania).
import * as base from './scenario.js';
import { EV } from './bus.js';
import { AI_COPY, AI_DEFAULT_LEVEL, AI_LEVELS, AI_MESSAGE } from './data-antyai.js';
import { AI_START_STEP } from './keys.js';

export * from './scenario.js';

export const AI_THREAD = `#/thread/${AI_MESSAGE.id}`;
export const AI_SETTINGS = '#/antyai';
// Rodzaj zdarzenia „Zapytaj rodzinę” (telefon Anny: „Mama pyta, czy reklama jest prawdziwa”).
export const AI_EVENT_KIND = 'reklama-ai';

const LAUNCHER = '#/launcher';
const HOME = '#/home';
const INBOX = '#/inbox';

export const AI_INITIAL = Object.freeze({ ai: 'none', aiLevel: AI_DEFAULT_LEVEL, aiAsked: false, aiRevealed: false });

// Kroki w panelu widoku demo (trzeci scenariusz, klawisz 3).
export const AI_STEPS = ['ai-new', 'ai-inbox', 'ai-warn', 'ai-asked', 'ai-settings', 'ai-level', 'ai-blocked', 'ai-deleted'];
export const AI_STEP_LABELS = AI_COPY.steps;

// Pola, którymi krok różni się od initialState(). Kroki są narastające: po zapytaniu rodziny aiAsked zostaje.
const AI_STEP_STATES = {
  'ai-new': { route: LAUNCHER, ai: 'unread' },
  'ai-inbox': { route: INBOX, ai: 'unread' },
  'ai-warn': { route: AI_THREAD, ai: 'read' },
  'ai-asked': { route: AI_THREAD, ai: 'read', aiAsked: true },
  'ai-settings': { route: AI_SETTINGS, ai: 'read', aiAsked: true },
  'ai-level': { route: AI_SETTINGS, ai: 'read', aiAsked: true, aiLevel: 'block' },
  'ai-blocked': { route: AI_THREAD, ai: 'read', aiAsked: true, aiLevel: 'block' },
  'ai-deleted': { route: INBOX, ai: 'deleted', aiAsked: true, aiLevel: 'block', toast: 'ai-deleted' },
};

// Wszystkie kroki (SMS, potem Anty-AI): goStep w app.js przyjmuje każdy z nich.
export const STEPS = [...base.STEPS, ...AI_STEPS];
// Wszystkie kroki z tabel scenariuszy (SMS, Pomocnik, Anty-AI).
export const ALL_STEPS = [...base.STEPS, ...base.HELPER_STEPS, ...AI_STEPS];

export function initialState() {
  return { ...base.initialState(), ...AI_INITIAL };
}

export function stateForStep(step) {
  if (AI_STEPS.includes(step)) return { ...initialState(), ...AI_STEP_STATES[step] };
  return { ...base.stateForStep(step), ...AI_INITIAL };
}

// Stan kroku z dowolnej tabeli (polecenia panelu: goStep w app.js) albo null dla nieznanego kroku.
export function stateForAnyStep(step) {
  if (AI_STEPS.includes(step)) return stateForStep(step);
  const state = base.stateForAnyStep(step);
  return state && { ...state, ...AI_INITIAL };
}

const field = (state, key) => state[key] ?? AI_INITIAL[key];
// Scenariusz Anty-AI trwa, gdy przyszła wiadomość z reklamą (w demo kroki SMS-a mają ai: 'none').
// Pomocnik w toku (guide) ma pierwszeństwo: jego kroki i kotwica wygrywają z Anty-AI.
const aiActive = (state) => field(state, 'ai') !== 'none' && !state.guide;
const MATCH = ['route', 'ai', 'aiLevel', 'aiAsked'];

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

// Kotwica poza tabelą kroków: krok najbliższy temu, gdzie jest seniorka i co już zrobiła. Kotwica Pomocnika (np.
// galeria, rozmowa z Anną po wysłaniu zdjęcia) wygrywa z Anty-AI.
export function anchorStep(state) {
  const fromBase = base.anchorStep(state);
  if (!aiActive(state) || base.HELPER_STEPS.includes(fromBase)) return fromBase;
  const step = aiStepOf(state);
  if (step) return step;
  const { route } = state;
  const ai = field(state, 'ai');
  const block = field(state, 'aiLevel') === 'block';
  if (ai === 'deleted') return 'ai-deleted';
  if (route === AI_SETTINGS) return block ? 'ai-level' : 'ai-settings';
  if (route === AI_THREAD) return block ? 'ai-blocked' : field(state, 'aiAsked') ? 'ai-asked' : 'ai-warn';
  if (ai === 'unread') return route === INBOX ? 'ai-inbox' : 'ai-new';
  if (block) return 'ai-level';
  return field(state, 'aiAsked') ? 'ai-asked' : 'ai-warn';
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

// Rozmowa z reklamą przed jej przyjściem albo po usunięciu (np. stary wpis historii) prowadzi na listę; wejście
// oznacza wiadomość jako przeczytaną.
function enterAiThread(next) {
  const ai = field(next, 'ai');
  if (ai === 'none' || ai === 'deleted') return base.reduce(next, { type: 'open', route: INBOX });
  return { ...next, ai: 'read' };
}

export function reduce(state, action) {
  switch (action.type) {
    case 'ai.receive':
      return field(state, 'ai') === 'none' ? { ...state, ai: 'unread' } : { ...state };
    case 'ai.ask':
      return { ...state, aiAsked: true };
    case 'ai.reveal':
      return { ...state, aiRevealed: true };
    case 'ai.level':
      return AI_LEVELS.some(({ id }) => id === action.level)
        ? { ...state, aiLevel: action.level, aiRevealed: false }
        : { ...state };
    case 'ai.delete':
      return { ...base.reduce(state, { type: 'open', route: INBOX }), ai: 'deleted', aiRevealed: false, toast: 'ai-deleted' };
    case 'reset':
      return initialState();
    default: {
      const next = base.reduce(state, action);
      return next.route === AI_THREAD && state.route !== AI_THREAD ? enterAiThread(next) : next;
    }
  }
}

// Systemowe Wstecz: z ustawień Anty-AI na ekran aplikacji; rozmowa z reklamą jak każda rozmowa (na listę).
export function navBackAction(state) {
  return state.route === AI_SETTINGS ? { type: 'open', route: HOME } : base.navBackAction(state);
}

export function eventsForTransition(prev, next) {
  const events = base.eventsForTransition(prev, next);
  if (!field(prev, 'aiAsked') && field(next, 'aiAsked')) events.push(EV.AI_ASK_FAMILY);
  return events;
}

// Zdarzenie „Zapytaj rodzinę”: tylko rodzaj, bez treści wiadomości, nadawcy i obrazka.
export function makeEvent(type, extra = {}) {
  if (type === EV.AI_ASK_FAMILY) return { type, kind: AI_EVENT_KIND, at: new Date().toISOString() };
  return base.makeEvent(type, extra);
}

export { AI_START_STEP };
