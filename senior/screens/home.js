// Ekran główny aplikacji (nie zamknięty „pulpit dla seniora”): powitanie z pory dnia, karta Tarczy z podsumowaniem
// dnia (tarcza z lekkim ruchem), duży „Pomóż mi” (Pomocnik) i niżej drugorzędny wiersz Rodziny z mniejszym „Zadzwoń”.
// Wiadomości mają własną ikonę na pulpicie; duże „Zadzwoń do Anny” jest tylko w ostrzeżeniu i na blokadzie.
import { COPY, DAUGHTER, SENIOR } from '../../shared/data.js';
import { shieldMark } from '../parts/icons.js';
import { button, pillButton } from '../parts/button.js';
import { aiHomeCard } from '../parts/antyai.js';

// Pora dnia z godziny telefonu: dzień od 5:00 do 17:59, potem wieczór.
export function greeting(date) {
  const hour = date.getHours();
  return hour >= 5 && hour < 18 ? COPY.greetingDay : COPY.greetingEvening;
}

// Po zatrzymaniu oszustwa (SMS przeczytany z ostrzeżeniem albo usunięty) Tarcza mówi o nim zamiast o liczbie
// sprawdzonych wiadomości.
const shieldSummary = (state) => (state.sms === 'none' || state.sms === 'unread' ? COPY.shieldSummary : COPY.shieldStopped);

export function render(state, env) {
  return `<section data-screen="home" class="screen home">
  <p class="brand">${shieldMark()}<span>${COPY.appName}</span></p>
  <h1 class="greeting">${greeting(env.now)}, <span class="greeting__name">${SENIOR.name}</span></h1>
  <div class="status-ok">
    <span class="status-ok__mark">${shieldMark()}</span>
    <p class="status-ok__text"><span class="status-ok__title">${COPY.protected}</span>`
    + `<span class="status-ok__summary">${shieldSummary(state)}</span></p>
  </div>
  ${aiHomeCard(state)}
  <div class="actions">
    ${button('open-helper', 'help', COPY.btnHelp)}
  </div>
  <div class="family">
    <span class="avatar" aria-hidden="true">${DAUGHTER.name[0]}</span>
    <p class="family__text" id="family-row"><span class="family__name">${COPY.familyRow}</span>`
    + `<span class="family__hint">${COPY.familyHint}</span></p>
    ${pillButton('call-anna', 'phone', COPY.btnCallShort, { describedBy: 'family-row' })}
  </div>
</section>`;
}
