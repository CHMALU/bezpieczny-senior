// Ustawienia Trybu Anty-AI (z karty na ekranie aplikacji): trzy duże przyciski poziomu (nie pola formularza),
// wybrany z aria-pressed i znakiem ✓, pod każdym opis; niżej karta „Hasło rodzinne: ustawione”.
import { AI_COPY, AI_LEVELS } from '../../shared/data-antyai.js';
import { backButton } from '../parts/button.js';
import { aiIcon, levelOf } from '../parts/antyai.js';

function levelButton({ id, name, text }, selected) {
  return `<li><button type="button" class="ai-level${selected ? ' is-selected' : ''}" data-action="ai-level" `
    + `data-level="${id}" aria-pressed="${selected}" aria-describedby="ai-level-${id}">`
    + `<span class="ai-level__mark">${aiIcon('check')}</span>`
    + `<span class="ai-level__text"><span class="ai-level__name">${name}</span>`
    + `<span class="ai-level__desc" id="ai-level-${id}">${text}</span></span></button></li>`;
}

export function render(state) {
  const level = levelOf(state);
  return `<section data-screen="antyai" class="screen ai-settings">
  <div class="topbar">${backButton()}</div>
  <h1 class="screen__title ai-settings__title">${aiIcon('robot')}<span>${AI_COPY.settingsTitle}</span></h1>
  <p class="ai-settings__lead">${AI_COPY.settingsLead}</p>
  <h2 class="visually-hidden" id="ai-levels-title">${AI_COPY.levelsLabel}</h2>
  <ul class="ai-levels" aria-labelledby="ai-levels-title">${AI_LEVELS.map((l) => levelButton(l, l.id === level)).join('')}</ul>
  <div class="card ai-password">
    <h2 class="ai-password__title">${aiIcon('key')}<span>${AI_COPY.passwordTitle}</span></h2>
    <p class="ai-password__text">${AI_COPY.passwordText}</p>
  </div>
</section>`;
}
