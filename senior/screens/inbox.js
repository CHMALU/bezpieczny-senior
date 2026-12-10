// Nasze Wiadomości: SMS i WhatsApp w jednej liście, jak w zwykłej aplikacji do SMS-ów (wygląd w sms.css). U góry pasek
// z „Wróć” i tytułem, pod nim informacja, że Tarcza chroni wiadomości. Każdy wiersz: kółko z inicjałem, nazwa i czas,
// jedna linia podglądu, etykieta źródła (tekst, bez logo); nieprzeczytany pogrubiony z licznikiem. Świeży podejrzany
// SMS na górze: zamiast inicjału tarcza z wykrzyknikiem i etykieta „Podejrzana” (ikona ⚠ i tekst, nie tylko kolor).
// Po „Usuń i zgłoś” podejrzanej już nie ma, a nad listą na chwilę komunikat o zgłoszeniu.
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon, shieldMark } from '../parts/icons.js';
import { appBar, avatar } from '../parts/appbar.js';
import { aiInboxItem } from '../parts/antyai.js';
import { AI_COPY } from '../../shared/data-antyai.js';

// Po tym czasie app.js chowa komunikat o zgłoszeniu (dismissToast); seniorka i widownia przy projektorze muszą zdążyć
// go przeczytać.
export const TOAST_MS = 8000;

// Etykieta źródła wiadomości („SMS”, „WhatsApp”), też w rozmowie.
export const sourceLabel = (source) => `<span class="source" data-source>${source}</span>`;

// tag: własny znacznik zamiast znacznika oszustwa (np. Tryb Anty-AI); tint: kolor kółka (THREADS).
function item({ id, name, source, text, time, tint, scam = false, unread = false, tag: ownTag = '' }) {
  const tag = scam
    ? `<span class="tag-scam">${icon('warning', 'icon--warning')}<span>${COPY.suspiciousLabel}</span></span>`
    : ownTag;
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
  const ai = aiInboxItem(state); // Tryb Anty-AI: grupa z reklamą (parts/antyai.js)
  if (ai) others.unshift(item(ai));
  const toastText = { reported: COPY.reportedText, 'ai-deleted': AI_COPY.deleted }[state.toast];
  const toast = toastText
    ? `<p class="toast" role="status">${icon('check')}<span>${toastText}</span></p>`
    : '';
  return `<section data-screen="inbox" class="screen msgs inbox">
  ${appBar({ title: COPY.inboxTitle })}
  <p class="msgs__shield">${shieldMark()}<span><strong>${COPY.inboxShield}</strong>`
    + `<span class="msgs__sources">${COPY.inboxSources}</span></span></p>
  ${toast}
  <ul class="thread-list">${[...scam, ...others].join('')}</ul>
</section>`;
}
