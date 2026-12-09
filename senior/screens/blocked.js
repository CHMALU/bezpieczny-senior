// Blokada linku na cały ekran: strona oszustów nigdy się nie otwiera. „Wróć” prowadzi do rozmowy (app.js).
import { COPY } from '../../shared/data.js';
import { shieldStop } from '../parts/icons.js';
import { button } from '../parts/button.js';

// Tło korzenia aplikacji: czerwień ostrzeżenia, także pod paskiem stanu.
export const surface = 'danger';

export function render() {
  return `<section data-screen="blocked" class="screen blocked">
  <div class="blocked__mark">${shieldStop()}</div>
  <h1 class="blocked__title">${COPY.blockTitle}</h1>
  <p class="blocked__text">${COPY.blockText}</p>
  <div class="actions">
    ${button('call-anna', 'phone', COPY.btnCallAnna, { variant: 'light' })}
    ${button('delete-report', 'trash', COPY.btnDeleteReport, { variant: 'outline' })}
    ${button('back', 'back', COPY.btnBack, { variant: 'outline' })}
  </div>
</section>`;
}
