// Aplikacja seniora: stan w pamięci (przeładowanie = od nowa), trasa w location.hash, ekrany jako
// render(state, env) -> string. Każda zmiana stanu idzie przez commit(): adres → widok → zdarzenia dla widoku demo.
// Kliknięcia i ruchy historii przechodzą przez reduce (dispatch), polecenia panelu ustawiają krok wprost.
import {
  STEPS, initialState, reduce, stateForStep, stepOf, anchorStep, nextStep, prevStep, eventsForTransition, makeEvent,
} from '../shared/scenario.js';
import { createBus, CMD, EV } from '../shared/bus.js';
import { SCAM_SMS } from '../shared/data.js';
import { renderStatusBar, updateClock, CLOCK_REFRESH_MS } from './parts/statusbar.js';
import { renderBanner } from './parts/banner.js';
import * as launcher from './screens/launcher.js';
import * as home from './screens/home.js';
import * as helper from './screens/helper.js';
import * as inbox from './screens/inbox.js';
import * as thread from './screens/thread.js';
import * as blocked from './screens/blocked.js';
import * as call from './screens/call.js';

const LAUNCHER = '#/launcher';
const HOME = '#/home';
const INBOX = '#/inbox';
const BLOCKED = '#/blocked';
const CALL = '#/call';
const SCAM_THREAD = `#/thread/${SCAM_SMS.id}`;

const SCREENS = new Map([
  [LAUNCHER, launcher], [HOME, home], ['#/helper', helper], [INBOX, inbox], [BLOCKED, blocked], [CALL, call],
]);

// Ekran trasy albo null (trasa nieznana, np. '#/helper/x', albo rozmowa, której nie ma).
function screenFor(route) {
  if (SCREENS.has(route)) return SCREENS.get(route);
  const id = /^#\/thread\/([\w-]+)$/.exec(route)?.[1];
  return id && thread.hasThread(id) ? thread : null;
}

// Trasy, od których wolno zacząć po wczytaniu strony; każda inna albo jej brak → pulpit.
const ENTRY_ROUTES = [LAUNCHER, HOME, '#/helper', INBOX];
// Blokady i połączenia nie zostawiamy pod nowym wpisem historii: Wstecz nie może do nich wrócić.
const TRANSIENT = new Set([BLOCKED, CALL]);

// Przyciski [data-action] → akcje; handler dostaje kliknięty element (np. do odczytu data-id).
const ACTIONS = {
  'open-app': () => dispatch({ type: 'open', route: HOME }),
  'open-helper': () => dispatch({ type: 'open', route: '#/helper' }),
  'open-inbox': () => dispatch({ type: 'open', route: INBOX }),
  'open-thread': (el) => dispatch({ type: 'openThread', id: el.dataset.id }),
  'tap-banner': () => dispatch({ type: 'openThread', id: SCAM_SMS.id }),
  'tap-link': () => dispatch({ type: 'tapLink' }),
  'call-anna': () => dispatch({ type: 'call' }),
  // Po rozłączeniu i zgłoszeniu Wstecz nie pokazuje już zamkniętego ekranu.
  'hang-up': () => dispatch({ type: 'hangUp' }, { history: 'return' }),
  'delete-report': () => dispatch({ type: 'deleteAndReport' }, { history: 'return' }),
  // Cofa o jeden ekran w aplikacji, nigdy z niej nie wychodzi: bez własnych wpisów wstecz → ekran główny w miejscu.
  // Z blokady prowadzi do rozmowy, z której ją otwarto.
  back: () => {
    if (state.route === BLOCKED) {
      dispatch({ type: 'open', route: state.returnTo ?? SCAM_THREAD }, { history: 'return' });
    } else if (depth > 0) {
      history.back();
    } else {
      dispatch({ type: 'open', route: HOME }, { history: 'replace' });
    }
  },
};

const params = new URLSearchParams(location.search);
const env = {
  demo: params.has('demo'),
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  voiceAvailable: false, // głos dochodzi w zadaniu 6
};

const root = document.getElementById('app');
root.innerHTML = `${renderStatusBar(new Date())}<div class="banner-slot"></div><main class="view"></main>`;
const bannerSlot = root.querySelector('.banner-slot');
const view = root.querySelector('.view');
const clock = root.querySelector('[data-clock]');
const bus = createBus();

const entry = location.hash;
let state = { ...initialState(), route: ENTRY_ROUTES.includes(entry) ? entry : LAUNCHER };

// Każdy wpis historii aplikacji niesie { depth, prev }: głębokość (0 = wpis, od którego aplikacja ruszyła po
// wczytaniu, n = n-ty wpis nad nim) i trasę wpisu pod nim (null = nieznana). Wstecz i Dalej przeglądarki czytają je
// z wpisu, więc licznik nie dryfuje.
let depth = 0;
// Aplikacja sama cofnęła historię (tryb 'return'): następny ruch historii tylko dopasowuje wpis do stanu.
let returning = false;

function dispatch(action, options) {
  let next = reduce(state, action);
  // Komunikat o zgłoszeniu widać tylko po przyjściu na listę: następna akcja (także Wstecz) go chowa.
  if (state.toast && next.toast) next = reduce(next, { type: 'dismissToast' });
  commit(next, options);
}

// Jedyne wejście nowego stanu. Trasa bez ekranu → pulpit (jedno miejsce dla kliknięć, adresu i poleceń panelu).
function commit(next, { history: mode = 'push' } = {}) {
  const prev = state;
  state = screenFor(next.route) ? next : reduce(next, { type: 'open', route: LAUNCHER });
  syncHash(mode);
  render();
  announce(prev, state);
  scheduleToast(prev, state);
}

// Jedyne miejsce, które zmienia adres. 'push' dodaje wpis (z blokady i połączenia zastępuje bieżący), 'replace'
// zastępuje bieżący, 'return' wraca do trasy, z której przyszliśmy: history.back(), gdy wpis pod bieżącym ma tę
// trasę, inaczej zastępuje bieżący. pushState/replaceState nie wywołują hashchange.
function syncHash(mode) {
  const from = location.hash;
  if (from === state.route) return;
  if (mode === 'return' && depth > 0 && history.state?.prev === state.route) {
    returning = true;
    history.back();
  } else if (mode === 'push' && !TRANSIENT.has(from)) {
    history.pushState({ depth: ++depth, prev: from }, '', state.route);
  } else {
    history.replaceState({ depth, prev: history.state?.prev ?? null }, '', state.route);
  }
}

// Wpis bez głębokości dodała przeglądarka (ręczna zmiana adresu) nad wpisem z bieżącą trasą.
function syncDepth() {
  const saved = history.state?.depth;
  if (Number.isInteger(saved)) depth = saved;
  else history.replaceState({ depth: ++depth, prev: state.route }, '');
}

// Widok przebudowujemy tylko, gdy zmienił się jego HTML (fokus i liczniki ekranu zostają). Ekran może mieć
// mount(section, env) -> sprzątanie, np. licznik połączenia; baner ma stałe miejsce nad widokiem.
let shownView = null;
let shownBanner = '';
let unmount = null;

function render() {
  const screen = screenFor(state.route);
  const screenEnv = { ...env, now: new Date() };
  const html = screen.render(state, screenEnv);
  root.dataset.surface = screen.surface ?? 'app';
  if (html !== shownView) {
    unmount?.();
    view.innerHTML = html;
    shownView = html;
    unmount = screen.mount?.(view.firstElementChild, screenEnv) ?? null;
  }
  const banner = renderBanner(state);
  if (banner !== shownBanner) {
    bannerSlot.innerHTML = banner;
    shownBanner = banner;
  }
}

// Zdarzenia dla widoku demo: bez treści SMS-a i numeru nadawcy (makeEvent), potem bieżący krok.
function announce(prev, next) {
  for (const type of eventsForTransition(prev, next)) {
    bus.emit(type, makeEvent(type, type === EV.CALL_STARTED ? { afterScam: next.sms !== 'none' } : {}));
  }
  bus.emit(EV.STEP, { step: stepOf(next) });
}

let toastTimer = null;

function scheduleToast(prev, next) {
  if (prev.toast && next.toast) return;
  clearTimeout(toastTimer);
  toastTimer = next.toast ? setTimeout(() => dispatch({ type: 'dismissToast' }), inbox.TOAST_MS) : null;
}

// Polecenia panelu prezentera. Nieznany krok pomijamy: wyjątek w obsłudze zatrzymałby resztę poleceń.
const goStep = (step) => { if (STEPS.includes(step)) commit(stateForStep(step)); };
bus.on(CMD.GOTO, ({ step }) => goStep(step));
bus.on(CMD.NEXT, () => goStep(nextStep(anchorStep(state))));
bus.on(CMD.PREV, () => goStep(prevStep(anchorStep(state))));
bus.on(CMD.RESET, () => {
  bus.emit(EV.RESET);
  dispatch({ type: 'reset' }, { history: 'replace' });
});

// Podwójne dotknięcie: drugie trafia już w nowy ekran (np. ikona aplikacji → „Pomóż mi” w tym samym miejscu).
// Odrzucamy drugie kliknięcie serii (detail > 1: mysz, dotyk w Chrome) i dotyk w tym samym miejscu tuż po
// poprzednim (np. Safari na iPhonie daje detail = 1 przy każdym dotknięciu). Enter, Spacja i click() mają
// detail = 0 i zawsze przechodzą.
const DOUBLE_TAP_MS = 400;
const DOUBLE_TAP_PX = 40;
let lastPointerDown = null;
let lastTouchTap = null;

document.addEventListener('pointerdown', (event) => {
  lastPointerDown = { type: event.pointerType, x: event.clientX, y: event.clientY, t: event.timeStamp };
}, true);

function isRepeatedTap(event) {
  if (event.detail > 1) return true;
  if (event.detail !== 1 || lastPointerDown?.type !== 'touch') return false;
  const previous = lastTouchTap;
  const tap = lastPointerDown;
  lastTouchTap = tap;
  return previous !== null && tap.t - previous.t < DOUBLE_TAP_MS
    && Math.hypot(tap.x - previous.x, tap.y - previous.y) < DOUBLE_TAP_PX;
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const name = target?.dataset.action;
  if (!name || !Object.hasOwn(ACTIONS, name) || isRepeatedTap(event)) return;
  ACTIONS[name](target);
});

// Wstecz, Dalej albo ręczna zmiana adresu. Przeglądarka już stoi na nowym wpisie, więc ewentualne przekierowanie
// (np. na pulpit) go zastępuje. popstate łapie też przejście między wpisami z tą samą trasą (bez hashchange);
// gdy przyjdą oba zdarzenia, drugie nic nie zmienia.
function onHistoryMove() {
  syncDepth();
  if (returning) {
    // Powrót zlecony przez aplikację: stan jest już ustalony, wpis tylko do niego dopasowujemy.
    returning = false;
    if (location.hash !== state.route) history.replaceState(history.state, '', state.route);
    return;
  }
  if (location.hash === state.route) return;
  dispatch({ type: 'open', route: location.hash }, { history: 'replace' });
}
window.addEventListener('popstate', onHistoryMove);
window.addEventListener('hashchange', onHistoryMove);

history.replaceState({ depth, prev: null }, '', state.route);
render();
bus.emit(EV.STEP, { step: stepOf(state) });
setInterval(() => updateClock(clock, new Date()), CLOCK_REFRESH_MS);
