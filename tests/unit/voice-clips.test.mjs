// Nagrania głosu (audio/, shared/voice-clips.js, robi je scripts/glos.mjs): każdy tekst czytany na głos ma plik,
// bez nagrań zbędnych, komplet mały (telefony pobierają go do pracy bez internetu).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLIPS } from '../../shared/voice-clips.js';
import { spokenTexts } from '../../scripts/glos-teksty.mjs';

const AUDIO = fileURLToPath(new URL('../../audio/', import.meta.url));
const files = readdirSync(AUDIO);

test('każdy tekst czytany na głos ma nagranie (inaczej: npm run glos)', () => {
  const texts = spokenTexts();
  assert.ok(texts.length >= 8, 'ostrzeżenie, odpowiedź Pomocnika, 5 kroków, „Gotowe!”');
  assert.deepEqual(texts.filter((text) => !files.includes(CLIPS[text])), []);
});

test('bez zbędnych nagrań: każdy plik w audio/ jest w mapie, każdy wpis mapy to tekst czytany na głos', () => {
  const mapped = Object.values(CLIPS);
  assert.deepEqual(files.filter((file) => !mapped.includes(file)), []);
  assert.deepEqual(Object.keys(CLIPS).filter((text) => !spokenTexts().includes(text)), []);
  assert.ok(files.every((file) => file.endsWith('.mp3')), 'tylko MP3');
});

test('nagrania razem poniżej 3 MB', () => {
  const bytes = files.reduce((sum, file) => sum + statSync(AUDIO + file).size, 0);
  assert.ok(bytes > 0 && bytes < 3 * 1024 * 1024, `${bytes} B`);
});
