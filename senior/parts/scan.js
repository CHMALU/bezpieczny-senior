// Pokaz, jak Tarcza sprawdza SMS (bez prawdziwego wykrywania). HTML banera i karty ostrzeżenia jest od razu
// w stanie końcowym; te funkcje cofają go do początku pokazu i odsłaniają kolejne etapy. Wygląd etapów w motion.css.
// app.js woła je tylko bez prefers-reduced-motion; zwracają sprzątanie (zatrzymanie licznika).
import { SCAN_MS, CHECK_STEP_MS } from '../../shared/scenario.js';

// Baner: przez SCAN_MS „Tarcza sprawdza wiadomość…” z paskiem postępu, potem wynik.
export function playBannerScan(banner) {
  banner.dataset.bannerPhase = 'scanning';
  banner.style.setProperty('--scan-ms', `${SCAN_MS}ms`);
  const timer = setTimeout(() => { banner.dataset.bannerPhase = 'done'; }, SCAN_MS);
  return () => clearTimeout(timer);
}

// Karta ostrzeżenia: sprawdzenie i pokazuje „Sprawdzam…” od i·CHECK_STEP_MS, a wynik od (i + 1)·CHECK_STEP_MS.
// Stany wierszy: waiting (jeszcze niewidoczny), pending, done; karta: running, a na końcu finished.
export function playChecks(card) {
  const rows = [...card.querySelectorAll('[data-check]')];
  let step = 0;
  const show = () => {
    rows.forEach((row, i) => {
      row.dataset.checkState = i < step ? 'done' : i === step ? 'pending' : 'waiting';
    });
    card.dataset.checks = step < rows.length ? 'running' : 'finished';
  };
  show();
  const timer = setInterval(() => {
    step += 1;
    show();
    if (step >= rows.length) clearInterval(timer);
  }, CHECK_STEP_MS);
  return () => clearInterval(timer);
}
