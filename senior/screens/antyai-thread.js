// Rozmowa w grupie „Sąsiedzi z osiedla” z przekazanym obrazkiem-reklamą (Tryb Anty-AI). Zależnie od poziomu:
// - wyłączony: zwykła wiadomość, bez oznaczeń;
// - ostrzegaj: nad obrazkiem pasek „Tryb Anty-AI: to może być nieprawdziwe…”, pod wiadomością karta z powodami
//   i przyciski „Zapytaj rodzinę” (potem potwierdzenie) i „Usuń”;
// - blokuj: obrazek i podpis zasłonięte („Zablokowane: …”) z „Pokaż mimo to”, reszta jak przy „ostrzegaj”.
// Link w podpisie jest tylko przekreślonym tekstem (nigdy a[href], nic nie otwiera).
import { AI_COPY, AI_MESSAGE } from '../../shared/data-antyai.js';
import { backButton } from '../parts/button.js';
import { sourceLabel } from './inbox.js';
import { aiAdFigure, aiButton, aiIcon, levelOf } from '../parts/antyai.js';

function adContent(state) {
  const level = levelOf(state);
  if (level === 'block' && !state.aiRevealed) {
    return `<div class="ai-cover" data-ai-cover>${aiIcon('eyeOff', 'ai-cover__icon')}`
      + `<p class="ai-cover__text">${AI_COPY.blocked}</p>`
      + '<button type="button" class="btn-pill" data-action="ai-reveal">'
      + `${aiIcon('eye')}<span>${AI_COPY.btnShow}</span></button></div>`;
  }
  const bar = level === 'off'
    ? ''
    : `<p class="ai-bar" data-ai-bar>${aiIcon('robot')}<span>${AI_COPY.bar}</span></p>`;
  const link = `<span class="link-struck ai-link">${aiIcon('blocked')}`
    + `<span class="link-struck__text">${AI_MESSAGE.link}</span></span>`;
  return `${bar}${aiAdFigure()}<p class="bubble__text ai-caption">${AI_MESSAGE.cta} ${link}</p>`;
}

// Karta z powodami („nie wykryje wszystkiego” mówi ekran ustawień).
function whyCard() {
  const reasons = AI_COPY.reasons.map((r) => `<li class="ai-why__reason">${aiIcon('notice')}<span>${r}</span></li>`).join('');
  return `<div class="ai-why" data-ai-why>
    <h2 class="ai-why__title">${AI_COPY.whyTitle}</h2>
    <ul class="ai-why__reasons">${reasons}</ul>
  </div>`;
}

export function render(state) {
  const marked = levelOf(state) !== 'off';
  const ask = state.aiAsked
    ? `<p class="toast ai-asked" role="status">${aiIcon('check')}<span>${AI_COPY.asked}</span></p>`
    : aiButton('ai-ask', 'family', AI_COPY.btnAsk);
  const actions = marked
    ? `${whyCard()}<div class="actions ai-actions${state.aiAsked ? ' is-asked' : ''}">${ask}${aiButton('ai-delete', 'trash', AI_COPY.btnDelete, { variant: 'secondary' })}</div>`
    : '';
  return `<section data-screen="ai-thread" class="screen thread ai-thread">
  <div class="topbar">${backButton()}</div>
  <h1 class="thread__name">${AI_MESSAGE.group}</h1>
  <div class="bubble ai-bubble" data-bubble>
    <div class="ai-bubble__head"><p class="ai-bubble__author">${AI_MESSAGE.author}</p>`
    + `<p class="bubble__time">${sourceLabel(AI_MESSAGE.source)}<span>${AI_MESSAGE.time}</span></p></div>
    <p class="bubble__text ai-bubble__intro">${AI_MESSAGE.intro}</p>
    ${adContent(state)}
  </div>
  ${actions}
</section>`;
}
