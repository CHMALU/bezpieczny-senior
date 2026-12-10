// Ekran aplikacji (nie zamknięty „pulpit dla seniora”, tylko zwykła aplikacja ochrony): nazwa aplikacji, data
// i powitanie z pory dnia, stan Tarczy z podsumowaniem dnia (tarcza z ruchem raz, przy wejściu), duży „Pomóż mi”
// (Pomocnik), „Ochrona” jako dwa wiersze listy (Wiadomości → lista, Tryb Anty-AI → ustawienia), „Moja rodzina” (Anna
// z „Zadzwoń” w wierszu) i „Ostatnio” jako płaska lista (wpisy z dzisiaj ze stanu scenariuszy). Mało pojemników:
// zielone pole stanu, przycisk i jedna biała lista. Ekran może się przewijać; stan Tarczy i „Pomóż mi” są zawsze
// widoczne bez przewijania (wygląd w home.css).
import { COPY, DAUGHTER, PHOTOS, SENIOR } from '../../shared/data.js';
import { HOME_COPY } from '../../shared/data-home.js';
import { AI_COPY } from '../../shared/data-antyai.js';
import { icon, shieldMark, shieldStop } from '../parts/icons.js';
import { aiIcon, levelInfo } from '../parts/antyai.js';

// Pora dnia z godziny telefonu: dzień od 5:00 do 17:59, potem wieczór.
export function greeting(date) {
  const hour = date.getHours();
  return hour >= 5 && hour < 18 ? COPY.greetingDay : COPY.greetingEvening;
}

// Data słownie: „Czwartek, 10 grudnia”.
const DATE_FORMAT = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
export function dateLine(date) {
  const text = DATE_FORMAT.format(date);
  return text[0].toUpperCase() + text.slice(1);
}

// Po zatrzymaniu oszustwa (SMS przeczytany z ostrzeżeniem albo usunięty) Tarcza mówi o nim zamiast o liczbie
// sprawdzonych wiadomości.
const shieldSummary = (state) => (state.sms === 'none' || state.sms === 'unread' ? COPY.shieldSummary : COPY.shieldStopped);

// Wiersz listy „Ochrona”: ikona, nazwa i stan pod nią, strzałka. Nazwa przycisku to tytuł, stan jest opisem
// (aria-describedby), żeby nazwa się nie zmieniała. tone: 'ok' (✓, zielony) albo 'note' (bursztynowy: wyłączona
// ochrona albo nowe wiadomości).
function row(action, id, glyph, title, status, tone) {
  const mark = tone === 'ok' ? icon('check') : '<span class="home-row__dot"></span>';
  return `<li><button type="button" class="home-row" data-action="${action}" aria-describedby="${id}">`
    + `<span class="home-row__icon">${glyph}</span>`
    + `<span class="home-row__text"><span class="home-row__title">${title}</span>`
    + `<span class="home-row__status home-row__status--${tone}" id="${id}" aria-hidden="true">${mark}${status}</span></span>`
    + `${icon('chevron', 'home-row__go')}</button></li>`;
}

// Nowe wiadomości w naszych Wiadomościach (jak licznik na ikonie pulpitu): podejrzany SMS przed otwarciem.
const unreadCount = (state) => (state.sms === 'unread' ? 1 : 0);

function protection(state) {
  const unread = unreadCount(state);
  const level = levelInfo(state);
  return `<ul class="home-list" aria-labelledby="home-protection">
    ${row('open-inbox', 'home-inbox-status', icon('message'), COPY.inboxTitle,
    unread ? HOME_COPY.messagesNew(unread) : HOME_COPY.messagesChecked, unread ? 'note' : 'ok')}
    ${row('ai-open-settings', 'home-ai-status', aiIcon('robot'), AI_COPY.homeCard,
    level.short, level.id === 'off' ? 'note' : 'ok')}
  </ul>`;
}

// Anna w jednym wierszu, jak kontakt: kółko (to samo co w Wiadomościach i przy połączeniu), imię, „córka”, „Zadzwoń”.
function family() {
  return `<div class="home-family">
      <span class="avatar home-family__avatar" aria-hidden="true">${DAUGHTER.name[0]}</span>
      <p class="home-family__name" id="family-anna"><span>${DAUGHTER.name}</span> `
      + `<span class="home-family__relation">${HOME_COPY.relation}</span></p>
      <button type="button" class="home-call" data-action="call-anna" aria-describedby="family-anna">`
      + `<span class="home-call__circle">${icon('phone')}</span><span class="home-call__label">${COPY.btnCallShort}</span>`
      + `</button>
  </div>`;
}

// Wpisy „Ostatnio”: dzisiejsze ze stanu (oszustwo najpierw), potem stałe z poprzednich dni; najwyżej trzy.
export function recentItems(state) {
  const { recent } = HOME_COPY;
  const today = [];
  if (state.sms === 'unread') today.push({ kind: 'fraud', when: HOME_COPY.now, text: recent.smsNew });
  if (state.sms === 'read') today.push({ kind: 'fraud', when: HOME_COPY.today, text: recent.smsStopped });
  if (state.sms === 'deleted') today.push({ kind: 'fraud', when: HOME_COPY.today, text: recent.smsReported });
  // Film-reklama na tablicy dostał nakładkę Trybu Anty-AI (przy „Wyłączony” nakładki nie ma).
  if (state.aiSeen && state.aiLevel !== 'off') today.push({ kind: 'ai', when: HOME_COPY.today, text: recent.aiFlagged });
  const photo = PHOTOS.find(({ id }) => id === state.photoSent);
  if (photo) today.push({ kind: 'photo', when: HOME_COPY.today, text: recent.photoSent(photo.label) });
  return [...today, ...HOME_COPY.recentEarlier.map((item) => ({ kind: 'ok', ...item }))].slice(0, 3);
}

const RECENT_ICON = {
  fraud: () => shieldStop(), ai: () => aiIcon('robot'), photo: () => icon('send'), ok: () => icon('check'),
};

function recent(state) {
  return `<ul class="home-recent" aria-labelledby="home-recent">${recentItems(state).map(({ kind, when, text }) =>
    `<li class="home-recent__item home-recent__item--${kind}"><span class="home-recent__icon">${RECENT_ICON[kind]()}</span>`
    + `<p class="home-recent__body"><span class="home-recent__when">${when}</span>`
    + `<span class="home-recent__text">${text}</span></p></li>`).join('')}</ul>`;
}

export function render(state, env) {
  return `<section data-screen="home" class="screen home">
  <p class="brand">${shieldMark()}<span>${COPY.appName}</span></p>
  <p class="home__date">${dateLine(env.now)}</p>
  <h1 class="greeting">${greeting(env.now)}, <span class="greeting__name">${SENIOR.name}</span></h1>
  <div class="status-ok">
    <span class="status-ok__mark">${shieldMark()}</span>
    <p class="status-ok__text"><span class="status-ok__title">${COPY.protected}</span>`
    + `<span class="status-ok__summary">${shieldSummary(state)}</span></p>
  </div>
  <button type="button" class="btn home-help" data-action="open-helper" aria-describedby="home-help-sub">`
    + `${icon('help')}<span class="btn__label">${COPY.btnHelp}`
    + `<span class="home-help__sub" id="home-help-sub" aria-hidden="true">${HOME_COPY.helpSub}</span></span></button>
  <h2 class="home__section" id="home-protection">${HOME_COPY.protectionTitle}</h2>
  ${protection(state)}
  <h2 class="home__section">${HOME_COPY.familyTitle}</h2>
  ${family()}
  <h2 class="home__section" id="home-recent">${HOME_COPY.recentTitle}</h2>
  ${recent(state)}
</section>`;
}

// Wejście na ekran aplikacji zawsze od góry (np. Wstecz z przewiniętej do dołu rozmowy).
export function mount(section, env) {
  if (env.entered) window.scrollTo(0, 0);
  return null;
}
