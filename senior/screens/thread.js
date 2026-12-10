// Rozmowa jak w zwykłej aplikacji do SMS-ów (wygląd w sms.css): u góry pasek z „Wróć”, kółkiem nadawcy, nazwą (numer
// nieznanego nadawcy tylko tu) i źródłem; pod nim separator dnia i dymki (przychodzące po lewej, wysłane po prawej,
// godzina pod dymkiem); na dole zamiast pola do pisania przyciski rozmowy. Pasek u góry i dół zostają na miejscu przy
// przewijaniu.
// Podejrzany SMS: nad dymkiem karta Tarczy (tarcza, tytuł, trzy powody; gdy jest polski głos, 🔊 „Przeczytaj” czyta
// ostrzeżenie), w dymku link jako przycisk (nigdy a[href]), przekreślony i oznaczony ikoną; na dole zdanie, że
// odpowiedzieć się nie da, i „Zadzwoń do Anny” obok „Usuń i zgłoś”.
// Rozmowa z Anną: na dole „Dodaj zdjęcie” (cel prowadzenia Pomocnika; bez pól tekstowych), wysłane zdjęcie w dymku.
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';
import { sourceLabel } from './inbox.js';
import { button, pillButton } from '../parts/button.js';
import { appBar, avatar } from '../parts/appbar.js';
import { playChecks } from '../parts/scan.js';
import { photo, photoLabel } from '../parts/photos.js';

export function hasThread(id) {
  return id === SCAM_SMS.id || THREADS.some((t) => t.id === id);
}

const day = (label) => `<p class="conv__day">${label}</p>`;

// Dymek przychodzący z godziną pod spodem.
const bubble = (content, time) => `<div class="msg msg--in" data-bubble><p class="msg__text">${content}</p></div>`
  + `<p class="msg__time">${time}</p>`;

// Karta Tarczy: nagłówek (znak, nazwa, 🔊), tytuł i trzy sprawdzenia (data-check) w stanie końcowym. Każde ma w tym
// samym miejscu „Sprawdzam…” z kółkiem i wynik z ✗ (niewidoczny stan ma visibility: hidden), więc pokaz nie zmienia
// wysokości.
function warningCard(env) {
  const checks = COPY.checks.map(({ pending, done }, i) =>
    `<li class="warning__reason" data-check="${i}" data-check-state="done">`
    + `<span class="check__icon"><span class="check__spinner"></span>${icon('cross')}</span>`
    + `<span class="check__text"><span class="check__pending">${pending}</span><span class="check__done">${done}</span>`
    + '</span></li>').join('');
  const speak = env.voiceAvailable ? pillButton('speak', 'speaker', COPY.btnSpeak) : '';
  return `<div class="warning" data-warning>
    <div class="warning__head"><p class="warning__from">${shieldMark()}<span>${COPY.warningFrom}</span></p>${speak}</div>
    <h2 class="warning__title">${COPY.warningTitle}</h2>
    <ul class="warning__reasons">${checks}</ul>
  </div>`;
}

function scamThread(env) {
  const [before, after] = SCAM_SMS.text.split(SCAM_SMS.link);
  const link = '<button type="button" class="link-struck" data-action="tap-link">'
    + `${icon('blocked')}<span class="link-struck__text">${SCAM_SMS.link}</span></button>`;
  return `<section data-screen="thread" class="screen conv conv--scam">
  ${appBar({ title: SCAM_SMS.from, lead: avatar({ scam: true }),
    sub: `${sourceLabel(SCAM_SMS.source)}<span>${COPY.notInContacts}</span>` })}
  <div class="conv__msgs">
    ${day(COPY.today)}
    ${warningCard(env)}
    ${bubble(`${before}${link}${after}`, COPY.justNow)}
  </div>
  <div class="conv__bottom">
    <p class="conv__noreply">${COPY.noReply}</p>
    <div class="conv__actions">
      ${button('call-anna', 'phone', COPY.btnCallAnna)}
      ${button('delete-report', 'trash', COPY.btnDeleteReport, { variant: 'secondary' })}
    </div>
  </div>
</section>`;
}

// Zdjęcie wysłane przez seniorkę (Pomocnik): dymek po prawej, pod nim „Wysłane” i czas.
const sentBubble = (id) => `${day(COPY.today)}<div class="msg msg--out" data-sent-photo>`
  + `<span class="msg__photo">${photo(id, { alt: `${COPY.photoAlt} ${photoLabel(id)}` })}</span></div>`
  + `<p class="msg__time msg__time--out">${COPY.photoSent} · ${COPY.justNow}</p>`;

// Zwykła rozmowa. Z Anną na dole „Dodaj zdjęcie”, w innej (przychodnia) zdanie, że odpowiedzieć się nie da.
function plainThread({ id, name, source, text, day: when, clock, tint }, state) {
  const anna = id === DAUGHTER.id;
  const sent = anna && state.photoSent ? sentBubble(state.photoSent) : '';
  const bottom = anna
    ? button('add-photo', 'camera', COPY.btnAddPhoto, { variant: 'secondary', target: 'add-photo' })
    : `<p class="conv__noreply">${COPY.noReply}</p>`;
  return `<section data-screen="thread" class="screen conv">
  ${appBar({ title: name, lead: avatar({ name, tint }), sub: sourceLabel(source) })}
  <div class="conv__msgs">
    ${day(when)}
    ${bubble(text, clock)}
    ${sent}
  </div>
  <div class="conv__bottom${anna ? ' conv__bottom--compose' : ''}">${bottom}</div>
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
