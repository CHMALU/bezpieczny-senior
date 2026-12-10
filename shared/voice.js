// Czytanie na głos. Stałe teksty (ostrzeżenie, Pomocnik) mają nagrania naturalnym głosem (audio/, mapa tekst → plik
// w shared/voice-clips.js, robi je scripts/glos.mjs): gra je element <audio>. Tekst bez nagrania (albo nagranie,
// którego przeglądarka nie wczyta) czyta synteza mowy przeglądarki (speechSynthesis), tylko polskim głosem. Głos to
// dodatek, nie warunek pokazu: bez nagrań (przeglądarka bez MP3) i bez polskiego głosu wszystko jest no-op,
// a isAvailable() = false (przycisk 🔊 znika). Błędy odtwarzania i syntezy nie wychodzą na zewnątrz.
import { CLIPS } from './voice-clips.js';

const POLISH = /^pl(?:[-_]|$)/i;
// Głosy neuronowe i sieciowe Google brzmią dużo naturalniej niż lokalne (np. espeak-ng na Linuksie).
const NATURAL = /natural|online|neural|google/i;
const CLIP_DIR = new URL('../audio/', import.meta.url);

// Polski głos: najpierw naturalny („Microsoft Zofia Online (Natural)”, „Google polski”), potem lokalny (systemowy,
// działa bez internetu); przy remisie pierwszy z listy.
export function pickPolishVoice(voices) {
  const score = (voice) => (NATURAL.test(voice.name ?? '') ? 2 : 0) + (voice.localService === true ? 1 : 0);
  return [...(voices ?? [])].filter((voice) => POLISH.test(voice?.lang ?? ''))
    .reduce((best, voice) => (best === null || score(voice) > score(best) ? voice : best), null);
}

// Czy przeglądarka zagra MP3 (bez tego nagrań nie ma).
function playsMp3(AudioCtor) {
  try {
    return typeof AudioCtor === 'function' && new AudioCtor().canPlayType('audio/mpeg') !== '';
  } catch {
    return false;
  }
}

// Utterance: konstruktor wypowiedzi (w przeglądarce SpeechSynthesisUtterance, w testach zastępczy). clips: tekst →
// plik w dir; Audio: konstruktor elementu <audio> (w testach zastępczy; bez niego, np. w Node, bez nagrań).
export function createVoice(synth = globalThis.speechSynthesis, Utterance = globalThis.SpeechSynthesisUtterance,
  { clips = CLIPS, Audio: AudioCtor = globalThis.Audio, dir = CLIP_DIR } = {}) {
  const supported = Boolean(synth) && typeof Utterance === 'function';
  const hasClips = Object.keys(clips ?? {}).length > 0 && playsMp3(AudioCtor);
  const listeners = new Set();
  let voice = null;
  // Jeden element na stronę: nowa wypowiedź zatrzymuje poprzednią (a iOS raz odblokowany element zostawia odblokowany).
  let player = null;
  // Numer bieżącej wypowiedzi: spóźniony błąd starego nagrania nie uruchamia już syntezy.
  let turn = 0;

  const available = () => hasClips || voice !== null;

  // Lista głosów bywa pusta do pierwszego voiceschanged (Chrome wczytuje ją w tle). Słuchacze dostają tylko zmianę
  // dostępności, nie każdą zmianę listy.
  function refresh() {
    const was = available();
    try {
      voice = pickPolishVoice(synth.getVoices());
    } catch {
      voice = null;
    }
    if (available() !== was) for (const listener of [...listeners]) listener(available());
  }

  function cancelSynth() {
    if (!supported) return;
    try {
      synth.cancel();
    } catch { /* nic do uciszenia */ }
  }

  // cancel() tylko, gdy jest co uciszać: część Safari i Chrome na Androidzie gubi wypowiedź podaną tuż po cancel().
  function quietSynth() {
    try {
      if (supported && (synth.speaking || synth.pending)) cancelSynth();
    } catch { /* bez stanu syntezy: nic do uciszenia */ }
  }

  function stopClip() {
    try {
      player?.pause();
    } catch { /* nic do zatrzymania */ }
  }

  function speakSynth(text) {
    if (voice === null) return;
    quietSynth();
    try {
      const utterance = new Utterance(text);
      utterance.lang = 'pl-PL';
      utterance.voice = voice;
      synth.speak(utterance);
    } catch { /* głos to dodatek: błąd syntezy niczego nie zatrzymuje */ }
  }

  // Nagranie, którego przeglądarka nie wczyta (np. bez sieci i bez kopii), czyta synteza. Odtwarzanie zablokowane
  // (NotAllowedError: bez gestu użytkownika) albo przerwane nową wypowiedzią (AbortError) już nie.
  function playClip(file, text) {
    const mine = ++turn;
    quietSynth();
    const fallback = (error) => {
      if (mine === turn && error?.name === 'NotSupportedError') speakSynth(text);
    };
    try {
      player ??= new AudioCtor();
      player.pause();
      player.src = new URL(file, dir).href;
      player.play()?.catch?.(fallback);
    } catch (error) {
      fallback(error);
    }
  }

  if (supported) {
    refresh();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', refresh);
    else synth.onvoiceschanged = refresh;
  }

  return {
    isAvailable: available,
    // Nowa wypowiedź zastępuje poprzednią (bez kolejki).
    speak(text) {
      const file = hasClips ? clips[text] : undefined;
      if (file) {
        playClip(file, text);
        return;
      }
      turn += 1;
      stopClip();
      speakSynth(text);
    },
    cancel() {
      turn += 1;
      stopClip();
      cancelSynth();
    },
    onAvailabilityChange(listener) {
      listeners.add(listener);
    },
  };
}
