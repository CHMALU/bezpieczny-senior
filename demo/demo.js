// Widok demo (projektor): telefon seniora w ramce (senior/?demo=1) i panel prezentera obok. Panel nie trzyma stanu
// scenariusza: wysyła polecenia magistralą (CMD), a bieżący krok bierze ze zdarzeń aplikacji (EV.STEP). Lista kroków
// powstaje z STEPS i STEP_LABELS. Klawisze (shared/keys.js) obsługuje panel, a z fokusem w ramce sama aplikacja.
import { createBus, CMD, EV } from '../shared/bus.js';
import { STEPS, STEP_LABELS } from '../shared/scenario.js';
import { COPY } from '../shared/data.js';
import { createVoice } from '../shared/voice.js';
import { keyEventCommand, START_STEP, AI_START_STEP } from '../shared/keys.js';
import { AI_STEPS, AI_STEP_LABELS } from '../shared/scenario-antyai.js';
import { AI_COPY } from '../shared/data-antyai.js';
import { icon, shieldMark } from '../senior/parts/icons.js';
import { fitScale } from './layout.js';

const BUS_COMMANDS = { next: CMD.NEXT, prev: CMD.PREV, goto: CMD.GOTO, reset: CMD.RESET };

// Przycisk polecenia: data-command (typ z shared/keys.js) i data-step dla skoku.
function commandButton({ type, step }, content, className = 'btn') {
  const stepAttr = step ? ` data-step="${step}"` : '';
  return `<button type="button" class="${className}" data-command="${type}"${stepAttr}>${content}</button>`;
}

const label = (text) => `<span>${text}</span>`;
// Strzałki jako te same ikony co na „Wstecz” i „Dalej” (znaki ← → czcionki systemu są drobne); znak zostaje w tekście.
const ARROWS = { '←': 'back', '→': 'forward' };
const kbd = (name) => (Object.hasOwn(ARROWS, name)
  ? `<kbd class="kbd--arrow">${icon(ARROWS[name])}<span class="visually-hidden">${name}</span></kbd>`
  : `<kbd>${name}</kbd>`);

// Lista kroków jednego scenariusza; widać tylko listę scenariusza, który trwa (showStep).
const stepList = (scenario, steps, labels, hidden = false) => `<ol class="steps" aria-labelledby="steps-title" `
  + `data-steps="${scenario}"${hidden ? ' hidden' : ''}>${steps.map((step) => `<li>${commandButton({ type: 'goto', step },
    `<span class="step__dot" aria-hidden="true"></span>${label(labels[step])}`, 'step')}</li>`).join('')}</ol>`;

function renderPanel() {
  const keys = COPY.demoKeys.map(({ keys: names, label: text }) =>
    `<li>${names.map(kbd).join('')}${label(text)}</li>`).join('');
  return `<header class="panel__head">${shieldMark()}<h1 id="panel-title">${COPY.demoTitle}</h1></header>
  <div class="panel__row panel__starts">
    ${commandButton({ type: 'goto', step: START_STEP }, `${icon('play')}${label(COPY.demoStart)}`, 'btn btn--primary')}
    ${commandButton({ type: 'goto', step: AI_START_STEP },
    `${icon('play')}<span aria-hidden="true">${AI_COPY.demoStartShort.replace('Anty-AI', '<span class="nowrap">Anty-AI</span>')}`
    + `</span><span class="visually-hidden">${AI_COPY.demoStart}</span>`
    + kbd(AI_COPY.demoKey.keys[0]), 'btn btn--primary btn--key')}
  </div>
  <div class="panel__row">
    ${commandButton({ type: 'prev' }, `${icon('back')}${label(COPY.demoPrev)}`)}
    ${commandButton({ type: 'next' }, `${label(COPY.demoNext)}${icon('forward')}`)}
  </div>
  <h2 id="steps-title" class="panel__subtitle">${COPY.demoSteps}</h2>
  ${stepList('sms', STEPS, STEP_LABELS)}${stepList('ai', AI_STEPS, AI_STEP_LABELS, true)}
  <div class="panel__row">
    ${commandButton({ type: 'reset' }, `${icon('replay')}${label(COPY.demoReset)}`)}
    <button type="button" class="btn switch" role="switch" aria-checked="true" aria-describedby="voice-note"
      data-voice>${icon('speaker')}${label(COPY.demoVoice)}<span class="switch__track" aria-hidden="true"></span></button>
  </div>
  <p id="voice-note" class="panel__note" data-voice-note>${COPY.demoVoiceHint}</p>
  <ul class="keys" aria-label="${COPY.demoKeysTitle}">${keys}</ul>
  <p class="panel__offline" data-offline hidden>${icon('check')}<span>${COPY.demoOffline}</span></p>`;
}

const side = document.querySelector('.demo__side');
const panel = document.querySelector('[data-panel]');
const frame = document.querySelector('[data-slot=senior] iframe');
panel.innerHTML = renderPanel();
const stepLists = [{ steps: STEPS, el: panel.querySelector('[data-steps=sms]') },
  { steps: AI_STEPS, el: panel.querySelector('[data-steps=ai]') }];
const voiceSwitch = panel.querySelector('[data-voice]');
const voiceNote = panel.querySelector('[data-voice-note]');
const offlineNote = panel.querySelector('[data-offline]');
const bus = createBus();
// Panel tylko sprawdza, czy przeglądarka ma polski głos; czyta aplikacja w ramce.
const voice = createVoice();
let voiceOn = true;

const send = ({ type, ...payload }) => bus.emit(BUS_COMMANDS[type], payload);

// Bieżący krok z aria-current, wcześniejsze oznaczone jako przebyte. Aplikacja wysyła krok kotwicy (anchorStep), więc
// któryś krok jest zawsze bieżący; nieznany krok → bez wyróżnienia (lista zostaje ta sama). Widać listę scenariusza,
// do którego należy krok (fałszywy SMS albo Tryb Anty-AI).
function showStep(step) {
  const active = stepLists.find(({ steps }) => steps.includes(step)) ?? stepLists.find(({ el }) => !el.hidden);
  for (const list of stepLists) {
    list.el.hidden = list !== active;
    const current = list === active ? list.steps.indexOf(step) : -1;
    list.el.querySelectorAll('.step').forEach((button, i) => {
      if (i === current) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.classList.toggle('is-done', i < current);
    });
  }
}

// Bez polskiego głosu przełącznik jest nieaktywny i wyłączony, a opis mówi dlaczego. Głosy Chrome dochodzą w tle.
function renderVoice() {
  const available = voice.isAvailable();
  voiceSwitch.disabled = !available;
  voiceSwitch.setAttribute('aria-checked', String(available && voiceOn));
  voiceNote.textContent = available ? COPY.demoVoiceHint : COPY.demoNoVoice;
}

function toggleVoice() {
  voiceOn = !voiceOn;
  renderVoice();
  bus.emit(CMD.VOICE, { enabled: voiceOn });
}

panel.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { command, step } = button.dataset;
  if (command) send(step ? { type: command, step } : { type: command });
  else if (button === voiceSwitch) toggleVoice();
  // Po kliknięciu myszą fokus wraca na stronę: spacja dalej znaczy „Dalej”, a nie drugie naciśnięcie klikniętego
  // przycisku. Z klawiatury (detail = 0) fokus zostaje na przycisku.
  if (event.detail > 0) button.blur();
});

// Klawisze na stronie (pilot do slajdów, strzałki). Z fokusem w ramce zdarzenie trafia do aplikacji, nie tutaj.
document.addEventListener('keydown', (event) => {
  const command = keyEventCommand(event);
  if (!command) return;
  event.preventDefault(); // spacja i PageDown nie przewijają strony
  send(command);
});

bus.on(EV.STEP, ({ step }) => showStep(step));

// Aplikacja w ramce po każdym wczytaniu zaczyna z czytaniem włączonym i nie wie o panelu: panel wysyła jej swoje
// ustawienie głosu i prosi o bieżący krok. Ramka mogła się wczytać przed tym modułem (load już był), więc też od razu.
function syncFrame() {
  bus.emit(CMD.VOICE, { enabled: voiceOn });
  bus.emit(CMD.SYNC);
}
frame.addEventListener('load', syncFrame);
syncFrame();

voice.onAvailabilityChange(renderVoice);
renderVoice();

// Ramka telefonu skalowana transform: scale() (demo.css, --scale), tak żeby zmieściła się obok panelu (jego
// szerokość zależy od okna, demo.css).
function applyScale() {
  const scale = fitScale(innerWidth, innerHeight, side.getBoundingClientRect().width);
  document.documentElement.style.setProperty('--scale', String(scale));
}
addEventListener('resize', applyScale);
applyScale();

// Praca bez internetu: ten sam service worker co w aplikacji seniora (../sw.js, zob. senior/app.js). Prezenter widzi
// w panelu, że jedna wizyta z siecią wystarczyła: ready = aktywny service worker, a aktywnym zostaje dopiero po
// instalacji, która zapisała komplet plików (ASSETS). Bez service workera notka zostaje ukryta.
if ('serviceWorker' in navigator) {
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url));
      await navigator.serviceWorker.ready;
      offlineNote.hidden = false;
    } catch { /* bez pracy offline */ }
  });
}
