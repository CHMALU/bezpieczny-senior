// Klawisze sterujące scenariuszem w widoku demo: na stronie obsługuje je panel, z fokusem w ramce telefonu sama
// aplikacja (senior/?demo=1). Pilot do slajdów wysyła zwykle PageDown i PageUp.
// Polecenie: { type: 'next' | 'prev' | 'reset' } albo { type: 'goto', step }.

// Krok, od którego zaczyna się scenariusz fałszywego SMS-a („▶ Fałszywy SMS (InPost)” w panelu, klawisz 1).
export const START_STEP = 'sms';
export const START_KEY = '1';
// Krok, od którego zaczyna się scenariusz Pomocnika („Pomocnik: zdjęcie dla Anny” w panelu, klawisz 2).
export const HELPER_START_STEP = 'help-app';
export const HELPER_START_KEY = '2';
// Pierwszy krok scenariusza Trybu Anty-AI („Tryb Anty-AI: reklama z celebrytą” w panelu, klawisz 3;
// shared/scenario-antyai.js).
export const AI_START_STEP = 'ai-pulpit';
export const AI_START_KEY = '3';

const KEYS = {
  ArrowRight: { type: 'next' }, PageDown: { type: 'next' }, ' ': { type: 'next' },
  ArrowLeft: { type: 'prev' }, PageUp: { type: 'prev' },
  [START_KEY]: { type: 'goto', step: START_STEP },
  [HELPER_START_KEY]: { type: 'goto', step: HELPER_START_STEP },
  [AI_START_KEY]: { type: 'goto', step: AI_START_STEP },
  0: { type: 'reset' },
};

export function keyToCommand(key) {
  return Object.hasOwn(KEYS, key) ? { ...KEYS[key] } : null;
}

// Polecenie dla zdarzenia keydown albo null, gdy klawisz należy do kogoś innego: skróty z Alt/Ctrl/Cmd
// (Alt+← to Wstecz przeglądarki), pisanie przez IME, zdarzenie już obsłużone i spacja na przycisku (naciska go).
export function keyEventCommand(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return null;
  if (event.key === ' ' && event.target?.closest?.('button')) return null;
  return keyToCommand(event.key);
}
