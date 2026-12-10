// Układ widoku demo: panel o stałej szerokości obok ramek telefonów (seniorka i Anna), marginesy wokół i między nimi.
// Wymiary muszą się zgadzać z demo/demo.css (--panel-w, --margin, --label-h, .device).

// Ekran telefonu 390×844 (iframe) i ramka 16 px z każdej strony.
export const PHONE = { w: 390 + 2 * 16, h: 844 + 2 * 16 };
// Podpis nad telefonem („Halina, 75 lat”, „Anna, córka”) przy skali 1; skaluje się razem z telefonem.
export const LABEL_H = 56;
export const PANEL_W = 340;
export const MARGIN = 32;
// Telefony obok siebie na scenie: seniorki i Anny (rodzina/).
export const PHONES = 2;
// Poniżej tej skali ramka i tak by się nie zmieściła czytelnie; okno jest po prostu za małe.
const MIN_SCALE = 0.25;

// Największa skala, przy której ramki z podpisami (phones obok siebie) mieszczą się obok panelu (margines z lewej,
// między każdą parą i z prawej) i w wysokości okna (margines u góry i u dołu). Bez górnej granicy: na 1080p telefony
// rosną ponad naturalny rozmiar, żeby sala lepiej widziała tekst (ramka jest skalowana transform, tekst zostaje ostry).
export function fitScale(viewportW, viewportH, panelW = PANEL_W, phone = PHONE, margin = MARGIN, phones = PHONES,
  labelH = LABEL_H) {
  const byWidth = (viewportW - panelW - (phones + 2) * margin) / (phones * phone.w);
  const byHeight = (viewportH - 2 * margin) / (phone.h + labelH);
  return Math.max(MIN_SCALE, Math.min(byWidth, byHeight));
}
