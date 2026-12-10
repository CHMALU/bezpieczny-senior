// Warstwa prowadzenia Pomocnika nad prawdziwymi ekranami (stan: state.guide, shared/scenario.js). W kroku z celem:
// ramka wokół celu ([data-guide-target]) z przyciemnieniem reszty ekranu (cień ramki), delikatna strzałka i karta
// Pomocnika: „Krok N z 5”, polecenie, 🔊 „Przeczytaj” (gdy jest polski głos) i „Zakończ pomoc”. Po wysłaniu zdjęcia
// sama karta „Gotowe!” z „Zakończ” (bez przyciemnienia, ekran działa normalnie).
// Warstwa nie łapie dotknięć (pointer-events: none, poza kartą): dotknięcie obok celu zatrzymuje app.js. Pasek stanu
// i pasek nawigacji leżą nad nią. Położenie ramki, strzałki i karty liczy mountGuide z getBoundingClientRect celu
// w każdej klatce (zmiana rozmiaru okna, przewinięcie, wejście ekranu); karta jest na dole nad paskiem nawigacji, a gdy
// zasłoniłaby cel (albo wysłane zdjęcie), u góry. Gdy na niskim telefonie nie mieści się ani pod celem, ani nad nim
// (np. z podpowiedzią), strona przewija się tak, żeby cel stanął tuż nad kartą (zapas pod ekranem w senior.css). Każdy
// nowy krok zaczyna od góry ekranu.
import { COPY } from '../../shared/data.js';
import { GUIDE, GUIDE_STEPS, guideShown } from '../../shared/scenario.js';
import { icon } from './icons.js';
import { button, pillButton } from './button.js';

const GAP = 12; // odstęp karty od pasków
const RING = 14; // ramka wokół celu: 6 px odstępu i 8 px obwódki (senior.css, .guide__ring)

export function renderGuide(state, env) {
  if (!guideShown(state)) return '';
  const done = state.guide === 'done';
  const { target } = GUIDE[state.guide];
  const count = done ? COPY.helperTitle : COPY.guideCount(GUIDE_STEPS.indexOf(state.guide) + 1, GUIDE_STEPS.length);
  const speak = env.voiceAvailable ? pillButton('guide-speak', 'speaker', COPY.btnSpeak) : '';
  const hint = state.guideHint
    ? `<p class="guide__hint" data-guide-hint>${icon('help')}<span>${COPY.guideMiss}</span></p>`
    : '';
  const end = done
    ? button('end-guide', 'check', COPY.btnFinish)
    : pillButton('end-guide', 'cross', COPY.btnEndGuide);
  const spot = target
    ? '<div class="guide__ring" data-guide-ring hidden></div>'
      + `<div class="guide__arrow" data-guide-arrow hidden>${icon('arrowDown')}</div>`
    : '';
  return `<div class="guide${done ? ' guide--done' : ''}" data-guide="${state.guide}"${target ? ` data-guide-for="${target}"` : ''}>
  ${spot}
  <section class="guide__card" data-guide-card data-place="bottom" aria-label="${COPY.helperTitle} ${COPY.aiBadge}">
    <div class="guide__top"><p class="guide__count"><span class="ai-badge">${COPY.aiBadge}</span>`
    + `<span>${count}</span></p>${speak}</div>
    <p class="guide__text" aria-live="polite">${done ? COPY.guideDone : COPY.guideSteps[state.guide]}</p>
    ${hint}
    <div class="guide__end">${end}</div>
  </section>
</div>`;
}

const rectOf = (el) => el?.getBoundingClientRect() ?? null;
const overlaps = (a, top, bottom) => a.bottom > top && a.top < bottom;

// Krok ostatnio podłączonej warstwy: przebudowa w tym samym kroku (np. podpowiedź) nie przewija strony na górę.
let mountedStep = null;

// Pozycje w każdej klatce, zapis do DOM tylko przy zmianie. Zwraca sprzątanie (koniec pętli).
export function mountGuide(layer, view) {
  if (layer.dataset.guide !== mountedStep) {
    mountedStep = layer.dataset.guide;
    window.scrollTo(0, 0);
  }
  const ring = layer.querySelector('[data-guide-ring]');
  const arrow = layer.querySelector('[data-guide-arrow]');
  const card = layer.querySelector('[data-guide-card]');
  const targetName = layer.dataset.guideFor;
  const navbar = document.querySelector('[data-navbar]');
  const statusbar = document.querySelector('.statusbar');
  let last = '';
  let frame = 0;
  let scrolled = false;
  let lifted = false;

  function place() {
    frame = requestAnimationFrame(place);
    const section = view.firstElementChild;
    // Ekran jeszcze wchodzi (rośnie z ikony, wsuwa się): ramka poczeka na jego końcowe położenie.
    const moving = section?.getAnimations().some((a) => a.playState === 'running') ?? false;
    const target = targetName ? view.querySelector(`[data-guide-target="${targetName}"]`) : null;
    const avoid = target ?? view.querySelector('[data-sent-photo]');
    const top = (rectOf(statusbar)?.bottom ?? 0) + GAP;
    const navTop = rectOf(navbar)?.top ?? innerHeight;
    const cardH = card.offsetHeight;
    // Cel poza widokiem (np. przewinięta strona): raz przewijamy go na środek.
    const r = rectOf(avoid);
    if (r && !moving && !scrolled && (r.top < top || r.bottom > navTop)) {
      scrolled = true;
      avoid.scrollIntoView({ block: 'center' });
      return;
    }
    const bottomTop = navTop - GAP - cardH;
    // Cel z ramką (odstęp i obwódka ramki wokół celu).
    const ringed = r && { top: r.top - RING, bottom: r.bottom + RING };
    const underCard = ringed && overlaps(ringed, bottomTop, navTop);
    const overCard = ringed && overlaps(ringed, top, top + cardH);
    if (underCard && overCard && target && !moving && !lifted) {
      lifted = true;
      window.scrollBy(0, ringed.bottom - bottomTop + 4);
      return;
    }
    const where = underCard && !overCard ? 'top' : 'bottom';
    const cardTop = where === 'top' ? top : bottomTop;
    let arrowAt = null;
    if (target && r && !moving) {
      const size = 48;
      const above = r.top - 14 - size;
      const below = r.bottom + 14;
      const free = (y) => y >= top && y + size <= navTop && !overlaps({ top: y, bottom: y + size }, cardTop, cardTop + cardH);
      const x = Math.min(Math.max(r.left + r.width / 2 - size / 2, 8), innerWidth - size - 8);
      if (free(above)) arrowAt = { x, y: above, up: false };
      else if (free(below)) arrowAt = { x, y: below, up: true };
    }
    const key = JSON.stringify([where, moving, r && [r.left, r.top, r.width, r.height].map(Math.round), arrowAt]);
    if (key === last) return;
    last = key;
    card.dataset.place = where;
    if (ring) {
      ring.hidden = !target || !r || moving;
      if (r) {
        const pad = 6; // ramka z odstępem od celu, zaokrąglona jak on
        Object.assign(ring.style, {
          left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`,
          height: `${r.height + 2 * pad}px`, borderRadius: `calc(${getComputedStyle(avoid).borderTopLeftRadius} + ${pad}px)`,
        });
      }
    }
    if (arrow) {
      arrow.hidden = !arrowAt;
      if (arrowAt) {
        Object.assign(arrow.style, { left: `${arrowAt.x}px`, top: `${arrowAt.y}px` });
        arrow.dataset.dir = arrowAt.up ? 'up' : 'down';
      }
    }
  }

  place();
  return () => cancelAnimationFrame(frame);
}
