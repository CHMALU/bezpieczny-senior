// Powiadomienie o podejrzanym SMS-ie, jak baner Androida, widoczne na każdym ekranie, dopóki state.banner.
// Nasza aplikacja jest domyślną aplikacją SMS, więc ostrzega już w powiadomieniu. Całość to jeden przycisk
// (tap-banner → rozmowa). Wiersz z nazwą aplikacji jest ozdobą (aria-hidden), nazwę przycisku daje widoczny tekst.
// Dwie fazy w tym samym miejscu (data-banner-phase): „scanning” (Tarcza sprawdza, scan.js) i „done” (wynik);
// HTML jest w fazie końcowej, niewidoczna faza ma visibility: hidden, więc baner nie zmienia wysokości.
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { icon, shieldMark } from './icons.js';

export function renderBanner(state) {
  if (!state.banner) return '';
  return '<div data-banner data-banner-phase="done" role="status" class="banner"><div class="banner__card">'
    + '<button type="button" class="banner__btn" data-action="tap-banner">'
    + `<span class="banner__app" aria-hidden="true">${shieldMark()}<span>${COPY.appName}</span>`
    + `<span class="banner__dot"></span><span>${COPY.justNow}</span></span>`
    + '<span class="banner__icon" aria-hidden="true">'
    + `<span class="banner__scan">${shieldMark()}</span><span class="banner__alert">${icon('warning')}</span></span>`
    + '<span class="banner__body">'
    + `<span class="banner__scanning"><span class="banner__scan-text">${COPY.bannerScanning}</span>`
    + '<span class="banner__progress"></span></span>'
    + `<span class="banner__result"><span class="banner__title">${COPY.bannerTitle}</span>`
    + `<span class="banner__from">${SCAM_SMS.from}</span></span>`
    + '</span></button></div></div>';
}
