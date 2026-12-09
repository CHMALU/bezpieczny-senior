// Powiadomienie o podejrzanym SMS-ie, jak baner Androida, widoczne na każdym ekranie, dopóki state.banner.
// Nasza aplikacja jest domyślną aplikacją SMS, więc ostrzega już w powiadomieniu. Całość to jeden przycisk
// (tap-banner → rozmowa). Wiersz z nazwą aplikacji jest ozdobą (aria-hidden), nazwę przycisku daje tytuł i nadawca.
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { icon, shieldMark } from './icons.js';

export function renderBanner(state) {
  if (!state.banner) return '';
  return '<div data-banner role="status" class="banner">'
    + '<button type="button" class="banner__btn" data-action="tap-banner">'
    + `<span class="banner__app" aria-hidden="true">${shieldMark()}<span>${COPY.appName}</span>`
    + `<span class="banner__dot"></span><span>${COPY.justNow}</span></span>`
    + `<span class="banner__icon" aria-hidden="true">${icon('warning')}</span>`
    + `<span class="banner__title">${COPY.bannerTitle}</span>`
    + `<span class="banner__from">${SCAM_SMS.from}</span>`
    + '</button></div>';
}
