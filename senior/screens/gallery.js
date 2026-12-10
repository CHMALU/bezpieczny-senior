// Galeria zdjęć (z „Dodaj zdjęcie” w rozmowie z Anną): siatka miniatur jak w galerii telefonu (#/gallery; nazwa zdjęcia
// tylko dla czytnika ekranu) i podgląd wybranego zdjęcia z „Wyślij” (#/gallery/<id>). Zdjęcia to własne ilustracje
// (parts/photos.js); każde ma cel prowadzenia Pomocnika photo-<id>, a „Wyślij” cel send. W podglądzie nazwa zdjęcia
// i adresat są ważne dla kroku „Wyślij” (data-guide-keep): karta Pomocnika ich nie zasłania.
import { COPY, PHOTOS } from '../../shared/data.js';
import { photoOf } from '../../shared/scenario.js';
import { backButton, button } from '../parts/button.js';
import { photo, photoLabel } from '../parts/photos.js';

export { hasPhoto } from '../parts/photos.js';

function grid() {
  const tiles = PHOTOS.map(({ id, label }) => `<li><button type="button" class="photo-tile" data-action="pick-photo" `
    + `data-id="${id}" data-guide-target="photo-${id}">${photo(id)}<span class="visually-hidden">${label}</span>`
    + '</button></li>').join('');
  return `<section data-screen="gallery" class="screen gallery">
  <div class="topbar">${backButton()}</div>
  <h1 class="screen__title gallery__title">${COPY.galleryTitle}</h1>
  <p class="gallery__hint">${COPY.galleryHint}</p>
  <ul class="photo-grid">${tiles}</ul>
</section>`;
}

function preview(id) {
  return `<section data-screen="preview" class="screen preview">
  <div class="topbar">${backButton()}</div>
  <h1 class="screen__title preview__title" data-guide-keep>${photoLabel(id)}</h1>
  <p class="preview__to" data-guide-keep>${COPY.previewTo}</p>
  <div class="preview__photo">${photo(id)}</div>
  <div class="actions actions--inline">${button('send-photo', 'send', COPY.btnSend, { target: 'send' })}</div>
</section>`;
}

// app.js otwiera podgląd tylko dla zdjęć, dla których hasPhoto() jest prawdą.
export function render(state) {
  const id = photoOf(state.route);
  return id ? preview(id) : grid();
}
