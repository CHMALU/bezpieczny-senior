// Tablica w aplikacji społecznościowej (#/feed, ikona „Facebook” na pulpicie): jasna tablica jak w takiej aplikacji,
// ale bez jej logo w środku. Posty fikcyjne i rysowane (parts/feed-art.js). Tryb Anty-AI działa na niej jako osobna
// warstwa Bezpiecznego Seniora (zielona tarcza, wyraźnie inna niż tablica):
// - obrazek grupy działkowców: miękka etykieta „może być zrobione przez AI” z wyjaśnieniem po dotknięciu;
// - sponsorowany film-reklama: gdy wjedzie w okno, po chwili przykrywa go nakładka (film staje i się rozmywa)
//   z „Dlaczego?”, „Zapytaj rodzinę”, „Ukryj reklamę” i 🔊; przy „Blokuj” cały post jest zasłonięty („Pokaż mimo to”);
// - poziom „Wyłączony”: żadnych oznaczeń.
// Tablica przewija się we własnym pojemniku; przebudowa po dotknięciu zachowuje miejsce, krok panelu przewija do posta.
import { AI_COPY, FEED } from '../../shared/data-antyai.js';
import { COPY } from '../../shared/data.js';
import { pillButton } from '../parts/button.js';
import { shieldMark } from '../parts/icons.js';
import { aiIcon, levelOf } from '../parts/antyai.js';
import { adVideoArt, cakePhoto, pumpkinPhoto, storyArt, walkPhoto } from '../parts/feed-art.js';

// Ikony tablicy (ozdobne, aria-hidden), obrys jak w parts/icons.js.
const PATHS = {
  plus: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M7.5 12h9"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
  chat: '<path d="M12 3.5c-4.9 0-8.5 3.5-8.5 8 0 2.4 1 4.5 2.7 6v3l2.9-1.6c.9.3 1.9.4 2.9.4 4.9 0 8.5-3.5 8.5-8s-3.6-7.8-8.5-7.8z"/>'
    + '<path d="M7.5 13.5l3-3 2.5 2 3.5-3"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z"/>',
  video: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
  friends: '<circle cx="9" cy="8.5" r="3.25"/><path d="M3 19.5a6 6 0 0 1 12 0"/><circle cx="17" cy="9.5" r="2.5"/>'
    + '<path d="M15.75 14.6A4.75 4.75 0 0 1 21.5 19"/>',
  shop: '<path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16M4 9.5v10h16v-10M9.5 19.5v-5h5v5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
  dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.5"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  like: '<path d="M7.5 10.5v9h-3v-9zM7.5 10.5l3.5-6.5c1.5 0 2.5 1 2.5 2.5V9.5h5a1.75 1.75 0 0 1 1.7 2.1l-1.5 6.5'
    + 'a1.75 1.75 0 0 1-1.7 1.4H7.5"/>',
  comment: '<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/>',
  share: '<path d="M13.5 5l7 6.5-7 6.5v-3.5c-5 0-8 1.5-10 5 .5-5.5 3.5-9.5 10-10z"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.75"/>'
    + '<path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>',
  sound: '<path d="M4 9.5h3.5l5-4v13l-5-4H4z"/><path d="M16 9a4.25 4.25 0 0 1 0 6"/>',
};
const ico = (name, cls = '') => `<svg class="ficon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" `
  + 'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" '
  + `focusable="false">${PATHS[name]}</svg>`;

const avatar = (initials, tone, square = false) => `<span class="favatar favatar--${tone}${square ? ' is-square' : ''}" `
  + `aria-hidden="true">${initials}</span>`;

function head({ author, initials, meta, by }, tone, { square = false } = {}) {
  const sub = by ? `<span class="post__by">${by}</span> · ${meta}` : meta;
  return `<header class="post__head">${avatar(initials, tone, square)}<div class="post__who">`
    + `<p class="post__author">${author}</p><p class="post__meta">${sub} · ${ico('globe', 'ficon--tiny')}</p></div>`
    + `<span class="post__tools">${ico('dots')}${ico('close')}</span></header>`;
}

function footer({ likes, comments }) {
  return `<div class="post__counts"><span class="post__reacts"><span class="react react--like">${ico('like')}</span>`
    + `<span class="react react--love" aria-hidden="true">♥</span>${likes}</span><span>${comments}</span></div>`
    + `<div class="post__actions" aria-hidden="true"><span>${ico('like')}${FEED.like}</span>`
    + `<span>${ico('comment')}${FEED.comment}</span><span>${ico('share')}${FEED.share}</span></div>`;
}

function photoPost(id, post, tone, art, { square = false, extra = '', label = '' } = {}) {
  return `<article class="post" data-post="${id}" aria-label="${post.author}">${head(post, tone, { square })}`
    + `<p class="post__text">${post.text}</p><div class="post__media">${art}</div>${label}${extra}${footer(post)}</article>`;
}

// Miękka etykieta przy obrazku z AI: mała szara plakietka, po dotknięciu spokojne wyjaśnienie.
function softLabel(state) {
  const open = state.aiSoft;
  return `<button type="button" class="ai-soft" data-action="ai-soft" aria-expanded="${open}"`
    + `${open ? ' aria-controls="ai-soft-text"' : ''}>${shieldMark('ai-soft__mark')}<span>${AI_COPY.soft}</span></button>`;
}
const softText = () => `<p class="ai-soft__text" id="ai-soft-text">${aiIcon('robot')}<span>${AI_COPY.softText}</span></p>`;

// Nagłówek warstwy Bezpiecznego Seniora (tarcza i nazwa), opcjonalnie z przyciskiem po prawej.
const brand = (extra = '') => `<div class="bs-layer__brand">${shieldMark('bs-layer__mark')}`
  + `<span class="bs-layer__name">${AI_COPY.brand}</span>${extra}</div>`;

const bsButton = (action, iconName, label, { primary = false, attrs = '' } = {}) => `<button type="button" `
  + `class="bs-btn${primary ? ' bs-btn--primary' : ''}" data-action="${action}"${attrs}>${aiIcon(iconName)}`
  + `<span>${label}</span></button>`;

function warnLayer(state, env) {
  const speak = env.voiceAvailable ? pillButton('ai-speak', 'speaker', COPY.btnSpeak) : '';
  const why = state.aiWhy
    ? `<div class="bs-why" id="bs-why"><p class="bs-why__title">${AI_COPY.whyTitle}</p><ul class="bs-why__list">`
      + `${AI_COPY.reasons.map((r) => `<li>${aiIcon('notice')}<span>${r}</span></li>`).join('')}</ul></div>`
    : '';
  const ask = state.aiAsked
    ? `<p class="bs-asked" role="status">${aiIcon('check')}<span>${AI_COPY.asked}</span></p>`
    : bsButton('ai-ask', 'family', AI_COPY.btnAsk, { primary: true });
  return `<div class="bs-layer" role="region" aria-label="${AI_COPY.brand}: ${AI_COPY.warnTitle}" data-ai-layer>`
    + `${brand(speak)}<div class="bs-layer__body"><p class="bs-layer__title">${aiIcon('robot')}`
    + `<span>${AI_COPY.warnTitle}</span></p><p class="bs-layer__text">${AI_COPY.warnText}</p>${why}`
    + `<div class="bs-layer__actions">${ask}`
    + `${bsButton('ai-why', 'notice', AI_COPY.btnWhy, { attrs: ` aria-expanded="${state.aiWhy}"${state.aiWhy ? ' aria-controls="bs-why"' : ''}` })}`
    + `${bsButton('ai-hide', 'eyeOff', AI_COPY.btnHide)}</div></div></div>`;
}

// Sponsorowany film-reklama: kadr z prezenterem, napisy zmieniają się same (feed.css), pasek postępu i dźwięk.
function adPost(state, env) {
  const post = FEED.posts.ad;
  const level = levelOf(state);
  if (state.aiHidden) {
    return `<article class="post post--note" data-post="ad"><p class="bs-note">${shieldMark('bs-note__mark')}`
      + `<span>${AI_COPY.hidden}</span></p></article>`;
  }
  if (level === 'block' && !state.aiRevealed) {
    return `<article class="post post--note" data-post="ad"><div class="bs-layer bs-layer--blocked" data-ai-layer>`
      + `${brand()}<div class="bs-layer__body"><p class="bs-layer__title">${aiIcon('blocked')}`
      + `<span>${AI_COPY.blocked}</span></p><div class="bs-layer__actions">`
      + `${bsButton('ai-reveal', 'eye', AI_COPY.btnShow)}</div></div></div></article>`;
  }
  const warned = level !== 'off' && state.aiSeen;
  const watch = level === 'warn' && !state.aiSeen;
  const captions = post.captions.map((c) => `<span class="ad-video__caption">${c}</span>`).join('');
  const video = `<div class="ad-video${warned ? ' is-paused' : ''}" role="img" aria-label="Film: ${post.presenter}">`
    + `${adVideoArt()}<span class="ad-video__name">${post.presenter}</span>`
    + `<span class="ad-video__captions">${captions}</span>`
    + `<span class="ad-video__bar"><span class="ad-video__progress"></span></span>`
    + `<span class="ad-video__sound">${ico('sound')}</span></div>`;
  const meta = `${FEED.sponsored}`;
  return `<article class="post" data-post="ad" aria-label="${post.author}: ${FEED.sponsored}">`
    + `${head({ ...post, meta }, 'ad', { square: true })}<p class="post__text">${post.text}</p>`
    + `<div class="ad-media"${watch ? ' data-ai-watch' : ''}>${video}${warned ? warnLayer(state, env) : ''}</div>`
    + `<div class="ad-cta"><div class="ad-cta__text"><p class="ad-cta__domain">${post.domain}</p>`
    + `<p class="ad-cta__headline">${post.headline}</p></div>`
    + `<button type="button" class="ad-cta__btn">${post.cta}</button></div>${footer(post)}</article>`;
}

function stories() {
  const own = `<li class="story story--own">${avatar('H', 'me')}<span class="story__plus">${ico('plus')}</span>`
    + `<span class="story__name">${FEED.createStory}</span></li>`;
  const others = FEED.stories.map(({ name, initials }, i) => `<li class="story">${storyArt(i)}`
    + `${avatar(initials, `s${i}`)}<span class="story__name">${name}</span></li>`).join('');
  return `<ul class="stories" aria-label="Relacje" tabindex="0">${own}${others}</ul>`;
}

export function render(state, env) {
  const level = levelOf(state);
  const { cake, pumpkin, walk, notice } = FEED.posts;
  const soft = level !== 'off';
  const tabs = ['home', 'video', 'friends', 'shop', 'bell', 'menu']
    .map((name, i) => `<span class="feed__tab${i === 0 ? ' is-active' : ''}">${ico(name)}</span>`).join('');
  return `<section data-screen="feed" class="screen feed" data-feed-at="${state.feedAt ?? 'top'}">
  <header class="feed__top"><h1 class="feed__title">${FEED.title}</h1>`
    + `<span class="feed__tools">${ico('plus')}${ico('search')}${ico('chat')}</span></header>
  <div class="feed__tabs" aria-hidden="true">${tabs}</div>
  <div class="feed__scroll" data-feed-scroll tabindex="0" role="region" aria-label="${FEED.title}">
    <div class="composer">${avatar('H', 'me')}<span class="composer__field">${FEED.composer}</span>${ico('photo', 'composer__photo')}</div>
    ${stories()}
    ${photoPost('cake', cake, 'p0', cakePhoto())}
    ${photoPost('pumpkin', pumpkin, 'p1', pumpkinPhoto(), {
    square: true, label: soft ? softLabel(state) : '', extra: soft && state.aiSoft ? softText() : '',
  })}
    ${adPost(state, env)}
    ${photoPost('walk', walk, 's3', walkPhoto())}
    <article class="post" data-post="notice" aria-label="${notice.author}">${head(notice, 'p2', { square: true })}`
    + `<p class="post__text post__text--big">${notice.text}</p>${footer(notice)}</article>
  </div>
</section>`;
}

// Miejsce przewinięcia między przebudowami ekranu (dotknięcie „Dlaczego?” przebudowuje całą tablicę).
const memory = { at: null, top: 0 };
// Po tylu ms od wjazdu filmu w okno kładziemy na nim nakładkę (widz zdąży zobaczyć, że film „gra”).
export const WARN_DELAY_MS = 1200;

// Krok panelu: obrazek AI przy górnej krawędzi; film tak, żeby było widać nagłówek posta, a gdy się zmieści, całą
// nakładkę Bezpiecznego Seniora (jej górna krawędź zawsze w oknie).
function targetTop(scroller, at) {
  if (!at.startsWith('ad')) return Math.max(0, (scroller.querySelector(`[data-post="${at}"]`)?.offsetTop ?? 0) - 8);
  const media = scroller.querySelector('[data-post="ad"] .ad-media') ?? scroller.querySelector('[data-post="ad"]');
  const layer = scroller.querySelector('[data-ai-layer]');
  let top = media.offsetTop - 56;
  if (layer) {
    const bottom = layer.offsetTop + layer.offsetHeight + 12;
    top = Math.min(Math.max(top, bottom - scroller.clientHeight), layer.offsetTop - 8);
  }
  return Math.max(0, top);
}

export function mount(section, env) {
  const scroller = section.querySelector('[data-feed-scroll]');
  const at = section.dataset.feedAt;
  scroller.scrollTop = env.entered ? 0 : memory.top;
  if (at !== 'top' && (env.entered || at !== memory.at)) {
    const smooth = !env.entered && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ top: targetTop(scroller, at), behavior: smooth ? 'smooth' : 'instant' });
  }
  memory.at = at;
  let timer = null;
  let observer = null;
  const watched = section.querySelector('[data-ai-watch]');
  if (watched && env.act && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      timer = entry.isIntersecting ? setTimeout(() => env.act({ type: 'ai.seen' }), WARN_DELAY_MS) : null;
    }, { root: scroller, threshold: 0.5 });
    observer.observe(watched);
  }
  return () => {
    memory.top = scroller.scrollTop;
    clearTimeout(timer);
    observer?.disconnect();
  };
}
