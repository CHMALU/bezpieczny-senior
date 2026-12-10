// Zdalna pomoc na telefonie Anny: ekran „Ekran mamy” z podglądem na żywo (logika: shared/remote.js, teksty:
// shared/data-zdalna.js). Podgląd to ramka ekran.html (style aplikacji seniorki, sandbox bez skryptów, treść inert),
// do której wstawiamy HTML z ramek seniorki (REMOTE_EV.FRAME) i ustawiamy jej przewinięcie: okna i pojemników, które
// u seniorki przewijają się same (REMOTE_SCROLLERS, np. tablica), więc Anna widzi to samo co mama. Ramka ma rozmiar okna
// seniorki i jest zmniejszona transform: scale() do pudełka na ekranie. Dotknięcia łapie przezroczysta warstwa nad
// ramką: punkt w pikselach okna seniorki idzie do onTap (app.js wysyła REMOTE_EV.TAP).
import { REMOTE_COPY as R } from '../shared/data-zdalna.js';
import { fitScale, toSeniorPoint, REMOTE_SCROLLERS } from '../shared/remote.js';
import { icon } from '../senior/parts/icons.js';

export const renderRemote = (remoteIcon) => `<section data-screen="family-remote" class="screen remote">
  <header class="remote__head">${remoteIcon}<h1 class="remote__title">${R.title}</h1>`
  + `<span class="remote__live">${R.live}</span></header>
  <p class="remote__hint">${R.hint}</p>
  <div class="mirror" data-mirror-box>
    <div class="mirror__screen" data-mirror-screen>
      <iframe class="mirror__frame" src="ekran.html" title="${R.title}" sandbox="allow-same-origin" data-mirror></iframe>
      <div class="mirror__touch" data-mirror-touch></div>
      <p class="mirror__wait" data-mirror-wait>${R.waiting}</p>
    </div>
  </div>
  <p class="remote__banks">${icon('blocked')}<span>${R.banks}</span></p>
  <button type="button" class="btn btn--tonal remote__end" data-action="remote-end">${icon('cross')}`
  + `<span>${R.btnEndHelp}</span></button>
</section>`;

// Podłącza podgląd w sekcji z renderRemote. Zwraca { show(frame), destroy() }.
export function mountMirror(section, onTap) {
  const box = section.querySelector('[data-mirror-box]');
  const screen = section.querySelector('[data-mirror-screen]');
  const frameEl = section.querySelector('[data-mirror]');
  const touch = section.querySelector('[data-mirror-touch]');
  const wait = section.querySelector('[data-mirror-wait]');
  let frame = null;
  let loaded = false;
  let shownHtml = null;

  function layout() {
    if (!frame) return;
    const scale = fitScale(frame, { width: box.clientWidth, height: box.clientHeight });
    screen.style.width = `${frame.width * scale}px`;
    screen.style.height = `${frame.height * scale}px`;
    frameEl.style.width = `${frame.width}px`;
    frameEl.style.height = `${frame.height}px`;
    frameEl.style.transform = `scale(${scale})`;
  }

  function apply() {
    const doc = loaded ? frameEl.contentDocument : null;
    if (!frame || !doc?.body) return;
    if (frame.html !== shownHtml) {
      doc.body.innerHTML = frame.html;
      shownHtml = frame.html;
    }
    frameEl.contentWindow.scrollTo(frame.scrollX ?? 0, frame.scrollY ?? 0);
    const scrollers = doc.querySelectorAll(REMOTE_SCROLLERS);
    (frame.scrolls ?? []).forEach(({ top, left }, i) => {
      if (!scrollers[i]) return;
      scrollers[i].scrollTop = top;
      scrollers[i].scrollLeft = left;
    });
    wait.hidden = true;
    screen.dataset.ready = 'true';
  }

  frameEl.addEventListener('load', () => {
    loaded = true;
    apply();
  });
  const resize = new ResizeObserver(layout);
  resize.observe(box);

  // Krótki ślad dotknięcia u Anny (mama widzi u siebie znacznik „Anna dotyka”).
  function ripple(x, y) {
    const dot = document.createElement('span');
    dot.className = 'mirror__tap';
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    screen.append(dot);
    setTimeout(() => dot.remove(), 600);
  }

  touch.addEventListener('click', (event) => {
    if (!frame || screen.dataset.ready !== 'true') return;
    const rect = touch.getBoundingClientRect();
    const point = toSeniorPoint(event.clientX, event.clientY, rect, rect.width / frame.width);
    if (point.x < 0 || point.y < 0 || point.x > frame.width || point.y > frame.height) return;
    ripple(event.clientX - rect.left, event.clientY - rect.top);
    onTap(point);
  });

  return {
    show(next) {
      frame = next;
      layout();
      apply();
    },
    destroy() {
      resize.disconnect();
    },
  };
}
