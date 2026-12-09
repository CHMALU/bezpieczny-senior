// Aplikacja seniora: stan w pamięci (przeładowanie = od nowa), trasa w location.hash, ekrany jako
// render(state, env) -> string. Każda zmiana stanu idzie przez dispatch(): reduce → adres → widok.
import { initialState, reduce } from '../shared/scenario.js';
import { renderStatusBar, updateClock, CLOCK_REFRESH_MS } from './parts/statusbar.js';
import * as launcher from './screens/launcher.js';
import * as home from './screens/home.js';
import * as helper from './screens/helper.js';

const SCREENS = new Map([['launcher', launcher], ['home', home], ['helper', helper]]);
const LAUNCHER = '#/launcher';
const HOME = '#/home';
// Trasy, od których wolno zacząć po wczytaniu strony; każda inna, jej brak albo trasa bez ekranu → pulpit.
const ENTRY_ROUTES = ['#/launcher', '#/home', '#/helper', '#/inbox'];

// Przyciski [data-action] → akcje; handler dostaje kliknięty element (np. do odczytu data-id).
const ACTIONS = {
  'open-app': () => dispatch({ type: 'open', route: HOME }),
  'open-helper': () => dispatch({ type: 'open', route: '#/helper' }),
  // Cofa o jeden ekran w aplikacji, nigdy z niej nie wychodzi: bez własnych wpisów wstecz → ekran główny w miejscu.
  back: () => (depth > 0 ? history.back() : dispatch({ type: 'open', route: HOME }, { replace: true })),
};

const screenFor = (route) => SCREENS.get(/^#\/([\w-]+)/.exec(route)?.[1]) ?? null;

const params = new URLSearchParams(location.search);
const env = {
  demo: params.has('demo'),
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  voiceAvailable: false, // głos dochodzi w zadaniu 6
};

const root = document.getElementById('app');
root.innerHTML = `${renderStatusBar(new Date())}<main class="view"></main>`;
const view = root.querySelector('.view');
const clock = root.querySelector('[data-clock]');

const entry = location.hash;
let state = { ...initialState(), route: ENTRY_ROUTES.includes(entry) && screenFor(entry) ? entry : LAUNCHER };

// Każdy wpis historii aplikacji niesie głębokość (history.state.depth): 0 = wpis, od którego aplikacja ruszyła po
// wczytaniu, n = n-ty wpis nad nim. Wstecz i Dalej przeglądarki czytają ją z wpisu, więc licznik nie dryfuje.
let depth = 0;

function dispatch(action, { replace = false } = {}) {
  state = reduce(state, action);
  syncHash(replace);
  render();
}

// Jedyne miejsce, które zmienia adres: nowa trasa dodaje wpis historii, replace zastępuje bieżący.
// pushState/replaceState nie wywołują hashchange, więc onHistoryMove widzi tylko ruchy przeglądarki.
function syncHash(replace) {
  if (location.hash === state.route) return;
  if (replace) history.replaceState({ depth }, '', state.route);
  else history.pushState({ depth: ++depth }, '', state.route);
}

// Wpis bez głębokości dodała przeglądarka (ręczna zmiana adresu) nad bieżącym wpisem.
function syncDepth() {
  const saved = history.state?.depth;
  if (Number.isInteger(saved)) depth = saved;
  else history.replaceState({ depth: ++depth }, '');
}

function render() {
  const screen = screenFor(state.route);
  root.dataset.surface = screen.surface ?? 'app';
  view.innerHTML = screen.render(state, { ...env, now: new Date() });
}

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
  if (location.hash === state.route) return;
  dispatch({ type: 'open', route: screenFor(location.hash) ? location.hash : LAUNCHER }, { replace: true });
}
window.addEventListener('popstate', onHistoryMove);
window.addEventListener('hashchange', onHistoryMove);

history.replaceState({ depth }, '', state.route);
render();
setInterval(() => updateClock(clock, new Date()), CLOCK_REFRESH_MS);
