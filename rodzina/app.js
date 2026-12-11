// Aplikacja rodziny na telefonie Anny (córki). Słucha magistrali (shared/bus.js) i pokazuje powiadomienia Androida
// o tym, co dzieje się na telefonie mamy: tylko rodzaj zdarzenia, nigdy treść SMS-a ani numer nadawcy. „Zadzwoń do
// Anny” u seniorki → ekran połączenia przychodzącego (kończy się, gdy mama się rozłączy). Reset z panelu czyści
// powiadomienia. „Zdalna pomoc”: prośba do mamy (REMOTE_EV.REQUEST), po jej zgodzie ekran „Ekran mamy” z podglądem
// i dotykaniem (rodzina/mirror.js). Stan w rodzina/state.js; tu tylko widok (przerysowanie ekranu, gdy zmienił się
// jego HTML). Rozmiary jak w zwykłej aplikacji (rodzina.css), nie jak w aplikacji seniorki.
import { createBus, CMD, EV } from '../shared/bus.js';
import { keyEventCommand } from '../shared/keys.js';
import { COPY } from '../shared/data.js';
import { FAMILY_COPY as T, MAMA, scamLabel, plural } from '../shared/data-rodzina.js';
import { icon, shieldMark } from '../senior/parts/icons.js';
import { renderStatusBar, updateClock, formatClock, CLOCK_REFRESH_MS } from '../senior/parts/statusbar.js';
import { renderNavBar } from '../senior/parts/navbar.js';
import { REMOTE_COPY as R } from '../shared/data-zdalna.js';
import { REMOTE_EV } from '../shared/remote.js';
import { familyReduce, initialFamilyState, LISTENED } from './state.js';
import { renderRemote, mountMirror } from './mirror.js';

const demo = new URLSearchParams(location.search).has('demo');
// Powiadomienie u góry ekranu (heads-up) znika po HEADS_MS; zostaje na liście. W widoku demo (?demo=1) zostaje do
// następnego kroku seniorki: puenta kroku nie znika, zanim prowadzący przejdzie do telefonu Anny.
export const HEADS_MS = 7000;
// Krótki komunikat na dole ekranu (snackbar), np. „Zdalna pomoc zakończona.”.
const SNACK_MS = 4000;
// Połączenie wychodzące: „Łączenie…”, potem licznik czasu.
const CONNECT_MS = 2000;

// Ikony tylko tej aplikacji (ta sama siatka i obrys co senior/parts/icons.js).
const OWN_ICONS = {
  remote: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>'
    + '<path d="M10 8.5l4 2-4 2z"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.75"/>'
    + '<path d="M20.5 16l-5-5-8 8"/>',
  question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5"/>'
    + '<path d="M12 16.6h.01" stroke-width="2.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  // Prywatność („Nie widzisz treści…”): przekreślone oko.
  hidden: '<path d="M2.75 12S6.25 5.75 12 5.75 21.25 12 21.25 12 17.75 18.25 12 18.25 2.75 12 2.75 12z"/>'
    + '<circle cx="12" cy="12" r="2.75"/><path d="M4.5 4.5l15 15"/>',
};
const ownIcon = (name) => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
  + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${OWN_ICONS[name]}</svg>`;

const NOTICE_ICON = {
  sms: icon('warning'), link: icon('blocked'), reported: icon('check'), antyai: ownIcon('question'),
  photo: ownIcon('photo'),
};

const timeOf = (notice) => formatClock(notice.at ? new Date(notice.at) : new Date());

const root = document.getElementById('app');
root.innerHTML = `${renderStatusBar(new Date())}<div class="heads" data-heads role="status"></div>`
  + `<main class="view"></main><div class="snack" data-snack role="status"></div>${renderNavBar()}`;
const heads = root.querySelector('[data-heads]');
const snack = root.querySelector('[data-snack]');
const view = root.querySelector('.view');
const clock = root.querySelector('[data-clock]');
const bus = createBus();
let state = initialFamilyState();

// Notatka pod przyciskami: czekanie na zgodę mamy (neutralnie, jeszcze nic się nie udało) albo odmowa. Koniec
// zdalnej pomocy to krótki komunikat na dole ekranu (showSnack), nie stała notatka.
const REMOTE_NOTE = {
  asking: `<p class="remote-note" data-remote-note>${ownIcon('clock')}<span><strong>${T.remoteSent}</strong> `
    + `${T.remoteHint}</span></p>`,
  declined: `<p class="remote-note remote-note--declined" data-remote-note><span><strong>${R.declined}</strong> `
    + `${R.declinedHint}</span></p>`,
};

// Wiersz listy powiadomień: ikona rodzaju, tytuł, opis, pod nimi godzina (tytuł mieści się w jednym wierszu także
// przy większym piśmie). Najnowszy ma tło „nowe”.
const renderNotice = (n, i) => `<li class="notice notice--${n.kind}${i === 0 ? ' notice--new' : ''}" `
  + `data-notice="${n.kind}"><span class="notice__icon">${NOTICE_ICON[n.kind]}</span>`
  + `<span class="notice__body"><span class="notice__title">${n.title}</span>`
  + `<span class="notice__text">${n.text}</span><time class="notice__time">${timeOf(n)}</time></span></li>`;

// Pusty stan: ten sam wiersz w tej samej karcie „Dziś” co powiadomienie (pierwsze powiadomienie zajmuje jego miejsce),
// z ✓ zamiast znaku zdarzenia.
const EMPTY_NOTICE = `<div class="notice notice--calm"><span class="notice__icon">${icon('check')}</span>`
  + `<span class="notice__body"><span class="notice__title">${T.noticesEmptyTitle}</span>`
  + `<span class="notice__text">${T.noticesEmpty}</span></span></div>`;

// Oszustwo zatrzymane dziś: powiadomienie o SMS-ie, linku albo zgłoszeniu (jak „Dziś zatrzymano 1 oszustwo.” u mamy).
const SCAM_KINDS = new Set(['sms', 'link', 'reported']);

// Ten tydzień: liczba sprawdzonych wiadomości, pod nią kropka za każdą (wykres jednostkowy, bez wymyślonego rozkładu
// na dni): zwykłe morskie, zatrzymane oszustwa czerwone na końcu, więc nowe oszustwo dochodzi jako ostatnia kropka.
// Kropki są ozdobą dla oka (liczby niesie tekst), legenda pod nimi ma tę samą czerwoną kropkę.
function renderWeek(week) {
  const stopped = Math.min(week.stopped, week.checked);
  const dots = '<span class="week__dot"></span>'.repeat(week.checked - stopped)
    + '<span class="week__dot week__dot--stopped"></span>'.repeat(stopped);
  const count = (value, forms) => `<span><strong>${value}</strong> ${plural(value, forms)}</span>`;
  return `<div class="week__card">
      <p class="week__total">${count(week.checked, T.weekChecked)}</p>
      <div class="week__dots" aria-hidden="true">${dots}</div>
      <p class="week__stopped"><span class="week__dot week__dot--stopped" aria-hidden="true"></span>`
    + `${count(week.stopped, T.weekStopped)}</p>
      <p class="week__helper">${icon('help')}${count(week.helper, T.weekHelper)}</p>
    </div>`;
}

function renderHome(s) {
  const asking = s.remote === 'asking';
  const notices = s.notices.length
    ? `<ul class="notices__list">${s.notices.map(renderNotice).join('')}</ul>` : EMPTY_NOTICE;
  const stoppedToday = s.notices.some((n) => SCAM_KINDS.has(n.kind));
  return `<section data-screen="family-home" class="screen home">
  <header class="appbar">${shieldMark()}<span class="appbar__name">${T.appName}</span></header>
  <section class="mama" aria-labelledby="mama-name">
    <div class="mama__head">
      <span class="avatar" aria-hidden="true">${MAMA.initial}</span>
      <h1 class="mama__name" id="mama-name">${MAMA.name}</h1>
    </div>
    <p class="shield-state">${shieldMark()}<span class="shield-state__text">`
    + `<strong class="shield-state__title">${T.shieldTitle}</strong>`
    + `<span class="shield-state__sub">${stoppedToday ? T.shieldStopped : T.protected}</span></span></p>
    <div class="mama__actions">
      <button type="button" class="btn" data-action="call-mama">${icon('phone')}<span>${T.btnCallMama}</span></button>
      <button type="button" class="btn btn--tonal" data-action="remote-help"${asking ? ' aria-disabled="true"' : ''}>`
    + `${ownIcon('remote')}<span>${asking ? T.btnRemoteSent : T.btnRemote}</span></button>
    </div>
    ${REMOTE_NOTE[s.remote] ?? ''}
  </section>
  <section class="notices" aria-labelledby="notices-title">
    <div class="notices__head"><h2 id="notices-title">${T.noticesTitle}</h2>`
    + `<span class="notices__day">${T.noticesToday}</span></div>
    <div class="notices__card">${notices}</div>
    <p class="notices__privacy">${ownIcon('hidden')}<span>${T.privacy}</span></p>
  </section>
  <section class="week" aria-labelledby="week-title">
    <h2 id="week-title">${T.weekTitle}</h2>
    ${renderWeek(s.week)}
  </section>
  ${demo ? '' : `<p class="footer">${COPY.footer}</p>`}
</section>`;
}

const pad = (n) => String(n).padStart(2, '0');
const duration = (ms) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
};

// Napis pod nazwą: przychodzące → „Połączenie przychodzące”, wychodzące → „Łączenie…” i licznik, w rozmowie licznik.
function callStatus(call, elapsed) {
  if (call.mode === 'incoming') return T.callIncoming;
  if (call.mode === 'outgoing') return elapsed < CONNECT_MS ? T.callConnecting : duration(elapsed - CONNECT_MS);
  return duration(elapsed);
}

// Okrągły przycisk ekranu połączenia z podpisem pod spodem (jak w systemowym ekranie połączenia).
const callButton = (action, name, label) => `<button type="button" class="call-btn call-btn--${action}" `
  + `data-action="${action}"><span class="call-btn__circle">${icon(name)}</span><span>${label}</span></button>`;

// Nazwa zawsze „Mama”; stan (przychodzące, łączenie, czas rozmowy) tylko w napisie pod nią.
function renderCall(call) {
  const context = call.afterScam ? `<p class="call__context">${icon('warning')}`
    + `<span>${T.callAfterScam(scamLabel(call.scamType))}</span></p>` : '';
  const answer = call.mode === 'incoming' ? callButton('answer', 'phone', T.btnAnswer) : '';
  return `<section data-screen="family-call" data-call-mode="${call.mode}" class="screen call">
  <div class="call__who">
    <span class="call__avatar${call.mode === 'incoming' ? ' call__avatar--ringing' : ''}" aria-hidden="true">`
    + `${MAMA.initial}</span>
    <h1 class="call__title">${MAMA.name}</h1>
    <p class="call__status" data-call-status>${callStatus(call, 0)}</p>
    ${context}
  </div>
  <div class="call__actions">
    ${callButton('hang-up', 'hangUp', T.btnHangUp)}
    ${answer}
  </div>
</section>`;
}

// Licznik połączenia: od wejścia w tryb (odebranie albo wybranie numeru).
let callTimer = null;
let callKey = '';

function syncCallTimer() {
  const key = state.call ? `${state.call.from}:${state.call.mode}` : '';
  if (key === callKey) return;
  callKey = key;
  clearInterval(callTimer);
  callTimer = null;
  if (!state.call || state.call.mode === 'incoming') return;
  const started = Date.now();
  callTimer = setInterval(() => {
    const status = view.querySelector('[data-call-status]');
    const text = state.call ? callStatus(state.call, Date.now() - started) : '';
    if (status && status.textContent !== text) status.textContent = text;
  }, 250);
}

// Powiadomienie u góry: najnowsze z listy, gdy przybyło; znika samo (w demo: przy następnym kroku seniorki) albo po
// dotknięciu. headsStep: krok seniorki, w którym przyszło (zdarzenie STEP idzie zaraz po zdarzeniach kroku).
let headsTimer = null;
let lastHeadsId = 0;
let headsStep;

function hideHeads() {
  clearTimeout(headsTimer);
  headsTimer = null;
  heads.innerHTML = '';
}

function onSeniorStep({ step }) {
  if (!demo || !heads.firstElementChild) return;
  if (headsStep === undefined) headsStep = step;
  else if (step !== headsStep) hideHeads();
}

let snackTimer = null;

function showSnack(text) {
  clearTimeout(snackTimer);
  snack.innerHTML = `<p class="snack__text">${text}</p>`;
  snackTimer = setTimeout(() => { snack.innerHTML = ''; }, SNACK_MS);
}

function syncHeads() {
  const latest = state.notices[0];
  if (!latest) {
    lastHeadsId = 0;
    hideHeads();
    return;
  }
  if (latest.id <= lastHeadsId) return;
  lastHeadsId = latest.id;
  heads.innerHTML = `<button type="button" class="heads__card" data-action="dismiss-heads">`
    + `<span class="heads__app" aria-hidden="true">${shieldMark()}<span>${T.appName}</span><span>•</span>`
    + `<span>${T.justNow}</span></span>`
    + `<span class="heads__title">${latest.title}</span><span class="heads__text">${latest.text}</span></button>`;
  clearTimeout(headsTimer);
  headsStep = undefined;
  if (!demo) headsTimer = setTimeout(hideHeads, HEADS_MS);
}

// Ekran przebudowujemy tylko przy zmianie HTML: podgląd ekranu mamy (ramka) nie wczytuje się od nowa przy każdym
// powiadomieniu, a licznik połączenia zostaje. Ostatnia ramka ekranu mamy czeka na podgląd (np. przyszła przed nim).
let shownView = '';
let mirror = null;
let lastFrame = null;

function render() {
  root.dataset.surface = state.call ? 'call' : 'app';
  const remote = !state.call && state.remote === 'active';
  const html = state.call ? renderCall(state.call) : remote ? renderRemote(ownIcon('remote')) : renderHome(state);
  if (state.remote !== 'active') lastFrame = null;
  if (html === shownView) return;
  shownView = html;
  mirror?.destroy();
  mirror = null;
  view.innerHTML = html;
  if (!remote) return;
  mirror = mountMirror(view.firstElementChild, (point) => bus.emit(REMOTE_EV.TAP, point));
  if (lastFrame) mirror.show(lastFrame);
}

function dispatch(action) {
  const next = familyReduce(state, action);
  if (next === state) return;
  // Połączenie i zdalna pomoc (prośba Anny, podgląd ekranu mamy) to działanie Anny: wcześniejsze powiadomienie
  // u góry chowa się (zostaje na liście), nie zasłania nagłówka podglądu.
  const remoteStarted = next.remote !== state.remote && (next.remote === 'asking' || next.remote === 'active');
  if ((next.call && !state.call) || remoteStarted) hideHeads();
  if (next.remote === 'ended' && state.remote !== 'ended') showSnack(R.ended);
  if (next.remote !== 'ended') snack.innerHTML = '';
  state = next;
  render();
  syncCallTimer();
  syncHeads();
}

for (const type of LISTENED) bus.on(type, (payload) => dispatch({ type, payload }));
bus.on(EV.STEP, onSeniorStep);
// Ramki ekranu mamy tylko w trakcie sesji (albo tuż przed nią: zgoda i pierwsza ramka przychodzą razem).
bus.on(REMOTE_EV.FRAME, (frame) => {
  if (state.remote !== 'active' && state.remote !== 'asking') return;
  lastFrame = frame;
  mirror?.show(frame);
});

const ACTIONS = {
  'call-mama': () => dispatch({ type: 'callMama' }),
  // Prośba idzie do mamy tylko raz na wysłanie (drugie dotknięcie „Prośba wysłana” nic nie robi).
  'remote-help': () => {
    const before = state.remote;
    dispatch({ type: 'remoteHelp' });
    if (state.remote === 'asking' && before !== 'asking') bus.emit(REMOTE_EV.REQUEST);
  },
  'remote-end': () => {
    if (state.remote !== 'active') return;
    bus.emit(REMOTE_EV.END, { by: 'anna' });
    dispatch({ type: 'remoteEnd' });
  },
  answer: () => dispatch({ type: 'answer' }),
  'hang-up': () => dispatch({ type: 'hangUp' }),
  'dismiss-heads': hideHeads,
  'nav-home': () => scrollTo(0, 0),
  'nav-back': () => {},
};

root.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button) ACTIONS[button.dataset.action]?.();
});

// W ramce widoku demo klawisze z fokusem w ramce idą do panelu przez magistralę (jak w ramce seniora).
if (demo) {
  const BUS_COMMANDS = { next: CMD.NEXT, prev: CMD.PREV, goto: CMD.GOTO, reset: CMD.RESET };
  document.addEventListener('keydown', (event) => {
    const command = keyEventCommand(event);
    if (!command || !BUS_COMMANDS[command.type]) return;
    event.preventDefault();
    const { type, ...payload } = command;
    bus.emit(BUS_COMMANDS[type], payload);
  });
}

setInterval(() => updateClock(clock, new Date()), CLOCK_REFRESH_MS);
render();
