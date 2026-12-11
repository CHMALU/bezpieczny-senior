// Przyciski „Wypróbuj…” i „Zainstaluj…” (data-cta) otwierają okno „To prototyp” zamiast linku do sklepu. Linki
// w stopce (Regulamin, Polityka prywatności, Kontakt) otwierają to samo okno z własnym zdaniem (data-cta-text).
// Okno zamyka „Zamknij”, Escape (dialog modalny) albo dotknięcie tła poza oknem.
const dialog = document.querySelector('[data-dialog]');
const text = dialog.querySelector('[data-dialog-text]');
const defaultText = text.textContent;

for (const button of document.querySelectorAll('[data-cta]')) {
  button.addEventListener('click', () => {
    text.textContent = button.dataset.ctaText ?? defaultText;
    dialog.showModal();
  });
}

dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
// Treść okna leży w .dialog__body, więc kliknięcie w sam element dialog to kliknięcie w tło.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

// Pokaz modułów (#funkcje): jeden moduł rozwinięty naraz, telefon pokazuje jego zrzut, a etykieta nad telefonem mówi,
// czyj to telefon. Sam przechodzi dalej, gdy pasek pod modułem się zapełni (animationend, czas w CSS: --sc-cycle).
// Pasek stoi, gdy pokaz jest poza ekranem, pod kursorem albo ma fokus; „Zatrzymaj” i wybór modułu wyłączają
// przechodzenie (wybór na stałe, „Odtwórz” włącza z powrotem). Przy prefers-reduced-motion nic nie rusza się samo,
// a przycisku „Zatrzymaj” nie ma. Na telefonie przesunięcie palcem po zrzucie zmienia moduł.
const showcase = document.querySelector('[data-showcase]');
if (showcase) {
  const features = [...showcase.querySelectorAll('[data-feature]')];
  const buttons = features.map((feature) => feature.querySelector('button'));
  const shots = [...showcase.querySelectorAll('[data-shot]')];
  const whose = showcase.querySelector('[data-whose-label]');
  const pause = showcase.querySelector('[data-pause]');
  const pauseLabel = pause.querySelector('[data-pause-label]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const held = { view: true, hover: false, focus: false };
  let current = 0;

  const show = (index) => {
    current = (index + features.length) % features.length;
    features.forEach((feature, i) => {
      feature.classList.toggle('is-active', i === current);
      buttons[i].setAttribute('aria-expanded', String(i === current));
    });
    shots.forEach((shot, i) => {
      shot.classList.toggle('is-active', i === current);
      if (i === current) shot.removeAttribute('aria-hidden');
      else shot.setAttribute('aria-hidden', 'true');
    });
    whose.textContent = features[current].dataset.whose;
  };

  const setAuto = (on) => {
    showcase.classList.toggle('is-auto', on);
    pauseLabel.textContent = on ? 'Zatrzymaj' : 'Odtwórz';
    pause.querySelector('[data-icon-pause]').toggleAttribute('hidden', !on);
    pause.querySelector('[data-icon-play]').toggleAttribute('hidden', on);
  };
  const updateHeld = () => showcase.classList.toggle('is-held', held.view || held.hover || held.focus);

  buttons.forEach((button, i) => button.addEventListener('click', () => {
    setAuto(false);
    show(i);
  }));
  showcase.addEventListener('animationiteration', (event) => {
    if (event.animationName === 'showcase-fill') show(current + 1);
  });
  pause.addEventListener('click', () => setAuto(!showcase.classList.contains('is-auto')));

  showcase.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') { held.hover = true; updateHeld(); }
  });
  showcase.addEventListener('pointerleave', () => { held.hover = false; updateHeld(); });
  showcase.addEventListener('focusin', (event) => {
    held.focus = event.target !== pause;
    updateHeld();
  });
  showcase.addEventListener('focusout', () => { held.focus = false; updateHeld(); });
  new IntersectionObserver(([entry]) => {
    held.view = !entry.isIntersecting;
    updateHeld();
  }, { threshold: 0.5 }).observe(showcase);

  // Przesunięcie palcem po telefonie: w lewo następny moduł, w prawo poprzedni.
  const phone = showcase.querySelector('[data-phone]');
  let startX = null;
  phone.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') startX = event.clientX;
  });
  phone.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 40) return;
    setAuto(false);
    show(current + (dx < 0 ? 1 : -1));
  });
  phone.addEventListener('pointercancel', () => { startX = null; });

  updateHeld();
  if (!reduced.matches) {
    pause.hidden = false;
    setAuto(true);
  }
}
