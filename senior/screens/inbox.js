// Nasze Wiadomości: SMS i WhatsApp w jednej liście (przy każdej rozmowie tekstowa etykieta źródła, bez logo). Świeży
// podejrzany SMS na górze (czerwony znacznik: ikona ⚠ i etykieta tekstowa, nie tylko kolor), pod nim zwykłe rozmowy.
// Po „Usuń i zgłoś” podejrzanej już nie ma, a nad listą na chwilę komunikat o zgłoszeniu.
import { COPY, DAUGHTER, SCAM_SMS, THREADS } from '../../shared/data.js';
import { icon } from '../parts/icons.js';
import { backButton } from '../parts/button.js';
import { aiInboxItem } from '../parts/antyai.js';
import { AI_COPY } from '../../shared/data-antyai.js';

// Po tym czasie app.js chowa komunikat o zgłoszeniu (dismissToast); seniorka i widownia przy projektorze muszą zdążyć
// go przeczytać.
export const TOAST_MS = 8000;

// Etykieta źródła wiadomości („SMS”, „WhatsApp”), też w rozmowie.
export const sourceLabel = (source) => `<span class="source" data-source>${source}</span>`;

// tag: własny znacznik zamiast znacznika oszustwa (np. Tryb Anty-AI).
function item({ id, name, source, text, time, avatar, scam = false, unread = false, tag: ownTag = '' }) {
  const tag = scam
    ? `<span class="tag-scam">${icon('warning', 'icon--warning')}<span>${COPY.suspiciousLabel}</span></span>`
    : ownTag;
  return `<li class="thread-item" data-thread="${id}">`
    + `<button type="button" class="thread-item__btn${scam ? ' is-scam' : ''}${unread ? ' is-unread' : ''}" `
    + `data-action="open-thread" data-id="${id}"${id === DAUGHTER.id ? ` data-guide-target="${id}"` : ''}>`
    + `<span class="avatar${scam ? ' avatar--scam' : ''}" aria-hidden="true">${avatar}</span>`
    + '<span class="thread-item__body">'
    + `<span class="thread-item__top"><span class="thread-item__name">${name}</span>`
    + `<span class="thread-item__time">${time}</span></span>`
    + `<span class="thread-item__tags">${tag}${sourceLabel(source)}</span>`
    + `<span class="thread-item__text">${text}</span>`
    + '</span></button></li>';
}

export function render(state) {
  const scam = state.sms === 'unread' || state.sms === 'read'
    ? [item({ id: SCAM_SMS.id, name: SCAM_SMS.from, source: SCAM_SMS.source, text: SCAM_SMS.text, time: COPY.justNow,
      avatar: icon('warning'), scam: true, unread: state.sms === 'unread' })]
    : [];
  // Po wysłaniu zdjęcia (Pomocnik) rozmowa z Anną pokazuje je jako ostatnią wiadomość.
  const sent = (t) => (t.id === DAUGHTER.id && state.photoSent ? { text: COPY.photoPreview, time: COPY.justNow } : {});
  const others = THREADS.map((t) => item({ ...t, avatar: t.name[0], ...sent(t) }));
  const ai = aiInboxItem(state); // Tryb Anty-AI: grupa z reklamą (parts/antyai.js)
  if (ai) others.unshift(item(ai));
  const toastText = { reported: COPY.reportedText, 'ai-deleted': AI_COPY.deleted }[state.toast];
  const toast = toastText
    ? `<p class="toast" role="status">${icon('check')}<span>${toastText}</span></p>`
    : '';
  return `<section data-screen="inbox" class="screen inbox">
  <div class="topbar">${backButton()}</div>
  <h1 class="screen__title inbox__title">${COPY.inboxTitle}</h1>
  <p class="inbox__sources">${COPY.inboxSources}</p>
  ${toast}
  <ul class="thread-list">${[...scam, ...others].join('')}</ul>
</section>`;
}
