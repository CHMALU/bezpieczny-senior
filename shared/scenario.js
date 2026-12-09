// Stan scenariusza aplikacji seniora: kroki, reduktor i zdarzenia przejść. Bez DOM-u, testowany w Node.
import { EV } from './bus.js';
import { SCAM_SMS } from './data.js';

export const STEPS = ['launcher', 'home', 'sms', 'inbox', 'thread', 'blocked', 'call', 'reported'];

export const STEP_LABELS = {
  launcher: 'Pulpit telefonu', home: 'Ekran główny', sms: 'SMS przychodzi', inbox: 'Lista wiadomości',
  thread: 'Ostrzeżenie w rozmowie', blocked: 'Blokada linku', call: 'Telefon do Anny', reported: 'Usunięta i zgłoszona',
};

const HOME = '#/home';
const INBOX = '#/inbox';
const BLOCKED = '#/blocked';
const CALL = '#/call';
const SCAM_THREAD = `#/thread/${SCAM_SMS.id}`;

export function initialState() {
  return { route: '#/launcher', sms: 'none', banner: false, toast: null, finished: false, returnTo: null };
}

// Pola, którymi krok różni się od initialState().
const STEP_STATES = {
  launcher: {},
  home: { route: HOME },
  sms: { route: HOME, sms: 'unread', banner: true },
  inbox: { route: INBOX, sms: 'unread' },
  thread: { route: SCAM_THREAD, sms: 'read' },
  blocked: { route: BLOCKED, sms: 'read', returnTo: SCAM_THREAD },
  call: { route: CALL, sms: 'read', returnTo: SCAM_THREAD },
  reported: { route: INBOX, sms: 'deleted', toast: 'reported', finished: true },
};

export function stateForStep(step) {
  if (!STEPS.includes(step)) throw new RangeError(`Nieznany krok scenariusza: ${step}`);
  return { ...initialState(), ...STEP_STATES[step] };
}

// Krok rozpoznaje para trasa + stan SMS-a (w tabeli każda jest inna). Baner, komunikat, finished i returnTo
// zmieniają się w trakcie kroku: po „Rozłącz” wracamy do kroku „thread”, po zamknięciu komunikatu to dalej „reported”.
export function stepOf(state) {
  return STEPS.find((step) => {
    const s = stateForStep(step);
    return s.route === state.route && s.sms === state.sms;
  }) ?? null;
}

export function nextStep(step) {
  const i = STEPS.indexOf(step);
  return i < 0 ? null : STEPS[i + 1] ?? null;
}

export function prevStep(step) {
  const i = STEPS.indexOf(step);
  return i < 1 ? null : STEPS[i - 1];
}

// Wejście na trasę: usunięta rozmowa oszustwa prowadzi na listę; baner chowa się tylko w tej rozmowie i na liście.
function enter(state, route) {
  const target = route === SCAM_THREAD && state.sms === 'deleted' ? INBOX : route;
  const hidesBanner = target === SCAM_THREAD || target === INBOX;
  return { ...state, route: target, banner: state.banner && !hidesBanner };
}

export function reduce(state, action) {
  switch (action.type) {
    case 'open':
      return enter(state, action.route);
    case 'receiveSms':
      return state.sms === 'none' ? { ...state, sms: 'unread', banner: true } : { ...state };
    case 'openThread':
      if (action.id === SCAM_SMS.id && state.sms !== 'deleted') {
        return { ...state, route: SCAM_THREAD, sms: 'read', banner: false };
      }
      return enter(state, `#/thread/${action.id}`);
    case 'tapLink':
      return { ...state, route: BLOCKED, returnTo: SCAM_THREAD };
    case 'call':
      // Powtórne „Zadzwoń” w trakcie połączenia nie może ustawić powrotu na samo połączenie.
      if (state.route === CALL) return { ...state };
      return { ...state, route: CALL, returnTo: state.route === BLOCKED ? SCAM_THREAD : state.route };
    case 'hangUp':
      if (state.route !== CALL) return { ...state };
      return {
        ...enter(state, state.returnTo ?? HOME),
        finished: state.finished || state.sms === 'read' || state.sms === 'deleted',
      };
    case 'deleteAndReport':
      return { ...state, route: INBOX, sms: 'deleted', banner: false, toast: 'reported', finished: true };
    case 'dismissToast':
      return { ...state, toast: null };
    case 'reset':
      return initialState();
    default:
      return { ...state };
  }
}

// Typy zdarzeń wynikające z przejścia prev → next, w stałej kolejności.
export function eventsForTransition(prev, next) {
  const entered = (route) => prev.route !== route && next.route === route;
  const events = [];
  if (prev.sms === 'none' && next.sms !== 'none') events.push(EV.SMS_SUSPICIOUS);
  if (entered(BLOCKED)) events.push(EV.LINK_BLOCKED);
  if (entered(CALL)) events.push(EV.CALL_STARTED);
  if (prev.sms !== 'deleted' && next.sms === 'deleted') events.push(EV.SMS_REPORTED);
  return events;
}

// Zdarzenie dla widoku demo: tylko rodzaj oszustwa, bez treści SMS-a i numeru nadawcy.
export function makeEvent(type, extra = {}) {
  return { type, scamType: SCAM_SMS.scamType, openedLink: false, at: new Date().toISOString(), ...extra };
}
