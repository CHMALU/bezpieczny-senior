// Pomocnik (asystent AI): znaczek „AI” przy nazwie i pierwsze zdanie mówią, że to AI i że nic nie kliknie za Panią.
// Etap rozmowy z state.guide: na starcie duży mikrofon „Powiedz, w czym pomóc” i pod nim podpowiedź z pytaniem (to samo
// pytanie dotykiem); 'listening': „Słucham…” z falą (bez prawdziwego mikrofonu, app.js po LISTEN_MS zadaje pytanie);
// 'asked': dymek pytania, odpowiedź Pomocnika i „Zaczynamy” (prowadzenie, parts/guide.js).
import { COPY } from '../../shared/data.js';
import { icon } from '../parts/icons.js';
import { backButton, button } from '../parts/button.js';

const PHASES = {
  start: () => `<div class="actions helper__ask">
    ${button('listen', 'mic', COPY.btnListen)}
    ${button('ask', 'chat', COPY.helperQuestion, { variant: 'secondary' })}
  </div>`,
  listening: () => `<div class="listening" role="status">
    <span class="listening__wave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></span>
    <span class="listening__text">${COPY.helperListening}</span>
  </div>`,
  asked: () => `<div class="chat">
    <p class="chat__bubble chat__bubble--you"><span class="visually-hidden">${COPY.chatYou} </span>${COPY.helperQuestion}</p>
    <p class="chat__bubble chat__bubble--ai"><span class="visually-hidden">${COPY.chatAi} </span>${COPY.helperAnswer}</p>
  </div>
  <div class="actions">${button('start-guide', 'play', COPY.btnStartGuide)}</div>`,
};

export function render(state) {
  const phase = state.guide === 'listening' || state.guide === 'asked' ? state.guide : 'start';
  return `<section data-screen="helper" data-phase="${phase}" class="screen helper">
  <div class="topbar">${backButton()}</div>
  <h1 class="screen__title helper__title">${COPY.helperTitle} <span class="ai-badge">${COPY.aiBadge}</span></h1>
  <p class="helper__intro">${icon('help')}<span>${COPY.helperIntro}</span></p>
  ${PHASES[phase]()}
</section>`;
}
