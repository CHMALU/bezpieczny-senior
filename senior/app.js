// Aplikacja seniora: stan w pamięci (przeładowanie = od nowa), trasa w location.hash, ekrany jako
// render(state, env) -> string. Każda zmiana stanu idzie przez commit(): adres → widok → zdarzenia dla widoku demo.
// Kliknięcia i ruchy historii przechodzą przez reduce (dispatch), polecenia panelu ustawiają krok wprost.
// Ruch (wejścia ekranów, pokaz sprawdzania SMS-a) jest tylko warstwą widoku: motion.js i parts/scan.js.
// Głos (shared/voice.js) też: czyta ostrzeżenie, nigdy nie blokuje ani nie opóźnia zmiany stanu.
// Telefon z sali (bez ?demo) dostaje ekran startowy, SMS sam AUTO_SMS_DELAY_MS po wejściu na pulpit (powiadomienie,
// zanim senior wejdzie do aplikacji) i „Pokaż jeszcze raz” po zakończeniu;
// ukryty reset (przytrzymanie zegara) działa w obu trybach. W ramce widoku demo (?demo) aplikacja sama obsługuje
// klawisze panelu (shared/keys.js), gdy fokus jest w ramce.
import {
  initialState, reduce, stateForAnyStep, exactStep, anchorStep, nextStep, prevStep, eventsForTransition, makeEvent,
  navBackAction, photoRoute, guideShown, guideSpeech, helperBusy, GUIDE, AUTO_SMS_DELAY_MS, LONG_PRESS_MS, LISTEN_MS,
  SMS_AFTER_GUIDE_MS, AI_SETTINGS, FEED_ROUTE, aiWarningShown,
} from '../shared/scenario-antyai.js'; // scenario.js z krokami Trybu Anty-AI (nakładka, zob. ten plik)
import { createBus, CMD, EV } from '../shared/bus.js';
import { keyEventCommand } from '../shared/keys.js';
import { COPY, SCAM_SMS } from '../shared/data.js';
import { createVoice } from '../shared/voice.js';
import { renderStatusBar, updateClock, onLongPress, CLOCK_REFRESH_MS } from './parts/statusbar.js';
import { renderBanner } from './parts/banner.js';
import { renderNavBar } from './parts/navbar.js';
import { renderGuide, mountGuide } from './parts/guide.js';
import { mountRemote } from './parts/remote.js';
import { pillButton } from './parts/button.js';
import { playBannerScan } from './parts/scan.js';
import { reducedMotion, enterScreen } from './motion.js';
import * as startScreen from './screens/start.js';
import * as launcher from './screens/launcher.js';
import * as home from './screens/home.js';
import * as helper from './screens/helper.js';
import * as inbox from './screens/inbox.js';
import * as thread from './screens/thread.js';
import * as blocked from './screens/blocked.js';
import * as call from './screens/call.js';
import * as gallery from './screens/gallery.js';
import * as antyaiSettings from './screens/antyai-settings.js';
import * as feed from './screens/feed.js';
import { AI_COPY } from '../shared/data-antyai.js';

const START = '#/start';
const LAUNCHER = '#/launcher';
const HOME = '#/home';
const INBOX = '#/inbox';
const BLOCKED = '#/blocked';
const CALL = '#/call';
const SCAM_THREAD = `#/thread/${SCAM_SMS.id}`;
const GALLERY = '#/gallery';

const SCREENS = new Map([
  [LAUNCHER, launcher], [HOME, home], ['#/helper', helper], [INBOX, inbox], [BLOCKED, blocked], [CALL, call],
  [GALLERY, gallery], [AI_SETTINGS, antyaiSettings], [FEED_ROUTE, feed],
]);

// Ekran trasy albo null (trasa nieznana, np. '#/helper/x', albo rozmowa czy zdjęcie, których nie ma).
function screenFor(route) {
  if (SCREENS.has(route)) return SCREENS.get(route);
  const id = /^#\/thread\/([\w-]+)$/.exec(route)?.[1];
  if (id) return thread.hasThread(id) ? thread : null;
  const photo = /^#\/gallery\/([\w-]+)$/.exec(route)?.[1];
  return photo && gallery.hasPhoto(photo) ? gallery : null;
}

// Trasy, od których wolno zacząć po wczytaniu strony (demo, PWA); każda inna albo jej brak → pulpit. Telefon z sali
// zaczyna zawsze od ekranu startowego (zob. firstRoute).
const ENTRY_ROUTES = [LAUNCHER, HOME, '#/helper', INBOX];
// Blokady i połączenia nie zostawiamy pod nowym wpisem historii: Wstecz nie może do nich wrócić.
const TRANSIENT = new Set([BLOCKED, CALL]);

// Prostokąt ikony aplikacji w klikniętym przycisku pulpitu (z niego rośnie nowy ekran); kafelek Wiadomości na ekranie
// aplikacji nie ma ikony pulpitu (null: zwykłe wejście ekranu).
const iconRect = (el) => el.querySelector('.app-icon__tile')?.getBoundingClientRect() ?? null;

// Przyciski [data-action] → akcje; handler dostaje kliknięty element (np. do odczytu data-id).
const ACTIONS = {
  // Ekran startowy: na Androidzie najpierw pełny ekran i pion (gdzie się da), potem zawsze pulpit. Ekran startowy
  // znika z historii: Wstecz do niego nie wraca.
  launch: () => {
    if (env.start === 'fullscreen') enterFullscreen();
    dispatch({ type: 'open', route: LAUNCHER }, { history: 'replace' });
  },
  'show-again': () => resetScenario(),
  // Ekran główny i Wiadomości rosną z ikony na pulpicie.
  'open-app': (el) => dispatch({ type: 'open', route: HOME }, { from: iconRect(el) }),
  'open-helper': () => dispatch({ type: 'open', route: '#/helper' }),
  'open-inbox': (el) => dispatch({ type: 'open', route: INBOX }, { from: iconRect(el) }),
  'open-thread': (el) => dispatch({ type: 'openThread', id: el.dataset.id }),
  'tap-banner': () => dispatch({ type: 'openThread', id: SCAM_SMS.id }),
  'tap-link': () => dispatch({ type: 'tapLink' }),
  'call-anna': () => dispatch({ type: 'call' }),
  // Po rozłączeniu i zgłoszeniu Wstecz nie pokazuje już zamkniętego ekranu.
  'hang-up': () => dispatch({ type: 'hangUp' }, { history: 'return' }),
  'delete-report': () => dispatch({ type: 'deleteAndReport' }, { history: 'return' }),
  // 🔊 czyta zawsze, także gdy panel wyłączył czytanie automatyczne (dotknięcie to wyraźna prośba).
  speak: () => voice.speak(COPY.warningSpeech),
  // Cofa o jeden ekran w aplikacji, nigdy z niej nie wychodzi: bez własnych wpisów wstecz → ekran główny w miejscu.
  // Z blokady prowadzi do rozmowy, z której ją otwarto (ta sama reguła co systemowe Wstecz, navBackAction).
  back: () => {
    if (state.route === BLOCKED) {
      dispatch(navBackAction(state), { history: 'return' });
    } else if (depth > 0) {
      history.back();
    } else {
      dispatch({ type: 'open', route: HOME }, { history: 'replace' });
    }
  },
  // Pasek nawigacji (parts/navbar.js). „Ekran główny”: pulpit z każdego ekranu (na pulpicie nic); wpis blokady
  // i połączenia zastępuje jak zwykle TRANSIENT, a wyjście z połączenia kończy rundę jak „Rozłącz” (enter()).
  'nav-home': () => {
    if (state.route !== LAUNCHER) dispatch({ type: 'open', route: LAUNCHER });
    else if (state.guide) dispatch({ type: 'endGuide' });
  },
  // Systemowe Wstecz: jawna mapa ekranów (navBackAction) w trybie 'return' jak „Rozłącz”, więc Wstecz przeglądarki
  // nie pokaże potem zamkniętego połączenia ani blokady.
  'nav-back': () => {
    const action = navBackAction(state);
    if (action) dispatch(action, { history: 'return' });
    else if (state.guide) dispatch({ type: 'endGuide' });
  },
  // Pomocnik: mikrofon tylko udaje słuchanie (bez getUserMedia), po LISTEN_MS pytanie jak z podpowiedzi.
  listen: () => {
    dispatch({ type: 'listen' });
    clearTimeout(listenTimer);
    listenTimer = setTimeout(() => {
      if (state.guide === 'listening') dispatch({ type: 'ask' });
    }, LISTEN_MS);
  },
  ask: () => dispatch({ type: 'ask' }),
  'start-guide': () => dispatch({ type: 'startGuide' }),
  'end-guide': () => dispatch({ type: 'endGuide' }),
  'guide-speak': () => voice.speak(guideSpeech(state) ?? ''),
  'add-photo': () => dispatch({ type: 'open', route: GALLERY }),
  'pick-photo': (el) => dispatch({ type: 'open', route: photoRoute(el.dataset.id) }),
  // Po wysłaniu podgląd znika z historii (Wstecz przeglądarki nie wraca do wysłanego zdjęcia).
  'send-photo': () => dispatch({ type: 'sendPhoto' }, { history: 'replace' }),
  // Tryb Anty-AI: karta na ekranie aplikacji i poziom w ustawieniach; tablica z ikony „Facebook” na pulpicie: miękka
  // etykieta, nakładka na filmie-reklamie („Dlaczego?”, „Zapytaj rodzinę”, „Ukryj reklamę”, 🔊), „Pokaż mimo to”.
  'ai-open-settings': () => dispatch({ type: 'open', route: AI_SETTINGS }),
  'open-feed': (el) => dispatch({ type: 'open', route: FEED_ROUTE }, { from: iconRect(el) }),
  'ai-level': (el) => keepFocus(el, () => dispatch({ type: 'ai.level', level: el.dataset.level })),
  'ai-soft': (el) => keepFocus(el, () => dispatch({ type: 'ai.soft' })),
  'ai-why': (el) => keepFocus(el, () => dispatch({ type: 'ai.why' })),
  'ai-ask': () => dispatch({ type: 'ai.ask' }),
  'ai-hide': () => dispatch({ type: 'ai.hide' }),
  'ai-reveal': () => dispatch({ type: 'ai.reveal' }),
  'ai-speak': () => voice.speak(AI_COPY.speech),
};
let listenTimer = null;

// Przycisk, który przebudowuje ekran (np. „Dlaczego?”): fokus z klawiatury wraca na ten sam przycisk; po kliknięciu
// myszą fokus nie wraca.
function keepFocus(el, run) {
  const focused = el.matches(':focus-visible');
  const level = el.dataset.level ? `[data-level="${el.dataset.level}"]` : '';
  run();
  if (focused) view.querySelector(`[data-action="${el.dataset.action}"]${level}`)?.focus({ preventScroll: true });
}

const params = new URLSearchParams(location.search);
const voice = createVoice();
const env = {
  demo: params.has('demo'),
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: startScreen.isIOS(navigator.userAgent, navigator.maxTouchPoints),
  voiceAvailable: voice.isAvailable(), // odświeżane, gdy przeglądarka wczyta głosy (zob. niżej)
};
// Ekran startowy: 'fullscreen' (Android i reszta), 'ios' albo 'skip' (ramka demo, PWA); w trybie skip go nie ma.
env.start = startScreen.startMode(env);
if (env.start !== 'skip') SCREENS.set(START, startScreen);
// Czytanie automatyczne w trybie demo: domyślnie włączone, przełącza je panel (CMD.VOICE).
let autoRead = true;

const root = document.getElementById('app');
// Pasek nawigacji na końcu: ukrywa go tylko ekran startowy (senior.css), poza tym zawsze ten sam.
root.innerHTML = `${renderStatusBar(new Date())}<div class="banner-slot"></div><main class="view"></main>`
  + `<div class="again-slot"></div><div class="guide-slot"></div>${renderNavBar()}`;
const bannerSlot = root.querySelector('.banner-slot');
const view = root.querySelector('.view');
const againSlot = root.querySelector('.again-slot');
const guideSlot = root.querySelector('.guide-slot');
const clock = root.querySelector('[data-clock]');
const bus = createBus();

// Telefon z sali zaczyna każde wczytanie od ekranu startowego (przeładowanie i tak wychodzi z pełnego ekranu).
const entry = location.hash;
const firstRoute = env.start !== 'skip' ? START : ENTRY_ROUTES.includes(entry) ? entry : LAUNCHER;
let state = { ...initialState(), route: firstRoute };

// Każdy wpis historii aplikacji niesie { depth, prev }: głębokość (0 = wpis, od którego aplikacja ruszyła po
// wczytaniu, n = n-ty wpis nad nim) i trasę wpisu pod nim (null = nieznana). Wstecz i Dalej przeglądarki czytają je
// z wpisu, więc licznik nie dryfuje.
let depth = 0;
// Aplikacja sama cofnęła historię (tryb 'return'): głębokość wpisu, na który ma trafić. Tylko ruch historii, który na
// nim ląduje, jest jej własny i tylko dopasowuje wpis do stanu. W ramce widoku demo historia jest wspólna ze stroną:
// history.back() może cofnąć wpis strony, a ramka nie dostanie popstate. Oczekiwanie znika więc przy najbliższym
// ruchu historii, a ruch na inną głębokość obsługujemy zwykle (wartość logiczna zostałaby i połknęła następne Wstecz).
let returnDepth = null;

// options: history (tryb zmiany adresu, zob. syncHash) i from (prostokąt, z którego rośnie nowy ekran).
function dispatch(action, options) {
  let next = reduce(state, action);
  // Komunikat o zgłoszeniu widać tylko po przyjściu na listę: następna akcja (także Wstecz) go chowa.
  if (state.toast && next.toast) next = reduce(next, { type: 'dismissToast' });
  commit(next, options);
}

// Jedyne wejście nowego stanu. Trasa bez ekranu → pulpit (jedno miejsce dla kliknięć, adresu i poleceń panelu).
function commit(next, { history: mode = 'push', from = null } = {}) {
  const prev = state;
  state = screenFor(next.route) ? next : reduce(next, { type: 'open', route: LAUNCHER });
  syncHash(mode);
  render(from);
  announce(prev, state);
  scheduleToast(prev, state);
  speakForTransition(prev, state);
  startAutoSms(state);
  releaseWaitingSms();
}

// Jedyne miejsce, które zmienia adres. 'push' dodaje wpis (z blokady i połączenia zastępuje bieżący), 'replace'
// zastępuje bieżący, 'return' wraca do trasy, z której przyszliśmy: history.back(), gdy wpis pod bieżącym ma tę
// trasę, inaczej zastępuje bieżący. pushState/replaceState nie wywołują hashchange.
function syncHash(mode) {
  const from = location.hash;
  if (from === state.route) return;
  if (mode === 'return' && depth > 0 && history.state?.prev === state.route) {
    returnDepth = depth - 1;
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
let shownRoute = null;
let shownBanner = false;
let unmount = null;
let unmountBanner = null;
// Obietnica końca wzrostu ekranu z ikony aplikacji; do tego czasu pod rosnącym ekranem zostaje stare tło korzenia.
let growing = null;
// Sprawdzenia w karcie ostrzeżenia odsłaniamy po kolei tylko przy pierwszym wejściu do rozmowy oszustwa
// po przyjściu SMS-a (po „Od nowa” znowu); kolejne wejścia pokazują od razu pełną kartę.
let checksPlayed = false;

// Tło korzenia według bieżącego ekranu (także pod paskiem stanu).
const applySurface = () => { root.dataset.surface = screenFor(state.route).surface ?? 'app'; };

// from: prostokąt, z którego nowy ekran ma wyrosnąć (ikona aplikacji na pulpicie).
function render(from = null) {
  renderView(from);
  renderBannerSlot();
  renderAgainSlot();
  renderGuideSlot();
}

function renderView(from) {
  const screen = screenFor(state.route);
  if (state.sms === 'none') checksPlayed = false;
  const screenEnv = {
    ...env, now: new Date(), playChecks: !checksPlayed && !reducedMotion(), showAgain: againShown(),
    entered: state.route !== shownRoute, act: (action) => dispatch(action),
  };
  const html = screen.render(state, screenEnv);
  if (html !== shownView) {
    unmount?.();
    view.innerHTML = html;
    shownView = html;
    const section = view.firstElementChild;
    // Wejście animujemy tylko przy zmianie trasy: przebudowa tego samego ekranu (np. licznik „1”) jest bez ruchu
    // i kończy ewentualny wzrost (nowy element już nie rośnie).
    const grow = state.route !== shownRoute ? enterScreen(section, from) : null;
    growing = grow;
    grow?.then(() => {
      if (growing !== grow) return;
      growing = null;
      applySurface();
    });
    unmount = screen.mount?.(section, screenEnv) ?? null;
  }
  shownRoute = state.route;
  if (state.route === SCAM_THREAD) checksPlayed = true;
  if (!growing) applySurface();
}

// Baner dostaje pokaz sprawdzania (scan.js) przy każdym pojawieniu się; bez ruchu od razu wynik. W trakcie
// prowadzenia Pomocnika baner się chowa (nie zasłania celu ani karty) i wraca po jego końcu.
function renderBannerSlot() {
  const show = state.banner && !guideShown(state);
  if (show === shownBanner) return;
  unmountBanner?.();
  bannerSlot.innerHTML = renderBanner({ ...state, banner: show });
  unmountBanner = show && !reducedMotion() ? playBannerScan(bannerSlot.firstElementChild) : null;
  shownBanner = show;
}

// Warstwa prowadzenia Pomocnika (parts/guide.js): przebudowa tylko przy zmianie jej HTML.
let shownGuide = '';
let unmountGuide = null;

function renderGuideSlot() {
  const html = renderGuide(state, env);
  if (html === shownGuide) return;
  unmountGuide?.();
  guideSlot.innerHTML = html;
  shownGuide = html;
  unmountGuide = html ? mountGuide(guideSlot.firstElementChild, view) : null;
}

// „Pokaż jeszcze raz”: telefon z sali po zakończeniu scenariusza, na każdym ekranie poza połączeniem, blokadą
// i rozmową oszustwa, dopóki wiadomość jest (po „Rozłącz” stałby dokładnie na „Usuń i zgłoś”, następnym kroku; po
// usunięciu pojawia się na liście). W demo od tego jest „Od nowa” w panelu. Przypięty do dołu okna (widać go bez
// przewijania; strona ma pod nim zapas, więc przewinięta do końca niczego nie chowa). Pulpit stawia go sam nad dokiem
// (env.showAgain), żeby nie zasłaniał ikon.
const againShown = () => !env.demo && state.finished && !TRANSIENT.has(state.route)
  && !(state.route === SCAM_THREAD && state.sms === 'read') && !guideShown(state);
let shownAgain = false;

function renderAgainSlot() {
  const show = againShown() && state.route !== LAUNCHER;
  if (show === shownAgain) return;
  againSlot.innerHTML = show ? `<div class="again">${pillButton('show-again', 'replay', COPY.showAgain)}</div>` : '';
  shownAgain = show;
}

// Zdarzenia dla widoku demo: bez treści SMS-a i numeru nadawcy (makeEvent), potem bieżący krok. Krokiem jest kotwica
// (anchorStep): także poza tabelą kroków (np. Pomocnik, lista po przeczytaniu) panel na projektorze wskazuje krok.
function announce(prev, next) {
  for (const type of eventsForTransition(prev, next)) {
    // makeEvent: zdarzenie Pomocnika (wysłane zdjęcie) bez danych scenariusza SMS.
    bus.emit(type, makeEvent(type, type === EV.CALL_STARTED ? { afterScam: next.sms !== 'none' } : {}));
  }
  bus.emit(EV.STEP, { step: anchorStep(next) });
}

// Wyjście z rozmowy oszustwa ucisza głos. W trybie demo (projektor) ostrzeżenie czyta się samo przy otwarciu SMS-a,
// czyli przy wejściu do rozmowy, zanim był przeczytany (jak pokaz sprawdzania przy pierwszym wejściu); powrót
// z blokady, połączenia czy listy już nie czyta, od tego jest 🔊. Poza trybem demo tylko 🔊: na sali nie może
// mówić 20 telefonów naraz. Bez polskiego głosu speak nic nie robi. Kanał magistrali jest wspólny dla całej
// przeglądarki, więc polecenie panelu dostaje też druga karta z widokiem demo: czyta tylko karta widoczna.
// Pomocnik tak samo: w trybie demo czyta sam odpowiedź i każdy krok (tylko widoczna karta), poza nim tylko 🔊; koniec
// Pomocnika ucisza głos.
function speakForTransition(prev, next) {
  const said = guideSpeech(prev);
  const say = guideSpeech(next);
  if (say !== said) {
    if (say && env.demo && autoRead && document.visibilityState === 'visible') voice.speak(say);
    else if (said) voice.cancel();
  }
  if (next.route !== SCAM_THREAD) {
    if (prev.route === SCAM_THREAD) voice.cancel();
  } else if (env.demo && autoRead && prev.sms !== 'read' && document.visibilityState === 'visible') {
    voice.speak(COPY.warningSpeech);
  }
  // Tryb Anty-AI: nakładka na filmie-reklamie czyta się sama tak samo (demo, czytanie włączone, widoczna karta);
  // ukrycie reklamy albo wyjście z tablicy ucisza głos.
  if (aiWarningShown(next) && !aiWarningShown(prev)) {
    if (env.demo && autoRead && document.visibilityState === 'visible') voice.speak(AI_COPY.speech);
  } else if (aiWarningShown(prev) && !aiWarningShown(next)) voice.cancel();
}

let toastTimer = null;

function scheduleToast(prev, next) {
  if (prev.toast && next.toast) return;
  clearTimeout(toastTimer);
  toastTimer = next.toast ? setTimeout(() => dispatch({ type: 'dismissToast' }), inbox.TOAST_MS) : null;
}

// Telefon z sali: SMS przychodzi sam AUTO_SMS_DELAY_MS po pierwszym wejściu w rundzie na ekran telefonu poza ekranem
// startowym (po „Uruchom” pulpit, w PWA ekran z adresu), gdziekolwiek senior wtedy jest: na pulpicie jako
// powiadomienie, w aplikacji ten sam baner. Licznik rusza raz na rundę (kolejne ekrany go nie przesuwają ani nie
// dublują); nową rundę zaczyna reset (stary licznik ginie, nowy rusza od razu, bo reset prowadzi na pulpit).
// W trakcie Pomocnika SMS czeka (smsWaiting) i przychodzi SMS_AFTER_GUIDE_MS po jego końcu.
let autoSmsTimer = null;
let autoSmsStarted = false;
let smsWaiting = false;

function startAutoSms(next) {
  if (env.demo || autoSmsStarted || next.route === START || next.sms !== 'none') return;
  autoSmsStarted = true;
  autoSmsTimer = setTimeout(deliverSms, AUTO_SMS_DELAY_MS);
}

function deliverSms() {
  autoSmsTimer = null;
  if (state.sms !== 'none') return;
  if (helperBusy(state)) smsWaiting = true;
  else dispatch({ type: 'receiveSms' });
}

function releaseWaitingSms() {
  if (!smsWaiting || helperBusy(state)) return;
  smsWaiting = false;
  autoSmsTimer = setTimeout(deliverSms, SMS_AFTER_GUIDE_MS);
}

function stopAutoSms() {
  clearTimeout(autoSmsTimer);
  autoSmsTimer = null;
  autoSmsStarted = false;
  smsWaiting = false;
}

// „Od nowa” w panelu, „Pokaż jeszcze raz” i przytrzymanie zegara: pulpit bez SMS-a, licznik SMS-a od nowa.
function resetScenario() {
  stopAutoSms();
  bus.emit(EV.RESET);
  dispatch({ type: 'reset' }, { history: 'replace' });
}

// Pełny ekran i pion: przeglądarka może odmówić (iPhone, komputer, brak wsparcia) albo rzucić wyjątek, wtedy aplikacja
// działa dalej w karcie. Pion da się zablokować dopiero na pełnym ekranie.
function enterFullscreen() {
  const lockPortrait = () => {
    try {
      window.screen.orientation.lock('portrait').catch(() => {});
    } catch { /* bez blokady obrotu */ }
  };
  try {
    document.documentElement.requestFullscreen().then(lockPortrait).catch(() => {});
  } catch { /* bez pełnego ekranu */ }
}

// Polecenia panelu prezentera. Nieznany krok pomijamy: wyjątek w obsłudze zatrzymałby resztę poleceń. Krok bez SMS-a
// (pulpit) zaczyna rundę od nowa, jak reset.
const goStep = (step) => {
  const next = stateForAnyStep(step);
  if (!next) return;
  if (next.sms === 'none') stopAutoSms();
  commit(next);
};
// Polecenia panelu i klawiszy w kształcie z shared/keys.js ({ type, step }). Wstecz poza tabelą kroków (np. ekran
// aplikacji przed SMS-em) wraca najpierw do samego kroku kotwicy, który panel pokazuje jako bieżący.
const COMMANDS = {
  goto: ({ step }) => goStep(step),
  next: () => goStep(nextStep(anchorStep(state))),
  prev: () => goStep(exactStep(state) ? prevStep(exactStep(state)) : anchorStep(state)),
  reset: () => resetScenario(),
};
bus.on(CMD.GOTO, COMMANDS.goto);
bus.on(CMD.NEXT, COMMANDS.next);
bus.on(CMD.PREV, COMMANDS.prev);
bus.on(CMD.RESET, COMMANDS.reset);
// Panel wczytany po aplikacji przegapił jej pierwsze zdarzenie kroku.
bus.on(CMD.SYNC, () => bus.emit(EV.STEP, { step: anchorStep(state) }));
// W ramce widoku demo klawisze z fokusem w ramce trafiają tutaj, nie do panelu (pilot do slajdów, strzałki).
if (env.demo) {
  document.addEventListener('keydown', (event) => {
    const command = keyEventCommand(event);
    if (!command) return;
    event.preventDefault(); // spacja i PageDown nie przewijają ekranu
    COMMANDS[command.type](command);
  });
}
// Ukryty reset w obu trybach: przytrzymanie zegara na pasku stanu.
onLongPress(clock, LONG_PRESS_MS, resetScenario);
// Przełącznik głosu w panelu: wyłączenie od razu ucisza czytanie. Polecenie bez wartości logicznej pomijamy.
bus.on(CMD.VOICE, ({ enabled }) => {
  if (typeof enabled !== 'boolean') return;
  autoRead = enabled;
  if (!enabled) voice.cancel();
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

// Prowadzenie Pomocnika: dotknięcie obok podświetlonego celu nic nie robi (zatrzymane przed obsługą akcji niżej)
// i pokazuje w karcie podpowiedź. Karta Pomocnika, pasek stanu i pasek nawigacji działają zwykle. Drugie dotknięcie
// serii (np. podwójne na celu trafia już w nowy ekran) bez podpowiedzi.
document.addEventListener('click', (event) => {
  const target = guideShown(state) ? GUIDE[state.guide].target : null;
  if (!target) return;
  const allowed = `[data-guide-target="${target}"], [data-guide-card], [data-navbar], .statusbar`;
  if (event.target.closest?.(allowed)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.detail <= 1) dispatch({ type: 'guideMiss' });
}, true);

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const name = target?.dataset.action;
  if (!name || !Object.hasOwn(ACTIONS, name) || isRepeatedTap(event)) return;
  ACTIONS[name](target);
  // Widok demo: po kliknięciu myszą fokus schodzi z przycisku (jak w panelu, demo/demo.js), więc spacja znaczy
  // „Dalej”, a nie drugie naciśnięcie klikniętego przycisku (np. „Wstecz” paska nawigacji, który się nie przebudowuje).
  // Z klawiatury (detail = 0) fokus zostaje.
  if (env.demo && event.detail > 0) target.blur();
});

// Wstecz, Dalej albo ręczna zmiana adresu. Przeglądarka już stoi na nowym wpisie, więc ewentualne przekierowanie
// (np. na pulpit) go zastępuje. popstate łapie też przejście między wpisami z tą samą trasą (bez hashchange);
// gdy przyjdą oba zdarzenia, drugie nic nie zmienia.
function onHistoryMove() {
  const expected = returnDepth;
  returnDepth = null;
  syncDepth();
  if (expected !== null && depth === expected) {
    // Powrót zlecony przez aplikację: stan jest już ustalony, wpis tylko do niego dopasowujemy.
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
// Zdalna pomoc (parts/remote.js): zgoda, pasek „Anna widzi Pani ekran”, ramki dla telefonu Anny i jej dotknięcia.
mountRemote(root);
bus.emit(EV.STEP, { step: anchorStep(state) });
startAutoSms(state); // PWA zaczyna od razu na ekranie telefonu (pulpit albo ekran z adresu), bez ekranu startowego
// Głosy dochodzą później (Chrome wczytuje je w tle) albo znikają: 🔊 pojawia się lub znika w otwartej rozmowie.
voice.onAvailabilityChange((available) => {
  env.voiceAvailable = available;
  render();
});
// Niektóre przeglądarki czytają dalej po zamknięciu albo przeładowaniu strony.
window.addEventListener('pagehide', () => voice.cancel());
// Jeden zegar dla paska stanu i ekranu, który pokazuje godzinę (zegar na pulpicie).
setInterval(() => {
  const now = new Date();
  updateClock(clock, now);
  screenFor(state.route).tick?.(view.firstElementChild, now);
}, CLOCK_REFRESH_MS);

// Praca bez internetu: service worker z katalogu głównego strony (../sw.js, zasięg na obie strony). Rejestracja po
// wczytaniu, żeby nie zabierać łącza plikom ekranu. Jej błąd (brak wsparcia, zablokowana pamięć, Playwright blokuje
// service workery) niczego nie psuje: aplikacja od service workera nie zależy.
if ('serviceWorker' in navigator) {
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url));
    } catch { /* bez pracy offline */ }
  });
}
