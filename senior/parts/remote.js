// Zdalna pomoc po stronie seniorki (logika sesji: shared/remote.js, teksty: shared/data-zdalna.js, wygląd: remote.css).
// Anna prosi → karta zgody jak okno systemu nad bieżącym ekranem („Zgadzam się” / „Nie teraz”). Po zgodzie: pasek
// „Anna widzi Pani ekran” z odliczaniem („Zostało 15 minut”) i „Zakończ” pod paskiem stanu (w #app, przyklejony do góry,
// więc widać go zawsze i Anna też go widzi); po REMOTE_LIMIT_MIN minutach sesja kończy się sama. Telefon Anny dostaje
// ramki: HTML całego #app, rozmiar okna, przewinięcie okna i pojemników, które przewijają się same (REMOTE_SCROLLERS,
// np. tablica), po każdej zmianie DOM-u, przewinięciu i co POLL_MS, tylko gdy coś się zmieniło. Dotknięcie Anny:
// znacznik „Anna dotyka” w tym miejscu przez TAP_MARK_MS (podpis zawsze cały w oknie), potem zwykłe click() na
// przycisku pod punktem, więc działa jak dotknięcie seniorki (te same akcje app.js).
// Moduł ma własną magistralę: słyszy też EV.RESET wysłany przez app.js („Od nowa”, przytrzymanie zegara) i kończy sesję.
// Karta zgody i znaczniki leżą poza #app (nie trafiają do ramek); kliknięcia w nie łapie nasłuch na window w fazie
// przechwytywania, zanim zatrzyma je warstwa Pomocnika (app.js).
import { createBus, EV } from '../../shared/bus.js';
import { COPY } from '../../shared/data.js';
import { REMOTE_COPY as R } from '../../shared/data-zdalna.js';
import {
  REMOTE_EV, seniorStep, TAP_MARK_MS, FRAME_MS, POLL_MS, REMOTE_SCROLLERS, REMOTE_LIMIT_MIN, minutesLeft,
} from '../../shared/remote.js';
import { icon, shieldMark } from './icons.js';

// Co pod palcem Anny jest przyciskiem (to samo, co seniorka może nacisnąć).
const TAPPABLE = 'button, [data-action], [role="button"]';

const consentHtml = () => `<div class="remote-consent" data-remote-consent>
  <section class="remote-consent__card" role="alertdialog" aria-modal="true" aria-labelledby="remote-consent-title"
    aria-describedby="remote-consent-text">
    <p class="remote-consent__app">${shieldMark()}<span>${COPY.appName}</span></p>
    <div class="remote-consent__head"><span class="avatar" aria-hidden="true">A</span><div>`
  + `<h2 id="remote-consent-title" class="remote-consent__title">${R.consentTitle}</h2>`
  + `<p class="remote-consent__who">${R.consentWho}</p></div></div>
    <p id="remote-consent-text" class="remote-consent__text">${R.consentText}</p>
    <p class="remote-consent__note">${icon('check')}<span>${R.consentNote}</span></p>
    <div class="remote-consent__actions">
      <button type="button" class="btn" data-remote="accept">${icon('check')}<span class="btn__label">${R.btnAgree}</span></button>
      <button type="button" class="btn btn--secondary" data-remote="decline">${icon('cross')}`
  + `<span class="btn__label">${R.btnNotNow}</span></button>
    </div>
  </section>
</div>`;

const stripHtml = () => `<div class="remote-strip" data-remote-strip role="status">`
  + `<span class="remote-strip__dot" aria-hidden="true"></span><span class="remote-strip__text">${R.strip}`
  + `<small class="remote-strip__left" data-remote-left>${R.stripLeft(REMOTE_LIMIT_MIN)}</small></span>`
  + `<button type="button" class="remote-strip__end" data-remote="end">${icon('cross')}<span>${R.btnEnd}</span></button>`
  + '</div>';

// Odliczanie w pasku sprawdzamy co tyle ms (zmienia się co minutę).
const TICK_MS = 5000;
// Podpis „Anna dotyka” trzyma się tyle pikseli od krawędzi okna.
const LABEL_EDGE = 8;

const fromHtml = (html) => {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box.firstElementChild;
};

export function mountRemote(root) {
  const bus = createBus();
  const layer = document.createElement('div');
  layer.className = 'remote-layer';
  document.body.append(layer);
  let phase = 'idle';
  let strip = null;
  let observer = null;
  let frameTimer = null;
  let pollTimer = null;
  let tickTimer = null;
  let startedAt = 0;
  let lastFrame = '';
  const tapTimers = new Set();

  function sendFrame() {
    clearTimeout(frameTimer);
    frameTimer = null;
    if (phase !== 'active') return;
    const scrolls = [...root.querySelectorAll(REMOTE_SCROLLERS)].map((el) => ({ top: el.scrollTop, left: el.scrollLeft }));
    const frame = { html: root.outerHTML, width: innerWidth, height: innerHeight, scrollX, scrollY, scrolls };
    const key = `${frame.width}x${frame.height}@${frame.scrollX},${frame.scrollY}`
      + `${scrolls.map((p) => `;${p.top},${p.left}`).join('')}|${frame.html}`;
    if (key === lastFrame) return;
    lastFrame = key;
    bus.emit(REMOTE_EV.FRAME, frame);
  }

  const scheduleFrame = () => {
    if (!frameTimer) frameTimer = setTimeout(sendFrame, FRAME_MS);
  };

  // Odliczanie w pasku; po REMOTE_LIMIT_MIN minutach sesja kończy się sama (jak przyciskiem „Zakończ”).
  function tick() {
    const left = minutesLeft(Date.now() - startedAt);
    if (left <= 0) {
      ACTS.end();
      return;
    }
    const label = strip?.querySelector('[data-remote-left]');
    const text = R.stripLeft(left);
    if (label && label.textContent !== text) label.textContent = text;
  }

  function start() {
    strip = fromHtml(stripHtml());
    (root.querySelector('.statusbar') ?? root.firstElementChild)?.after(strip);
    startedAt = Date.now();
    tickTimer = setInterval(tick, TICK_MS);
    lastFrame = '';
    observer = new MutationObserver(scheduleFrame);
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    // W fazie przechwytywania słychać też przewijanie pojemników (tablica), nie tylko okna.
    addEventListener('scroll', scheduleFrame, { passive: true, capture: true });
    addEventListener('resize', scheduleFrame);
    pollTimer = setInterval(sendFrame, POLL_MS);
    sendFrame();
  }

  function stop() {
    observer?.disconnect();
    observer = null;
    clearTimeout(frameTimer);
    frameTimer = null;
    clearInterval(pollTimer);
    pollTimer = null;
    clearInterval(tickTimer);
    tickTimer = null;
    removeEventListener('scroll', scheduleFrame, { capture: true });
    removeEventListener('resize', scheduleFrame);
    strip?.remove();
    strip = null;
    for (const timer of tapTimers) clearTimeout(timer);
    tapTimers.clear();
    document.querySelectorAll('[data-remote-marker]').forEach((mark) => mark.remove());
  }

  // Przejście sesji; false, gdy w tej fazie nic się nie zmienia.
  function go(input) {
    const prev = phase;
    const next = seniorStep(prev, input);
    if (next === prev) return false;
    phase = next;
    layer.innerHTML = phase === 'consent' ? consentHtml() : '';
    if (phase === 'active') start();
    else if (prev === 'active') stop();
    return true;
  }

  // Odpowiedź idzie przed pierwszą ramką: telefon Anny przechodzi na podgląd, zanim ramka przyjdzie.
  const ACTS = {
    accept: () => {
      if (phase !== 'consent') return;
      bus.emit(REMOTE_EV.ANSWER, { accepted: true });
      go('accept');
    },
    decline: () => {
      if (phase !== 'consent') return;
      bus.emit(REMOTE_EV.ANSWER, { accepted: false });
      go('decline');
    },
    end: () => {
      if (phase !== 'active') return;
      bus.emit(REMOTE_EV.END, { by: 'senior' });
      go('end');
    },
  };

  addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('[data-remote]');
    if (!button && !layer.contains(target)) return;
    // Karta zgody zasłania ekran: dotknięcia obok przycisków nic nie robią (nie trafiają do app.js).
    event.stopPropagation();
    event.preventDefault();
    if (button && Object.hasOwn(ACTS, button.dataset.remote)) ACTS[button.dataset.remote]();
  }, true);

  // Dotknięcie Anny: najpierw widoczny znacznik w tym miejscu, potem dotknięcie przycisku pod nim (znacznik nie łapie
  // dotknięć, więc elementFromPoint go pomija). Podpis nad punktem, przy krawędzi przesunięty do środka okna, a przy
  // samej górze pod punktem.
  function remoteTap(x, y) {
    const mark = fromHtml(`<div class="remote-mark" data-remote-marker style="left:${x}px;top:${y}px">`
      + `<span class="remote-mark__ring"></span><span class="remote-mark__label">${R.marker}</span></div>`);
    document.body.append(mark);
    const label = mark.querySelector('.remote-mark__label');
    const { width, height } = label.getBoundingClientRect();
    const left = Math.min(Math.max(x - width / 2, LABEL_EDGE), innerWidth - LABEL_EDGE - width);
    label.style.left = `${left - x}px`;
    if (y - 38 - height < LABEL_EDGE) label.dataset.below = '';
    const timer = setTimeout(() => {
      tapTimers.delete(timer);
      mark.remove();
      if (phase !== 'active') return;
      document.elementFromPoint(x, y)?.closest(TAPPABLE)?.click();
    }, TAP_MARK_MS);
    tapTimers.add(timer);
  }

  bus.on(REMOTE_EV.REQUEST, () => {
    // Telefon Anny prosi drugi raz w trakcie sesji (np. po przeładowaniu): sesja trwa, ramka od nowa.
    if (phase === 'active') {
      bus.emit(REMOTE_EV.ANSWER, { accepted: true });
      lastFrame = '';
      sendFrame();
      return;
    }
    go('request');
  });
  bus.on(REMOTE_EV.END, () => go('end'));
  bus.on(REMOTE_EV.TAP, ({ x, y }) => {
    if (phase === 'active' && Number.isFinite(x) && Number.isFinite(y)) remoteTap(x, y);
  });
  bus.on(EV.RESET, () => go('reset'));
}
