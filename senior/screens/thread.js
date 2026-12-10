// Rozmowa. Podejrzany SMS: nad dymkiem karta ostrzeżenia z trzema powodami, w dymku link jako przycisk (nigdy a[href]),
// przekreślony i oznaczony ikoną; pod spodem „Zadzwoń do Anny” i „Usuń i zgłoś”. Gdy jest polski głos, obok „Wróć”
// jeszcze 🔊 „Przeczytaj” (czyta ostrzeżenie): w pasku u góry rozmowa dalej mieści się na 390×844 i przycisk widać
// od razu także na niższych telefonach. Zwykła rozmowa: jeden dymek.
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon } from '../parts/icons.js';
import { sourceLabel } from './inbox.js';
import { backButton, button, pillButton } from '../parts/button.js';
import { playChecks } from '../parts/scan.js';
import { photo, photoLabel } from '../parts/photos.js';

export function hasThread(id) {
  return id === SCAM_SMS.id || THREADS.some((t) => t.id === id);
}

// Pod treścią źródło wiadomości (SMS, WhatsApp) i czas, jak w komunikatorach.
const bubble = (content, source, time) => `<div class="bubble" data-bubble><p class="bubble__text">${content}</p>`
  + `<p class="bubble__time">${sourceLabel(source)}<span>${time}</span></p></div>`;

const head = (name, extra = '') => `<div class="topbar">${backButton()}${extra}</div>
  <h1 class="thread__name">${name}</h1>`;

// Karta ostrzeżenia: tytuł i trzy sprawdzenia (data-check) w stanie końcowym. Każde ma w tym samym miejscu
// „Sprawdzam…” z kółkiem i wynik z ✗ (niewidoczny stan ma visibility: hidden), więc pokaz nie zmienia wysokości.
function warningCard() {
  const checks = COPY.checks.map(({ pending, done }, i) =>
    `<li class="warning__reason" data-check="${i}" data-check-state="done">`
    + `<span class="check__icon"><span class="check__spinner"></span>${icon('cross')}</span>`
    + `<span class="check__text"><span class="check__pending">${pending}</span><span class="check__done">${done}</span>`
    + '</span></li>').join('');
  return `<div class="warning" data-warning>
    <h2 class="warning__title">${icon('warning')}<span>${COPY.warningTitle}</span></h2>
    <ul class="warning__reasons">${checks}</ul>
  </div>`;
}

function scamThread(env) {
  const [before, after] = SCAM_SMS.text.split(SCAM_SMS.link);
  const link = '<button type="button" class="link-struck" data-action="tap-link">'
    + `${icon('blocked')}<span class="link-struck__text">${SCAM_SMS.link}</span></button>`;
  return `<section data-screen="thread" class="screen thread">
  ${head(SCAM_SMS.from, env.voiceAvailable ? pillButton('speak', 'speaker', COPY.btnSpeak) : '')}
  ${warningCard()}
  ${bubble(`${before}${link}${after}`, SCAM_SMS.source, COPY.justNow)}
  <div class="actions">
    ${button('call-anna', 'phone', COPY.btnCallAnna)}
    ${button('delete-report', 'trash', COPY.btnDeleteReport, { variant: 'secondary' })}
  </div>
</section>`;
}

// Zdjęcie wysłane przez seniorkę (Pomocnik): dymek po prawej, „Wysłane” i czas.
const sentBubble = (id) => `<div class="bubble bubble--out" data-sent-photo>`
  + `<span class="bubble__photo">${photo(id, { alt: `${COPY.photoAlt} ${photoLabel(id)}` })}</span>`
  + `<p class="bubble__time"><span>${COPY.photoSent}</span><span>${COPY.justNow}</span></p></div>`;

// Rozmowa z Anną ma pod wiadomościami „Dodaj zdjęcie” (cel prowadzenia Pomocnika; bez pól tekstowych). Zaraz pod
// treścią, a nie na dole ekranu: karta Pomocnika na dole nie zasłania wtedy ani przycisku, ani rozmowy.
function plainThread({ id, name, source, text, time }, state) {
  const anna = id === DAUGHTER.id;
  const sent = anna && state.photoSent ? sentBubble(state.photoSent) : '';
  const actions = anna
    ? `<div class="actions actions--inline">${button('add-photo', 'camera', COPY.btnAddPhoto, { variant: 'secondary', target: 'add-photo' })}</div>`
    : '';
  return `<section data-screen="thread" class="screen thread">
  ${head(name)}
  ${bubble(text, source, time)}
  ${sent}
  ${actions}
</section>`;
}

// app.js otwiera tylko rozmowy, dla których hasThread() jest prawdą.
export function render(state, env) {
  const id = state.route.slice('#/thread/'.length);
  return id === SCAM_SMS.id ? scamThread(env) : plainThread(THREADS.find((t) => t.id === id), state);
}

// Pierwsze wejście do rozmowy oszustwa (env.playChecks, ustala app.js): sprawdzenia odsłaniane po kolei.
export function mount(section, env) {
  const card = section.querySelector('[data-warning]');
  return card && env.playChecks ? playChecks(card) : null;
}
