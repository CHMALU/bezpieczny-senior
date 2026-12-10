// Nagrania głosu: dla każdego tekstu czytanego na głos (scripts/glos-teksty.mjs) plik MP3 (mono, 48 kb/s) w audio/
// z neuronowej syntezy mowy, mapa tekst → plik w shared/voice-clips.js i wpisy audio/ w ASSETS w sw.js. Puścić po
// każdej zmianie czytanego tekstu (README, „Głos”):
//   npm run glos                                      ten sam głos co dotąd, nagrywa tylko brakujące teksty
//   npm run glos -- --voice pl-PL-MarekNeural         inny głos edge-tts: wszystkie nagrania od nowa
//   npm run glos -- --voice piper:pl_PL-gosia-medium  Piper (lokalnie, bez sieci), model .onnx w GLOS_PIPER_DIR
//   --rate -10%                                       tempo (ujemne = wolniej), zapisane razem z głosem
// Silniki z pythonowego venv poza repo: GLOS_VENV (domyślnie ~/.cache/bs-glos/venv) z pakietami edge-tts
// i piper-tts (`python3 -m venv ~/.cache/bs-glos/venv && ~/.cache/bs-glos/venv/bin/pip install edge-tts piper-tts`);
// Piper potrzebuje też ffmpeg (WAV → MP3). edge-tts wysyła teksty do usługi Microsoftu (to tylko nasze teksty
// interfejsu, bez danych osobowych).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { spokenTexts } from './glos-teksty.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const AUDIO = path.join(ROOT, 'audio');
const CLIPS_MODULE = path.join(ROOT, 'shared', 'voice-clips.js');
const SW = path.join(ROOT, 'sw.js');
const VENV = process.env.GLOS_VENV ?? path.join(homedir(), '.cache', 'bs-glos', 'venv');
const PIPER_DIR = process.env.GLOS_PIPER_DIR ?? path.join(homedir(), '.cache', 'bs-glos', 'piper');
const DEFAULTS = { voice: 'pl-PL-ZofiaNeural', rate: '-5%' };

// Głos i tempo bieżących nagrań (bez --voice i --rate zostają).
async function current() {
  if (!existsSync(CLIPS_MODULE)) return DEFAULTS;
  const { CLIP_VOICE, CLIP_RATE } = await import(pathToFileURL(CLIPS_MODULE).href);
  return { voice: CLIP_VOICE ?? DEFAULTS.voice, rate: CLIP_RATE ?? DEFAULTS.rate };
}

// Nazwa pliku: kilka pierwszych słów (bez polskich znaków) i skrót głosu, tempa i tekstu. Zmiana tekstu albo głosu
// daje nową nazwę, więc nagrywa się tylko to, czego brakuje, a telefony nie trzymają starego nagrania pod tym adresem.
function fileName(text, voice, rate) {
  const slug = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[łŁ]/g, 'l').toLowerCase()
    .split(/[^a-z0-9]+/).filter(Boolean).slice(0, 4).join('-');
  const hash = createHash('sha1').update(`${voice}|${rate}|${text}`).digest('hex').slice(0, 8);
  return `${slug}-${hash}.mp3`;
}

function synthEdge(text, voice, rate, out) {
  const args = ['--voice', voice, `--rate=${rate}`, '--text', text, '--write-media', out];
  for (let attempt = 1; ; attempt += 1) {
    try {
      execFileSync(path.join(VENV, 'bin', 'edge-tts'), args, { stdio: ['ignore', 'ignore', 'inherit'] });
      return;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

// Piper: WAV, potem ffmpeg do MP3 mono 48 kb/s. Tempo jak w edge-tts: -10% = length_scale 1/0,9.
function synthPiper(text, model, rate, out) {
  const lengthScale = (1 / (1 + Number.parseFloat(rate) / 100)).toFixed(3);
  const wav = path.join(tmpdir(), `glos-${process.pid}.wav`);
  execFileSync(path.join(VENV, 'bin', 'piper'),
    ['-m', path.join(PIPER_DIR, `${model}.onnx`), '--length-scale', lengthScale, '-f', wav],
    { input: text, stdio: ['pipe', 'ignore', 'inherit'] });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '48k', out]);
  rmSync(wav, { force: true });
}

function synth(text, voice, rate, out) {
  if (voice.startsWith('piper:')) synthPiper(text, voice.slice('piper:'.length), rate, out);
  else synthEdge(text, voice, rate, out);
  if (!existsSync(out) || statSync(out).size === 0) throw new Error(`Puste nagranie: ${text}`);
}

// ASSETS w sw.js: wpisy audio/ zastąpione bieżącymi nagraniami (reszta listy bez zmian).
function updateAssets(files) {
  const source = readFileSync(SW, 'utf8');
  const match = /const ASSETS = (\[[\s\S]*?\]);/.exec(source);
  const assets = JSON.parse(match[1]).filter((url) => !url.startsWith('./audio/'));
  assets.push(...files.map((file) => `./audio/${file}`));
  writeFileSync(SW, source.replace(match[1], JSON.stringify(assets, null, 2)));
}

const { values } = parseArgs({ options: { voice: { type: 'string' }, rate: { type: 'string' } } });
const was = await current();
const voice = values.voice ?? was.voice;
const rate = values.rate ?? was.rate;
if (!/^[+-]\d+%$/.test(rate)) throw new Error(`--rate jak -10% albo +0%, jest: ${rate}`);

mkdirSync(AUDIO, { recursive: true });
const clips = {};
let made = 0;
for (const text of spokenTexts()) {
  const file = fileName(text, voice, rate);
  const out = path.join(AUDIO, file);
  if (!existsSync(out)) {
    synth(text, voice, rate, out);
    made += 1;
    console.log(`nagrane: ${file}`);
  }
  clips[text] = file;
}

const files = Object.values(clips);
for (const old of readdirSync(AUDIO).filter((file) => !files.includes(file))) {
  rmSync(path.join(AUDIO, old));
  console.log(`usunięte: ${old}`);
}

writeFileSync(CLIPS_MODULE, `// Wygenerowane przez scripts/glos.mjs (npm run glos), nie zmieniać ręcznie. Nagrania tekstów czytanych na głos:
// tekst → plik w audio/ (shared/voice.js gra je zamiast syntezy mowy przeglądarki).
export const CLIP_VOICE = ${JSON.stringify(voice)};
export const CLIP_RATE = ${JSON.stringify(rate)};
export const CLIPS = ${JSON.stringify(clips, null, 2)};
`);
updateAssets(files);

const bytes = files.reduce((sum, file) => sum + statSync(path.join(AUDIO, file)).size, 0);
console.log(`${files.length} nagrań (${made} nowych), razem ${(bytes / 1024).toFixed(0)} KB, głos ${voice}, tempo ${rate}.`);
if (made > 0) console.log('Przy wdrożeniu podbić CACHE w sw.js (README).');
