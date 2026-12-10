// Stan scenariusza aplikacji seniora: kroki, reduktor i zdarzenia przejść. Bez DOM-u, testowany w Node.
import { EV } from './bus.js';
import { SCAM_SMS } from './data.js';

// Pokaz sprawdzania SMS-a (bez prawdziwego wykrywania): baner przez SCAN_MS pokazuje „Tarcza sprawdza wiadomość…”,
// karta ostrzeżenia odsłania trzy sprawdzenia co CHECK_STEP_MS. Przy ograniczonym ruchu od razu wynik.
export const SCAN_MS = 1000;
export const CHECK_STEP_MS = 600;

// Telefon z sali (bez ?demo): SMS przychodzi sam AUTO_SMS_DELAY_MS po pierwszym wejściu na ekran telefonu (po „Uruchom”
// na pulpit), gdziekolwiek senior wtedy jest: zwykle jako powiadomienie na pulpicie, zanim wejdzie do aplikacji.
// W obu trybach przytrzymanie zegara na pasku stanu przez LONG_PRESS_MS zaczyna scenariusz od nowa (ukryty reset).
export const AUTO_SMS_DELAY_MS = 5000;
export const LONG_PRESS_MS = 2000;

// SMS przychodzi na pulpicie jako powiadomienie, na końcu ekran aplikacji po zatrzymanym oszustwie. Krok „home” nazywa
// się „Ekran aplikacji”, bo „Ekran główny” to przycisk paska nawigacji (pulpit).
export const STEPS = ['launcher', 'sms', 'inbox', 'thread', 'blocked', 'call', 'reported', 'home'];

export const STEP_LABELS = {
  launcher: 'Pulpit telefonu', sms: 'SMS przychodzi', inbox: 'Lista wiadomości', thread: 'Ostrzeżenie w rozmowie',
  blocked: 'Blokada linku', call: 'Telefon do Anny', reported: 'Usunięta i zgłoszona', home: 'Ekran aplikacji',
};

const LAUNCHER = '#/launcher';
const HOME = '#/home';
const INBOX = '#/inbox';
const BLOCKED = '#/blocked';
const CALL = '#/call';
const SCAM_THREAD = `#/thread/${SCAM_SMS.id}`;

export function initialState() {
  return { route: LAUNCHER, sms: 'none', banner: false, toast: null, finished: false, returnTo: null };
}

// Pola, którymi krok różni się od initialState().
const STEP_STATES = {
  launcher: {},
  sms: { route: LAUNCHER, sms: 'unread', banner: true },
  inbox: { route: INBOX, sms: 'unread' },
  thread: { route: SCAM_THREAD, sms: 'read' },
  blocked: { route: BLOCKED, sms: 'read', returnTo: SCAM_THREAD },
  call: { route: CALL, sms: 'read', returnTo: SCAM_THREAD },
  reported: { route: INBOX, sms: 'deleted', toast: 'reported', finished: true },
  home: { route: HOME, sms: 'deleted', finished: true },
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

// Pulpit (i ekran startowy przed nim), ekran aplikacji i Pomocnik nie mówią same, gdzie jest scenariusz: kotwicą jest
// wtedy stan SMS-a (przed nim pulpit, nieprzeczytany „SMS przychodzi”, przeczytany ostrzeżenie w rozmowie). Usunięty:
// z pulpitu zgłoszenie, z aplikacji „Ekran aplikacji”.
const SMS_ANCHOR = { none: 'launcher', unread: 'sms', read: 'thread' };

// Krok, od którego liczą „Dalej” i „Wstecz” panelu: krok z tabeli, a poza nią krok najbliższy trasie i stanowi SMS-a
// (np. Pomocnik przed SMS-em → pulpit, lista po usunięciu → zgłoszenie). Trasa spoza scenariusza → null.
export function anchorStep(state) {
  const step = stepOf(state);
  if (step) return step;
  const { route, sms } = state;
  if (route === LAUNCHER || route === '#/start') return SMS_ANCHOR[sms] ?? 'reported';
  if (route === HOME || route === '#/helper') return SMS_ANCHOR[sms] ?? 'home';
  if (route === INBOX) return sms === 'deleted' ? 'reported' : 'inbox';
  if (route.startsWith('#/thread/')) return 'thread';
  if (route === BLOCKED) return 'blocked';
  if (route === CALL) return 'call';
  return null;
}

export function nextStep(step) {
  const i = STEPS.indexOf(step);
  return i < 0 ? null : STEPS[i + 1] ?? null;
}

export function prevStep(step) {
  const i = STEPS.indexOf(step);
  return i < 1 ? null : STEPS[i - 1];
}

// Wejście na trasę, wspólne dla open, openThread i hangUp: rozmowa oszustwa oznacza SMS jako przeczytany, a przed
// jego przyjściem (np. stary wpis historii po resecie) i po usunięciu prowadzi na listę; baner chowa się tylko w tej
// rozmowie i na liście. Wyjście z połączenia po przeczytaniu ostrzeżenia kończy scenariusz każdą drogą: „Rozłącz”,
// Wstecz telefonu albo zmiana adresu (na telefonie z sali pojawia się wtedy „Pokaż jeszcze raz”).
function enter(state, route) {
  const finished = state.finished
    || (state.route === CALL && route !== CALL && (state.sms === 'read' || state.sms === 'deleted'));
  if (route === SCAM_THREAD) {
    return state.sms === 'deleted' || state.sms === 'none'
      ? { ...state, route: INBOX, banner: false, finished }
      : { ...state, route, sms: 'read', banner: false, finished };
  }
  return { ...state, route, banner: state.banner && route !== INBOX, finished };
}

export function reduce(state, action) {
  switch (action.type) {
    case 'open':
      return enter(state, action.route);
    case 'receiveSms':
      // Przy otwartej liście Wiadomości nowa wiadomość pojawia się na liście, więc bez banera (jak przy wejściu na nią).
      return state.sms === 'none' ? { ...state, sms: 'unread', banner: state.route !== INBOX } : { ...state };
    case 'openThread':
      return enter(state, `#/thread/${action.id}`);
    case 'tapLink':
      return { ...state, route: BLOCKED, returnTo: SCAM_THREAD };
    case 'call':
      // Powtórne „Zadzwoń” w trakcie połączenia nie może ustawić powrotu na samo połączenie.
      if (state.route === CALL) return { ...state };
      return { ...state, route: CALL, returnTo: state.route === BLOCKED ? SCAM_THREAD : state.route };
    case 'hangUp':
      return state.route === CALL ? enter(state, state.returnTo ?? HOME) : { ...state };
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

// Systemowe Wstecz (pasek nawigacji): akcja reduktora dla bieżącego ekranu albo null (pulpit i trasy spoza telefonu:
// nic). Jawna mapa jak Wstecz Androida, niezależna od historii: z aplikacji i z listy na pulpit, z Pomocnika na ekran
// główny, z rozmowy na listę, z blokady do rozmowy, z której ją otwarto, a z połączenia jak „Rozłącz”.
export function navBackAction(state) {
  const { route } = state;
  if (route === HOME || route === INBOX) return { type: 'open', route: LAUNCHER };
  if (route === '#/helper') return { type: 'open', route: HOME };
  if (route.startsWith('#/thread/')) return { type: 'open', route: INBOX };
  if (route === BLOCKED) return { type: 'open', route: state.returnTo ?? SCAM_THREAD };
  if (route === CALL) return { type: 'hangUp' };
  return null;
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
