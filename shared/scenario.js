// Stan scenariusza aplikacji seniora: kroki, reduktor i zdarzenia przejść. Bez DOM-u, testowany w Node.
import { EV } from './bus.js';
import { COPY, DAUGHTER, GUIDE_PHOTO, SCAM_SMS } from './data.js';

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
const HELPER = '#/helper';
const ANNA_THREAD = `#/thread/${DAUGHTER.id}`;
const GALLERY = '#/gallery';

// Podgląd zdjęcia z galerii (z „Wyślij”): trasa niesie identyfikator zdjęcia.
export const photoRoute = (id) => `${GALLERY}/${id}`;
export const photoOf = (route) => (route.startsWith(`${GALLERY}/`) ? route.slice(GALLERY.length + 1) : null);

// Pomocnik: guide to etap rozmowy z asystentem albo prowadzenia (null: Pomocnik nie działa), photoSent to
// identyfikator wysłanego Annie zdjęcia (null: nic nie wysłano), guideHint: karta pokazuje podpowiedź po dotknięciu obok
// podświetlonego celu.
export function initialState() {
  return {
    route: LAUNCHER, sms: 'none', banner: false, toast: null, finished: false, returnTo: null,
    guide: null, photoSent: null, guideHint: false,
  };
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
  if (state.guide) return null; // w trakcie Pomocnika krok jest z tabeli Pomocnika (helperStepOf)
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
  const step = stepOf(state) ?? helperAnchor(state);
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

// Tabela kroków, w której jest krok (SMS albo Pomocnik); „Dalej” i „Wstecz” nie przechodzą między scenariuszami.
const tableOf = (step) => [STEPS, HELPER_STEPS].find((table) => table.includes(step)) ?? null;

export function nextStep(step) {
  const table = tableOf(step);
  return table ? table[table.indexOf(step) + 1] ?? null : null;
}

export function prevStep(step) {
  const table = tableOf(step);
  const i = table ? table.indexOf(step) : -1;
  return i < 1 ? null : table[i - 1];
}

// --- Pomocnik: „Jak wysłać zdjęcie Annie?” ---

// Etapy prowadzenia po prawdziwych ekranach: ekran i cel (element z [data-guide-target]). Dotknięcie celu wykonuje
// zwykłą akcję ekranu, a reduktor przesuwa prowadzenie, gdy nowa trasa jest trasą następnego etapu (followGuide).
// Po ostatnim etapie „done”: rozmowa z Anną z wysłanym zdjęciem, karta „Gotowe!” bez celu.
export const GUIDE_STEPS = ['messages', 'anna', 'add', 'gallery', 'send'];
export const GUIDE = {
  messages: { route: LAUNCHER, target: 'messages' },
  anna: { route: INBOX, target: DAUGHTER.id },
  add: { route: ANNA_THREAD, target: 'add-photo' },
  gallery: { route: GALLERY, target: `photo-${GUIDE_PHOTO}` },
  send: { route: photoRoute(GUIDE_PHOTO), target: 'send' },
  done: { route: ANNA_THREAD, target: null },
};
// Rozmowa z Pomocnikiem przed prowadzeniem: 'start' (ekran aplikacji albo Pomocnik bez pytania), 'listening'
// („Słucham…” przez LISTEN_MS), 'asked' (pytanie i odpowiedź, „Zaczynamy”).
const TALK = ['start', 'listening', 'asked'];
export const LISTEN_MS = 1500;
// Telefon z sali: SMS, który miał przyjść w trakcie Pomocnika, przychodzi tyle po jego końcu.
export const SMS_AFTER_GUIDE_MS = 1500;

// Warstwa prowadzenia (podświetlenie celu albo karta „Gotowe!”) jest na ekranie.
export const guideShown = (state) => Object.hasOwn(GUIDE, state.guide ?? '') && GUIDE[state.guide].route === state.route;
// Pomocnik rozmawia albo prowadzi: automatyczny SMS czeka do końca (ekran aplikacji przed pytaniem się nie liczy).
export const helperBusy = (state) => state.guide !== null && state.guide !== undefined && state.guide !== 'start';

// Tekst czytany na głos w bieżącym etapie: odpowiedź Pomocnika, polecenie kroku albo „Gotowe!”; poza tym null.
export function guideSpeech(state) {
  if (state.guide === 'asked' && state.route === HELPER) return COPY.helperAnswer;
  if (!guideShown(state)) return null;
  return state.guide === 'done' ? COPY.guideDone : COPY.guideSteps[state.guide];
}

export const HELPER_STEPS = ['help-app', 'help-ask', 'help-messages', 'help-anna', 'help-add', 'help-gallery',
  'help-send', 'help-sent'];
export const HELPER_STEP_LABELS = COPY.helperStepLabels;

// Pola, którymi krok Pomocnika różni się od initialState(). Krok rozpoznaje para trasa + etap (helperStepOf).
const HELPER_STEP_STATES = {
  'help-app': { route: HOME, guide: 'start' },
  'help-ask': { route: HELPER, guide: 'asked' },
  'help-messages': { route: LAUNCHER, guide: 'messages' },
  'help-anna': { route: INBOX, guide: 'anna' },
  'help-add': { route: ANNA_THREAD, guide: 'add' },
  'help-gallery': { route: GALLERY, guide: 'gallery' },
  'help-send': { route: photoRoute(GUIDE_PHOTO), guide: 'send' },
  'help-sent': { route: ANNA_THREAD, guide: 'done', photoSent: GUIDE_PHOTO },
};

export function stateForHelperStep(step) {
  if (!HELPER_STEPS.includes(step)) throw new RangeError(`Nieznany krok Pomocnika: ${step}`);
  return { ...initialState(), ...HELPER_STEP_STATES[step] };
}

export function helperStepOf(state) {
  return HELPER_STEPS.find((step) => {
    const s = HELPER_STEP_STATES[step];
    return s.route === state.route && s.guide === state.guide;
  }) ?? null;
}

// Stan kroku z dowolnej tabeli (polecenia panelu) albo null dla nieznanego kroku.
export function stateForAnyStep(step) {
  if (STEPS.includes(step)) return stateForStep(step);
  if (HELPER_STEPS.includes(step)) return stateForHelperStep(step);
  return null;
}

// Krok dokładnie z tabeli (SMS albo Pomocnik) albo null.
export const exactStep = (state) => stepOf(state) ?? helperStepOf(state);

// Kotwica Pomocnika: krok z tabeli, a poza nią ekrany tylko Pomocnika (galeria, podgląd, rozmowa z Anną po wysłaniu)
// i rozmowa z Pomocnikiem w toku. Inaczej null (kotwica scenariusza SMS).
function helperAnchor(state) {
  const exact = helperStepOf(state);
  if (exact) return exact;
  const { route, guide } = state;
  if (route === GALLERY) return 'help-gallery';
  if (photoOf(route)) return 'help-send';
  if (route === ANNA_THREAD && state.photoSent) return 'help-sent';
  if (TALK.includes(guide) && route === HELPER) return 'help-ask';
  return null;
}

// Pomocnik po zmianie trasy. Prowadzenie: trasa następnego etapu (dotknięty cel) → następny etap; każda inna zmiana
// trasy (pasek nawigacji, Wstecz przeglądarki, skok panelu) kończy prowadzenie. Wejście do Pomocnika zaczyna rozmowę
// od nowa, a powrót z niego na ekran aplikacji zostawia ją na starcie; inna trasa ją kończy.
function followGuide(prev, next) {
  if (next.route === prev.route) return next;
  const { guide } = prev;
  const at = GUIDE_STEPS.indexOf(guide);
  if (at >= 0) {
    const ahead = GUIDE_STEPS[at + 1] ?? 'done';
    const reached = next.route === GUIDE[ahead].route && (ahead !== 'done' || next.photoSent !== null);
    return { ...next, guide: reached ? ahead : null, guideHint: false };
  }
  const talking = next.route === HELPER || (TALK.includes(guide) && next.route === HOME);
  return { ...next, guide: talking ? 'start' : null, guideHint: false };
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

// Akcje Pomocnika ustawiają etap same; po pozostałych etap wynika ze zmiany trasy (followGuide).
const GUIDE_ACTIONS = new Set(['listen', 'ask', 'startGuide', 'guideMiss', 'endGuide', 'reset']);

export function reduce(state, action) {
  const next = reduceAction(state, action);
  return GUIDE_ACTIONS.has(action.type) ? next : followGuide(state, next);
}

function reduceAction(state, action) {
  switch (action.type) {
    case 'open':
      return enter(state, action.route);
    case 'receiveSms':
      // Przy otwartej liście Wiadomości nowa wiadomość pojawia się na liście, więc bez banera (jak przy wejściu na nią).
      // W trakcie Pomocnika SMS nie przychodzi (telefon z sali czeka z nim do końca, app.js).
      if (state.sms !== 'none' || helperBusy(state)) return { ...state };
      return { ...state, sms: 'unread', banner: state.route !== INBOX };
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
    // Pomocnik: mikrofon („Słucham…”), pytanie (po LISTEN_MS albo podpowiedzią), „Zaczynamy” (pulpit, krok 1),
    // dotknięcie obok celu (podpowiedź, krok bez zmian), „Zakończ pomoc” i „Zakończ” (warstwa znika, ekran zostaje).
    case 'listen':
      return state.route === HELPER ? { ...state, guide: 'listening' } : { ...state };
    case 'ask':
      return state.route === HELPER ? { ...state, guide: 'asked' } : { ...state };
    case 'startGuide':
      return state.route === HELPER && state.guide === 'asked'
        ? { ...enter(state, LAUNCHER), guide: GUIDE_STEPS[0], guideHint: false }
        : { ...state };
    case 'guideMiss':
      return guideShown(state) && GUIDE[state.guide].target ? { ...state, guideHint: true } : { ...state };
    case 'endGuide':
      return { ...state, guide: null, guideHint: false };
    // „Wyślij” w podglądzie: zdjęcie idzie do Anny, wracamy do rozmowy z nim.
    case 'sendPhoto': {
      const photo = photoOf(state.route);
      return photo ? { ...enter(state, ANNA_THREAD), photoSent: photo } : { ...state };
    }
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
  if (route === HELPER) return { type: 'open', route: HOME };
  if (route.startsWith('#/thread/')) return { type: 'open', route: INBOX };
  if (route === GALLERY) return { type: 'open', route: ANNA_THREAD };
  if (photoOf(route)) return { type: 'open', route: GALLERY };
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
  if (!prev.photoSent && next.photoSent) events.push(EV.PHOTO_SENT);
  return events;
}

// Zdarzenie dla widoku demo: tylko rodzaj oszustwa, bez treści SMS-a i numeru nadawcy. Wysłane zdjęcie: samo
// zdarzenie, bez zdjęcia.
export function makeEvent(type, extra = {}) {
  if (type === EV.PHOTO_SENT) return { type, at: new Date().toISOString() };
  return { type, scamType: SCAM_SMS.scamType, openedLink: false, at: new Date().toISOString(), ...extra };
}
