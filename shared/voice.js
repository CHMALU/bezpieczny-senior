// Czytanie na głos syntezą mowy przeglądarki (speechSynthesis), tylko polskim głosem. Głos to dodatek, nie warunek
// pokazu: bez syntezy albo bez polskiego głosu wszystko jest no-op, a isAvailable() = false (przycisk 🔊 znika).
// Błędy syntezy nie wychodzą na zewnątrz.

const POLISH = /^pl(?:[-_]|$)/i;

// Polski głos: najpierw lokalny (systemowy, działa bez internetu), a gdy go nie ma, sieciowy (np. „Google polski”).
export function pickPolishVoice(voices) {
  const polish = [...(voices ?? [])].filter((voice) => POLISH.test(voice?.lang ?? ''));
  return polish.find((voice) => voice.localService === true) ?? polish[0] ?? null;
}

// Utterance: konstruktor wypowiedzi (w przeglądarce SpeechSynthesisUtterance, w testach zastępczy).
export function createVoice(synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance) {
  const supported = Boolean(synth) && typeof Utterance === 'function';
  const listeners = new Set();
  let voice = null;

  // Lista głosów bywa pusta do pierwszego voiceschanged (Chrome wczytuje ją w tle). Słuchacze dostają tylko zmianę
  // dostępności, nie każdą zmianę listy.
  function refresh() {
    let next = null;
    try {
      next = pickPolishVoice(synth.getVoices());
    } catch {
      next = null;
    }
    const changed = (next === null) !== (voice === null);
    voice = next;
    if (changed) for (const listener of [...listeners]) listener(voice !== null);
  }

  function cancel() {
    if (!supported) return;
    try {
      synth.cancel();
    } catch { /* nic do uciszenia */ }
  }

  if (supported) {
    refresh();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', refresh);
    else synth.onvoiceschanged = refresh;
  }

  return {
    isAvailable: () => voice !== null,
    // Nowa wypowiedź zastępuje poprzednią (bez kolejki). cancel() tylko, gdy jest co uciszać: część Safari i Chrome na
    // Androidzie gubi wypowiedź podaną tuż po cancel().
    speak(text) {
      if (voice === null) return;
      try {
        if (synth.speaking || synth.pending) cancel();
      } catch { /* bez stanu syntezy: nic do uciszenia */ }
      try {
        const utterance = new Utterance(text);
        utterance.lang = 'pl-PL';
        utterance.voice = voice;
        synth.speak(utterance);
      } catch { /* głos to dodatek: błąd syntezy niczego nie zatrzymuje */ }
    },
    cancel,
    onAvailabilityChange(listener) {
      listeners.add(listener);
    },
  };
}
