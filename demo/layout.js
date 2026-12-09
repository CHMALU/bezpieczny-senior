// Układ widoku demo: panel o stałej szerokości obok ramki telefonu, marginesy wokół i między nimi.
// Wymiary muszą się zgadzać z demo/demo.css (--panel-w, --margin, .device).

// Ekran telefonu 390×844 (iframe) i ramka 16 px z każdej strony.
export const PHONE = { w: 390 + 2 * 16, h: 844 + 2 * 16 };
export const PANEL_W = 340;
export const MARGIN = 32;
// Poniżej tej skali ramka i tak by się nie zmieściła czytelnie; okno jest po prostu za małe.
const MIN_SCALE = 0.25;

// Największa skala ≤ 1, przy której ramka mieści się obok panelu (margines z lewej, między i z prawej) i w wysokości
// okna (margines u góry i u dołu).
export function fitScale(viewportW, viewportH, panelW = PANEL_W, phone = PHONE, margin = MARGIN) {
  const byWidth = (viewportW - panelW - 3 * margin) / phone.w;
  const byHeight = (viewportH - 2 * margin) / phone.h;
  return Math.max(MIN_SCALE, Math.min(1, byWidth, byHeight));
}
