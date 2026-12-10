// Powiadomienie o podejrzanym SMS-ie jak zwykłe powiadomienie Androida (One UI), ten sam komponent na każdym ekranie
// (na pulpicie przychodzi, zanim senior wejdzie do aplikacji), dopóki state.banner. Nasza aplikacja jest domyślną
// aplikacją SMS („Wiadomości” w doku pulpitu), więc to jej powiadomienie: wiersz aplikacji (ozdoba, aria-hidden),
// nadawca, początek treści (najwyżej 2 linie, skraca CSS; link tylko jako tekst) i pod nimi pasek Tarczy. Całość to
// jeden przycisk (tap-banner → rozmowa), nazwę daje widoczny tekst.
// Pasek Tarczy ma dwie fazy w tym samym miejscu (data-banner-phase): „scanning” (Tarcza sprawdza, scan.js) i „done”
// (czerwony znacznik oszustwa); HTML jest w fazie końcowej, niewidoczna faza ma visibility: hidden, więc baner nie
// zmienia wysokości.
import { COPY, SCAM_SMS } from '../../shared/data.js';
import { icon, pulpitMessagesIcon, shieldMark } from './icons.js';

export function renderBanner(state) {
  if (!state.banner) return '';
  return '<div data-banner data-banner-phase="done" role="status" class="banner"><div class="banner__card">'
    + '<button type="button" class="banner__btn" data-action="tap-banner">'
    + '<span class="banner__app" aria-hidden="true">'
    + `<span class="banner__app-icon">${pulpitMessagesIcon('os-msg-banner')}</span>`
    + `<span>${COPY.inboxTitle}</span><span>•</span><span>${COPY.justNow}</span></span>`
    + `<span class="banner__from">${SCAM_SMS.from}</span>`
    + `<span class="banner__text">${SCAM_SMS.text}</span>`
    + '<span class="banner__shield">'
    + `<span class="banner__scanning"><span class="banner__scan">${shieldMark()}</span>`
    + `<span class="banner__scan-text">${COPY.bannerScanning}</span><span class="banner__progress"></span></span>`
    + `<span class="banner__result"><span class="banner__alert">${icon('warning')}</span>`
    + `<span class="banner__title">${COPY.bannerTitle}</span><span class="banner__hint">${COPY.bannerHint}</span></span>`
    + '</span></button></div></div>';
}
