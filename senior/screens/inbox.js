// Nasze Wiadomości: SMS i WhatsApp w jednej liście, jak w zwykłej aplikacji do SMS-ów (wygląd w sms.css). U góry duży
// tytuł (bez „Wróć”: to ekran główny aplikacji, wychodzi się systemowym Wstecz), pod nim jedna linia z tarczą, że
// Tarcza chroni wiadomości. Każdy wiersz: kółko z inicjałem, nazwa i czas, jedna linia podglądu, etykieta źródła
// (tekst, bez logo); nieprzeczytany pogrubiony z licznikiem. Świeży podejrzany SMS na górze: zamiast inicjału tarcza
// z wykrzyknikiem i etykieta „Podejrzana” (ikona ⚠ i tekst, nie tylko kolor). Pod listą zdanie, że SMS i WhatsApp są
// w jednym miejscu. Po „Usuń i zgłoś” podejrzanej już nie ma, a nad listą na chwilę komunikat o zgłoszeniu.
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';
import { appBar, avatar } from '../parts/appbar.js';

// Po tym czasie app.js chowa komunikat o zgłoszeniu (dismissToast); seniorka i widownia przy projektorze muszą zdążyć
// go przeczytać.
export const TOAST_MS = 8000;

// Etykieta źródła wiadomości („SMS”, „WhatsApp”), też w rozmowie.
export const sourceLabel = (source) => `<span class="source" data-source>${source}</span>`;

// tint: kolor kółka (THREADS).
function item({ id, name, source, text, time, tint, scam = false, unread = false }) {
  const tag = scam
    ? `<span class="tag-scam">${icon('warning', 'icon--warning')}<span>${COPY.suspiciousLabel}</span></span>`
    : '';
  const count = unread
    ? `<span class="thread-item__count">1<span class="visually-hidden"> ${COPY.unread}</span></span>`
    : '';
  return `<li class="thread-item" data-thread="${id}">`
    + `<button type="button" class="thread-item__btn${scam ? ' is-scam' : ''}${unread ? ' is-unread' : ''}" `
    + `data-action="open-thread" data-id="${id}"${id === DAUGHTER.id ? ` data-guide-target="${id}"` : ''}>`
    + avatar({ name, tint, scam })
    + '<span class="thread-item__body">'
    + `<span class="thread-item__top"><span class="thread-item__name">${name}</span>`
    + `<span class="thread-item__time">${time}</span></span>`
    + `<span class="thread-item__mid"><span class="thread-item__text">${text}</span>${count}</span>`
    + `<span class="thread-item__tags">${tag}${sourceLabel(source)}</span>`
    + '</span></button></li>';
}

export function render(state) {
  const scam = state.sms === 'unread' || state.sms === 'read'
    ? [item({ id: SCAM_SMS.id, name: SCAM_SMS.from, source: SCAM_SMS.source, text: SCAM_SMS.text, time: COPY.justNow,
      scam: true, unread: state.sms === 'unread' })]
    : [];
  // Po wysłaniu zdjęcia (Pomocnik) rozmowa z Anną pokazuje je jako ostatnią wiadomość.
  const sent = (t) => (t.id === DAUGHTER.id && state.photoSent ? { text: COPY.photoPreview, time: COPY.justNow } : {});
  const others = THREADS.map((t) => item({ ...t, ...sent(t) }));
  const toast = state.toast === 'reported'
    ? `<p class="toast" role="status">${icon('check')}<span>${COPY.reportedText}</span></p>`
    : '';
  return `<section data-screen="inbox" class="screen msgs inbox">
  ${appBar({ title: COPY.inboxTitle, back: false,
    sub: `<span class="msgs__shield">${shieldMark()}<span>${COPY.inboxShield}</span></span>` })}
  ${toast}
  <ul class="thread-list">${[...scam, ...others].join('')}</ul>
  <p class="msgs__sources">${COPY.inboxSources}</p>
</section>`;
}

// Wejście na listę zawsze od góry (z przewiniętej do dołu rozmowy strona zostałaby przewinięta, a komunikat o zgłoszeniu
// i najnowsze rozmowy leżą u góry).
export function mount(section, env) {
  if (env.entered) window.scrollTo(0, 0);
  return null;
}
