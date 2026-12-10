// Układ widoku demo: panel o stałej szerokości obok ramek telefonów (seniorka i Anna), marginesy wokół i między nimi.
// Wymiary muszą się zgadzać z demo/demo.css (--panel-w, --margin, .device).

// Ekran telefonu 390×844 (iframe) i ramka 16 px z każdej strony.
export const PHONE = { w: 390 + 2 * 16, h: 844 + 2 * 16 };
export const PANEL_W = 340;
export const MARGIN = 32;
// Telefony obok siebie na scenie: seniorki i Anny (rodzina/).
export const PHONES = 2;
// Poniżej tej skali ramka i tak by się nie zmieściła czytelnie; okno jest po prostu za małe.
const MIN_SCALE = 0.25;

// Największa skala ≤ 1, przy której ramki (phones obok siebie) mieszczą się obok panelu (margines z lewej, między
// każdą parą i z prawej) i w wysokości okna (margines u góry i u dołu).
export function fitScale(viewportW, viewportH, panelW = PANEL_W, phone = PHONE, margin = MARGIN, phones = PHONES) {
  const byWidth = (viewportW - panelW - (phones + 2) * margin) / (phones * phone.w);
  const byHeight = (viewportH - 2 * margin) / phone.h;
  return Math.max(MIN_SCALE, Math.min(1, byWidth, byHeight));
}
