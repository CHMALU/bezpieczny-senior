// Widok demo (projektor): telefon seniora w ramce (senior/?demo=1) i panel prezentera obok. Panel nie trzyma stanu
// scenariusza: wysyła polecenia magistralą (CMD), a bieżący krok bierze ze zdarzeń aplikacji (EV.STEP). Dwa scenariusze:
// fałszywy SMS (STEPS) i Pomocnik (HELPER_STEPS); lista kroków pokazuje ten, z którego jest krok zgłoszony przez
// aplikację. Klawisze (shared/keys.js) obsługuje panel, a z fokusem w ramce sama aplikacja. Narzędzia prowadzącego
// (legenda klawiszy, opis głosu) są schowane: sala widzi scenariusz i kroki, nie ściągawkę.
import { createBus, CMD, EV } from '../shared/bus.js';
import { STEPS, STEP_LABELS, HELPER_STEPS, HELPER_STEP_LABELS } from '../shared/scenario.js';
import { COPY } from '../shared/data.js';
import { createVoice } from '../shared/voice.js';
import {
  keyEventCommand, START_STEP, START_KEY, HELPER_START_STEP, HELPER_START_KEY, AI_START_STEP, AI_START_KEY,
} from '../shared/keys.js';
import { AI_STEPS, AI_STEP_LABELS } from '../shared/scenario-antyai.js';
import { AI_COPY } from '../shared/data-antyai.js';
import { aiIcon } from '../senior/parts/antyai.js';
import { icon, shieldMark } from '../senior/parts/icons.js';
import { fitScale } from './layout.js';

const BUS_COMMANDS = { next: CMD.NEXT, prev: CMD.PREV, goto: CMD.GOTO, reset: CMD.RESET };

// Przycisk polecenia: data-command (typ z shared/keys.js) i data-step dla skoku; key: klawisz skrótu (start scenariusza)
// widoczny na przycisku, a dla czytnika ekranu w aria-keyshortcuts; attrs: dodatkowe atrybuty.
function commandButton({ type, step }, content, className = 'btn', key = '', attrs = '') {
  const stepAttr = step ? ` data-step="${step}"` : '';
  const keyAttr = key ? ` aria-keyshortcuts="${key}"` : '';
  const keyHint = key ? `<kbd class="kbd--on-btn" aria-hidden="true">${key}</kbd>` : '';
  return `<button type="button" class="${className}" data-command="${type}"${stepAttr}${keyAttr}${attrs}>${content}`
    + `${keyHint}</button>`;
}

const label = (text) => `<span>${text}</span>`;
// Strzałki jako te same ikony co na „Wstecz” i „Dalej” (znaki ← → czcionki systemu są drobne); znak zostaje w tekście.
const ARROWS = { '←': 'back', '→': 'forward' };
const kbd = (name) => (Object.hasOwn(ARROWS, name)
  ? `<kbd class="kbd--arrow">${icon(ARROWS[name])}<span class="visually-hidden">${name}</span></kbd>`
  : `<kbd>${name}</kbd>`);

const SCENARIOS = {
  sms: [STEPS, STEP_LABELS], helper: [HELPER_STEPS, HELPER_STEP_LABELS], ai: [AI_STEPS, AI_STEP_LABELS],
};
// Nazwa scenariusza nad listą kroków (ta sama co na jego przycisku startu).
const SCENARIO_NAMES = { sms: COPY.demoStart, helper: COPY.demoHelperStart, ai: AI_COPY.demoStart };

const renderSteps = (name) => {
  const [steps, labels] = SCENARIOS[name];
  return steps.map((step) => `<li>${commandButton({ type: 'goto', step },
    `<span class="step__dot" aria-hidden="true"></span>${label(labels[step])}`, 'step')}</li>`).join('');
};

// Starty scenariuszy: bieżący wypełniony (btn--primary), pozostałe tonalne; przełącza je showStep.
const startButton = (name, step, content, key) =>
  commandButton({ type: 'goto', step }, content, 'btn btn--start', key, ` data-start="${name}"`);

function renderPanel() {
  const keys = COPY.demoKeys.map(({ keys: names, label: text }) =>
    `<li>${names.map(kbd).join('')}${label(text)}</li>`).join('');
  return `<header class="panel__head">${shieldMark()}<h1 id="panel-title">${COPY.demoTitle}</h1></header>
  <div class="panel__starts">
    ${startButton('sms', START_STEP, `${icon('sms')}${label(COPY.demoStart)}`, START_KEY)}
    ${startButton('helper', HELPER_START_STEP, `${icon('help')}${label(COPY.demoHelperStart)}`, HELPER_START_KEY)}
    ${startButton('ai', AI_START_STEP, `${aiIcon('robot')}<span aria-hidden="true">`
    + `${AI_COPY.demoStartShort}</span><span class="visually-hidden">${AI_COPY.demoStart}</span>`, AI_START_KEY)}
  </div>
  <div class="panel__row">
    ${commandButton({ type: 'prev' }, `${icon('back')}${label(COPY.demoPrev)}`)}
    ${commandButton({ type: 'next' }, `${label(COPY.demoNext)}${icon('forward')}`)}
  </div>
  <h2 id="steps-title" class="panel__subtitle"><span class="visually-hidden">${COPY.demoSteps}: </span>`
    + `<span data-scenario-name>${SCENARIO_NAMES.sms}</span></h2>
  <ol class="steps" aria-labelledby="steps-title" data-scenario="sms">${renderSteps('sms')}</ol>
  <div class="panel__row">
    ${commandButton({ type: 'reset' }, `${icon('replay')}${label(COPY.demoReset)}`)}
    <button type="button" class="btn switch" role="switch" aria-checked="true" aria-describedby="voice-note"
      data-voice>${icon('speaker')}${label(COPY.demoVoice)}<span class="switch__track" aria-hidden="true"></span></button>
  </div>
  <p id="voice-note" class="panel__note" data-voice-note>${COPY.demoVoiceHint}</p>
  <details class="panel__help" data-keys-help>
    <summary>${COPY.demoKeysTitle}</summary>
    <ul class="keys" aria-label="${COPY.demoKeysTitle}">${keys}</ul>
  </details>
  <p class="panel__offline" data-offline hidden>${icon('check')}<span>${COPY.demoOffline}</span></p>`;
}

const side = document.querySelector('.demo__side');
const panel = document.querySelector('[data-panel]');
const frame = document.querySelector('[data-slot=senior] iframe');
panel.innerHTML = renderPanel();
const stepList = panel.querySelector('.steps');
let stepButtons = [...stepList.querySelectorAll('.step')];
const scenarioName = panel.querySelector('[data-scenario-name]');
const startButtons = [...panel.querySelectorAll('[data-start]')];
const voiceSwitch = panel.querySelector('[data-voice]');
const voiceNote = panel.querySelector('[data-voice-note]');
const offlineNote = panel.querySelector('[data-offline]');
const bus = createBus();
// Panel tylko sprawdza, czy przeglądarka ma polski głos; czyta aplikacja w ramce.
const voice = createVoice();
let voiceOn = true;

const send = ({ type, ...payload }) => bus.emit(BUS_COMMANDS[type], payload);

// Bieżący scenariusz: wypełniony przycisk startu i jego nazwa nad listą kroków.
function showScenario(name) {
  scenarioName.textContent = SCENARIO_NAMES[name];
  for (const button of startButtons) button.classList.toggle('btn--primary', button.dataset.start === name);
}
showScenario(stepList.dataset.scenario);

// Bieżący krok z aria-current, wcześniejsze oznaczone jako przebyte. Aplikacja wysyła krok kotwicy (anchorStep), więc
// któryś krok jest zawsze bieżący; nieznany krok → bez wyróżnienia (lista zostaje). Krok innego scenariusza
// przełącza listę.
function showStep(step) {
  const name = Object.keys(SCENARIOS).find((key) => SCENARIOS[key][0].includes(step));
  if (name && name !== stepList.dataset.scenario) {
    stepList.dataset.scenario = name;
    stepList.innerHTML = renderSteps(name);
    stepButtons = [...stepList.querySelectorAll('.step')];
    showScenario(name);
  }
  const current = name ? SCENARIOS[name][0].indexOf(step) : -1;
  stepButtons.forEach((button, i) => {
    if (i === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.classList.toggle('is-done', i < current);
  });
}

// Bez polskiego głosu przełącznik jest nieaktywny i wyłączony, a widoczny opis mówi dlaczego. Z głosem opis („czyta
// ostrzeżenie i Pomocnika”) jest tylko dla czytnika ekranu (aria-describedby). Głosy Chrome dochodzą w tle.
function renderVoice() {
  const available = voice.isAvailable();
  voiceSwitch.disabled = !available;
  voiceSwitch.setAttribute('aria-checked', String(available && voiceOn));
  voiceNote.textContent = available ? COPY.demoVoiceHint : COPY.demoNoVoice;
  voiceNote.classList.toggle('visually-hidden', available);
}

function toggleVoice() {
  voiceOn = !voiceOn;
  renderVoice();
  bus.emit(CMD.VOICE, { enabled: voiceOn });
}

panel.addEventListener('click', (event) => {
  // Rozwinięcie legendy klawiszy myszą: fokus wraca na stronę (spacja dalej znaczy „Dalej”).
  const summary = event.target.closest('summary');
  if (summary && event.detail > 0) summary.blur();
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
