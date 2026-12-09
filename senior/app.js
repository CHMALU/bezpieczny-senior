// Aplikacja seniora: stan w pamięci (przeładowanie = od nowa), trasa w location.hash, ekrany jako
// render(state, env) -> string. Każda zmiana stanu idzie przez dispatch(): reduce → adres → widok.
import { initialState, reduce } from '../shared/scenario.js';
import { renderStatusBar, updateClock, CLOCK_REFRESH_MS } from './parts/statusbar.js';
import * as launcher from './screens/launcher.js';
import * as home from './screens/home.js';
import * as helper from './screens/helper.js';

const SCREENS = new Map([['launcher', launcher], ['home', home], ['helper', helper]]);
const LAUNCHER = '#/launcher';
// Trasy, od których wolno zacząć po wczytaniu strony; każda inna, jej brak albo trasa bez ekranu → pulpit.
const ENTRY_ROUTES = ['#/launcher', '#/home', '#/helper', '#/inbox'];

// Przyciski [data-action] → akcje; handler dostaje kliknięty element (np. do odczytu data-id).
const ACTIONS = {
  'open-app': () => dispatch({ type: 'open', route: '#/home' }),
  'open-helper': () => dispatch({ type: 'open', route: '#/helper' }),
  back: () => history.back(),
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

function dispatch(action, { replace = false } = {}) {
  state = reduce(state, action);
  syncHash(replace);
  render();
}

// Jedyne miejsce, które zmienia adres: nowa trasa dodaje wpis historii, replace zastępuje bieżący.
function syncHash(replace) {
  if (location.hash === state.route) return;
  if (replace) location.replace(state.route);
  else location.hash = state.route;
}

function render() {
  const screen = screenFor(state.route);
  root.dataset.surface = screen.surface ?? 'app';
  view.innerHTML = screen.render(state, { ...env, now: new Date() });
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const name = target?.dataset.action;
  if (name && Object.hasOwn(ACTIONS, name)) ACTIONS[name](target);
});

// Wstecz, Dalej albo ręczna zmiana adresu. Własne zmiany z syncHash mają już trasę ze stanu i są pomijane.
// Przeglądarka już stoi na nowym wpisie, więc ewentualne przekierowanie (np. na pulpit) go zastępuje.
window.addEventListener('hashchange', () => {
  if (location.hash === state.route) return;
  dispatch({ type: 'open', route: screenFor(location.hash) ? location.hash : LAUNCHER }, { replace: true });
});

syncHash(true);
render();
setInterval(() => updateClock(clock, new Date()), CLOCK_REFRESH_MS);
