// Warstwa prowadzenia Pomocnika nad prawdziwymi ekranami (stan: state.guide, shared/scenario.js). W kroku z celem:
// ramka wokół celu ([data-guide-target]) z przyciemnieniem reszty ekranu (cień ramki) i karta Pomocnika: „Krok N z 5”,
// polecenie, 🔊 „Przeczytaj” (gdy jest polski głos) i „Zakończ pomoc”. Po wysłaniu zdjęcia sama karta „Gotowe!”
// z „Zakończ” (bez przyciemnienia, ekran działa normalnie).
// Warstwa nie łapie dotknięć (pointer-events: none, poza kartą): dotknięcie obok celu zatrzymuje app.js. Pasek nawigacji
// i pasek zdalnej pomocy leżą nad nią. Położenie ramki i karty liczy mountGuide z getBoundingClientRect celu w każdej
// klatce (zmiana rozmiaru okna, przewinięcie, wejście ekranu). Ramka nie wychodzi poza okno ani na pasek nawigacji
// (przy celu na całą szerokość leży na jego brzegu). Karta nie zasłania celu ani tego, co ekran oznaczył jako ważne
// dla kroku ([data-guide-keep], np. adresat zdjęcia): najpierw na dole nad paskiem nawigacji, potem u góry pod paskiem
// stanu (i pod paskiem zdalnej pomocy), a gdy na niskim telefonie nie da się ani tak, ani tak, strona przewija się
// tak, żeby cel stanął tuż nad kartą na dole (zapas pod ekranem w senior.css). Każdy nowy krok zaczyna od góry ekranu.
import { COPY } from '../../shared/data.js';
import { GUIDE, GUIDE_STEPS, guideShown } from '../../shared/scenario.js';
import { icon } from './icons.js';
import { button, pillButton } from './button.js';

const GAP = 12; // odstęp karty od pasków
const PAD = 6; // odstęp ramki od celu
const RING = 14; // ramka wokół celu: 6 px odstępu i 8 px obwódki (senior.css, .guide__ring)
const EDGE = 14; // najmniejszy odstęp pudełka ramki od krawędzi okna i pasków (obwódka pulsuje do 12 px, motion.css)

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
  const spot = target ? '<div class="guide__ring" data-guide-ring hidden></div>' : '';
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
    // Górne paski: pasek stanu i w trakcie zdalnej pomocy pasek „Anna widzi Pani ekran” (karta u góry leży pod nimi).
    const bars = Math.max(rectOf(statusbar)?.bottom ?? 0, rectOf(document.querySelector('[data-remote-strip]'))?.bottom ?? 0);
    const top = bars + GAP;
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
    // Czego karta nie może zasłonić: cel z ramką i to, co ekran oznaczył jako ważne dla kroku.
    const ringed = r && { top: r.top - RING, bottom: r.bottom + RING };
    const keep = moving ? [] : [...view.querySelectorAll('[data-guide-keep]')].map(rectOf);
    const zones = [ringed, ...keep].filter(Boolean);
    const free = (cardTop) => zones.every((z) => !overlaps(z, cardTop, cardTop + cardH));
    let where = 'bottom';
    if (!free(bottomTop)) {
      // Przewinięcie, po którym wszystko stoi nad kartą na dole, i czy nic nie wejdzie wtedy pod górne paski.
      const lift = Math.max(...zones.map((z) => z.bottom)) - bottomTop + 4;
      const canLift = target && !moving && !lifted;
      if (free(top)) where = 'top';
      else if (canLift && zones.every((z) => z.top - lift >= top)) {
        lifted = true;
        window.scrollBy(0, lift);
        return;
      } else if (ringed && !overlaps(ringed, top, top + cardH)) where = 'top';
      else if (canLift) {
        // Nie da się oszczędzić wszystkiego (np. karta z podpowiedzią): przynajmniej cel stanie nad kartą na dole.
        lifted = true;
        window.scrollBy(0, ringed.bottom - bottomTop + 4);
        return;
      }
    }
    const key = JSON.stringify([where, top, navTop, innerWidth, moving,
      r && [r.left, r.top, r.width, r.height].map(Math.round)]);
    if (key === last) return;
    last = key;
    card.dataset.place = where;
    card.style.setProperty('--guide-top', `${top}px`);
    if (ring) {
      ring.hidden = !target || !r || moving;
      if (r) {
        // Ramka z odstępem od celu, ale w oknie: nie wychodzi za boki ekranu ani na paski (wtedy leży na brzegu celu).
        const left = Math.max(r.left - PAD, EDGE);
        const right = Math.min(r.right + PAD, innerWidth - EDGE);
        const ringTop = Math.max(r.top - PAD, bars + EDGE);
        const bottom = Math.min(r.bottom + PAD, navTop - EDGE);
        Object.assign(ring.style, {
          left: `${left}px`, top: `${ringTop}px`, width: `${right - left}px`, height: `${bottom - ringTop}px`,
          borderRadius: `max(16px, ${getComputedStyle(avoid).borderTopLeftRadius} + ${PAD}px)`,
        });
      }
    }
  }

  place();
  return () => cancelAnimationFrame(frame);
}
