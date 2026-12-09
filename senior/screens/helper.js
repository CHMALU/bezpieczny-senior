// Pomocnik: w prototypie tylko zapowiedź prowadzenia krok po kroku i przycisk „Wróć”.
import { COPY } from '../../shared/data.js';
import { icon } from '../parts/icons.js';

export function render() {
  return `<section data-screen="helper" class="screen helper">
  <div class="helper__badge">${icon('help')}</div>
  <h1 class="screen__title">${COPY.helperTitle}</h1>
  <p class="card">${COPY.helperText}</p>
  <div class="actions">
    <button type="button" class="btn btn--secondary" data-action="back">
      ${icon('back')}<span class="btn__label">${COPY.btnBack}</span>
    </button>
  </div>
</section>`;
}
