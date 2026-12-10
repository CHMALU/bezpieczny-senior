// Aplikacja rodziny na telefonie Anny (córki). Słucha magistrali (shared/bus.js) i pokazuje powiadomienia Androida
// o tym, co dzieje się na telefonie mamy: tylko rodzaj zdarzenia, nigdy treść SMS-a ani numer nadawcy. „Zadzwoń do
// Anny” u seniorki → ekran „Mama dzwoni” (kończy się, gdy mama się rozłączy). Reset z panelu czyści powiadomienia.
// „Zdalna pomoc”: prośba do mamy (REMOTE_EV.REQUEST), po jej zgodzie ekran „Ekran mamy” z podglądem i dotykaniem
// (rodzina/mirror.js). Stan w rodzina/state.js; tu tylko widok (przerysowanie ekranu, gdy zmienił się jego HTML).
import { createBus, CMD } from '../shared/bus.js';
import { keyEventCommand } from '../shared/keys.js';
import { COPY } from '../shared/data.js';
import { FAMILY_COPY as T, MAMA, scamLabel } from '../shared/data-rodzina.js';
import { icon, shieldMark } from '../senior/parts/icons.js';
import { renderStatusBar, updateClock, formatClock, CLOCK_REFRESH_MS } from '../senior/parts/statusbar.js';
import { renderNavBar } from '../senior/parts/navbar.js';
import { REMOTE_COPY as R } from '../shared/data-zdalna.js';
import { REMOTE_EV } from '../shared/remote.js';
import { familyReduce, initialFamilyState, LISTENED } from './state.js';
import { renderRemote, mountMirror } from './mirror.js';

const demo = new URLSearchParams(location.search).has('demo');
// Powiadomienie u góry ekranu (heads-up) znika po HEADS_MS; zostaje na liście.
export const HEADS_MS = 7000;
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
  + `<main class="view"></main>${renderNavBar()}`;
const heads = root.querySelector('[data-heads]');
const view = root.querySelector('.view');
const clock = root.querySelector('[data-clock]');
const bus = createBus();
let state = initialFamilyState();

// Notatka pod przyciskami: prośba wysłana, mama odmówiła albo pomoc się skończyła.
const REMOTE_NOTE = {
  asking: `<p class="remote-note" data-remote-note><strong>${T.remoteSent}</strong> ${T.remoteHint}</p>`,
  declined: `<p class="remote-note remote-note--declined" data-remote-note><strong>${R.declined}</strong> `
    + `${R.declinedHint}</p>`,
  ended: `<p class="remote-note" data-remote-note><strong>${R.ended}</strong></p>`,
};

function renderHome(s) {
  const asking = s.remote === 'asking';
  const notices = s.notices.length
    ? `<ul class="notices__list">${s.notices.map((n) => `<li class="notice notice--${n.kind}" data-notice="${n.kind}">`
      + `<span class="notice__icon">${NOTICE_ICON[n.kind]}</span>`
      + `<p class="notice__text">${n.text}</p><time class="notice__time">${timeOf(n)}</time></li>`).join('')}</ul>`
    : `<p class="notices__empty">${T.noticesEmpty}</p>`;
  const stat = (value, label) => `<div class="stat"><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<section data-screen="family-home" class="screen home">
  <header class="appbar">${shieldMark()}<span class="appbar__name">${T.appName}</span>`
    + `<span class="appbar__role">${T.appRole}</span></header>
  <div class="card mama">
    <div class="mama__head">
      <span class="avatar" aria-hidden="true">${MAMA.initial}</span>
      <div>
        <h1 class="mama__name">${MAMA.name}</h1>
        <p class="mama__status">${shieldMark('mama__mark')}<span>${T.protected}</span></p>
      </div>
    </div>
    <p class="mama__hint">${T.protectedHint}</p>
    <div class="mama__actions">
      <button type="button" class="btn" data-action="call-mama">${icon('phone')}<span>${T.btnCallMama}</span></button>
      <button type="button" class="btn btn--secondary" data-action="remote-help">`
    + `${asking ? icon('check') : ownIcon('remote')}<span>${asking ? T.btnRemoteSent : T.btnRemote}</span>`
    + `</button>
    </div>
    ${REMOTE_NOTE[s.remote] ?? ''}
  </div>
  <section class="notices" aria-labelledby="notices-title">
    <h2 id="notices-title">${T.noticesTitle}</h2>
    ${notices}
    <p class="notices__privacy">${T.privacy}</p>
  </section>
  <section class="week" aria-labelledby="week-title">
    <h2 id="week-title">${T.weekTitle}</h2>
    <dl class="week__grid">${stat(s.week.checked, T.weekChecked)}${stat(s.week.stopped, T.weekStopped)}`
    + `${stat(s.week.helper, T.weekHelper)}</dl>
  </section>
  <p class="footer">${COPY.footer}</p>
</section>`;
}

const pad = (n) => String(n).padStart(2, '0');
const duration = (ms) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
};

// Napis pod nazwą: przychodzące → „Połączenie przychodzące”, wychodzące → „Łączenie…” i licznik, w rozmowie licznik.
function callStatus(call, elapsed) {
  if (call.mode === 'incoming') return T.callIncomingHint;
  if (call.mode === 'outgoing') return elapsed < CONNECT_MS ? T.callConnecting : duration(elapsed - CONNECT_MS);
  return duration(elapsed);
}

function renderCall(call) {
  const title = call.mode === 'incoming' ? T.callIncoming : call.mode === 'active' ? T.callActive : MAMA.name;
  const context = call.afterScam ? `<p class="call__context">${icon('warning')}`
    + `<span>${T.callAfterScam(scamLabel(call.scamType))}</span></p>` : '';
  const answer = call.mode === 'incoming'
    ? `<button type="button" class="btn btn--answer" data-action="answer">${icon('phone')}<span>${T.btnAnswer}</span></button>`
    : '';
  return `<section data-screen="family-call" data-call-mode="${call.mode}" class="screen call">
  <div class="call__who">
    <span class="call__avatar${call.mode === 'incoming' ? ' call__avatar--ringing' : ''}" aria-hidden="true">`
    + `${MAMA.initial}</span>
    <h1 class="call__title">${title}</h1>
    <p class="call__status" data-call-status>${callStatus(call, 0)}</p>
    ${context}
  </div>
  <div class="call__actions">
    ${answer}
    <button type="button" class="btn btn--hangup" data-action="hang-up">${icon('hangUp')}<span>${T.btnHangUp}</span></button>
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

// Powiadomienie u góry: najnowsze z listy, gdy przybyło; znika samo albo po dotknięciu.
let headsTimer = null;
let lastHeadsId = 0;

function hideHeads() {
  clearTimeout(headsTimer);
  headsTimer = null;
  heads.innerHTML = '';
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
    + `<span class="heads__title">${MAMA.name}</span><span class="heads__text">${latest.text}</span></button>`;
  clearTimeout(headsTimer);
  headsTimer = setTimeout(hideHeads, HEADS_MS);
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
  // Połączenie zasłania cały ekran: wcześniejsze powiadomienie u góry chowa się (zostaje na liście).
  if (next.call && !state.call) hideHeads();
  state = next;
  render();
  syncCallTimer();
  syncHeads();
}

for (const type of LISTENED) bus.on(type, (payload) => dispatch({ type, payload }));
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
