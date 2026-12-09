// Wejścia ekranów aplikacji seniora (keyframes w motion.css). Treść ekranu jest od razu końcowa, ruch ją tylko
// odsłania i nie blokuje dotknięć. Przy prefers-reduced-motion: reduce nie ma żadnego ruchu.

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const px = (n) => `${Math.round(n)}px`;

// Nowy ekran wchodzi: zwykle zanikanie z przesunięciem (data-enter="in"; blokada po swojemu, w CSS), a z prostokąta
// `from` (ikona aplikacji na pulpicie) rośnie do całego ekranu (data-enter="grow"). Zwraca obietnicę końca wzrostu
// (do tego czasu tło korzenia zostaje stare, rosnący ekran ma własne) albo null, gdy nie ma na co czekać.
export function enterScreen(section, from) {
  if (reducedMotion()) return null;
  if (!from) {
    section.dataset.enter = 'in';
    return null;
  }
  const box = section.getBoundingClientRect();
  const inset = [from.top - box.top, box.right - from.right, box.bottom - from.bottom, from.left - box.left];
  section.style.setProperty('--grow-clip', `inset(${inset.map(px).join(' ')} round 24px)`);
  section.style.setProperty('--grow-origin',
    `${px(from.left + from.width / 2 - box.left)} ${px(from.top + from.height / 2 - box.top)}`);
  section.dataset.enter = 'grow';
  return new Promise((resolve) => {
    const done = (event) => {
      if (event.target !== section) return; // animacje w środku ekranu też wysyłają te zdarzenia
      section.removeEventListener('animationend', done);
      section.removeEventListener('animationcancel', done);
      resolve();
    };
    section.addEventListener('animationend', done);
    section.addEventListener('animationcancel', done);
  });
}
