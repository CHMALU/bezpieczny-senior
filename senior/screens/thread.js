// Rozmowa. Podejrzany SMS: nad dymkiem karta ostrzeżenia z trzema powodami, w dymku link jako przycisk (nigdy a[href]),
// przekreślony i oznaczony ikoną; pod spodem „Zadzwoń do Anny” i „Usuń i zgłoś”. Zwykła rozmowa: jeden dymek.
import { COPY, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon } from '../parts/icons.js';
import { backButton, button } from '../parts/button.js';

export function hasThread(id) {
  return id === SCAM_SMS.id || THREADS.some((t) => t.id === id);
}

const bubble = (content, time) =>
  `<div class="bubble" data-bubble><p class="bubble__text">${content}</p><p class="bubble__time">${time}</p></div>`;

const head = (name) => `<div class="topbar">${backButton()}</div>
  <h1 class="thread__name">${name}</h1>`;

// Karta ostrzeżenia: tytuł i powody jako osobne elementy (data-check), żeby dało się je odsłaniać po kolei.
function warningCard() {
  const reasons = COPY.reasons.map((reason, i) =>
    `<li class="warning__reason" data-check="${i}">${icon('cross')}<span>${reason}</span></li>`).join('');
  return `<div class="warning" data-warning>
    <h2 class="warning__title">${icon('warning')}<span>${COPY.warningTitle}</span></h2>
    <ul class="warning__reasons">${reasons}</ul>
  </div>`;
}

function scamThread() {
  const [before, after] = SCAM_SMS.text.split(SCAM_SMS.link);
  const link = '<button type="button" class="link-struck" data-action="tap-link">'
    + `${icon('blocked')}<span class="link-struck__text">${SCAM_SMS.link}</span></button>`;
  return `<section data-screen="thread" class="screen thread">
  ${head(SCAM_SMS.from)}
  ${warningCard()}
  ${bubble(`${before}${link}${after}`, COPY.justNow)}
  <div class="actions">
    ${button('call-anna', 'phone', COPY.btnCallAnna)}
    ${button('delete-report', 'trash', COPY.btnDeleteReport, { variant: 'secondary' })}
  </div>
</section>`;
}

function plainThread({ name, text, time }) {
  return `<section data-screen="thread" class="screen thread">
  ${head(name)}
  ${bubble(text, time)}
</section>`;
}

// app.js otwiera tylko rozmowy, dla których hasThread() jest prawdą.
export function render(state) {
  const id = state.route.slice('#/thread/'.length);
  return id === SCAM_SMS.id ? scamThread() : plainThread(THREADS.find((t) => t.id === id));
}
