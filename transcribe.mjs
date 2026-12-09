// Transcribe a clip on this computer into word times, for syncing graphics to what you say.
//   node transcribe.mjs clip.mp4            -> clip.words.json  [{ "w": "cheaper", "start": 4210, "end": 4630 }, ...] (ms)
// Needs ffmpeg and whisper.cpp (`brew install whisper-cpp`) with a model file. Nothing leaves your computer.
// Model: $WHISPER_MODEL, else ~/.cache/whisper/ggml-large-v3-turbo-q5_0.bin. Runs on the CPU (the Metal backend crashed with this
// whisper.cpp build on 2026-12-09); set WHISPER_GPU=1 to try the GPU.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [clip, outArg] = process.argv.slice(2);
if (!clip) { console.log('usage: node transcribe.mjs clip.mp4 [out.words.json]'); process.exit(1) }
const model = process.env.WHISPER_MODEL || path.join(os.homedir(), '.cache/whisper/ggml-large-v3-turbo-q5_0.bin');
if (!fs.existsSync(model)) { console.log(`No whisper model at ${model}. Set WHISPER_MODEL to a ggml model file.`); process.exit(1) }
const out = outArg || clip.replace(/\.[^.]+$/, '') + '.words.json';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-tr-'));
try {
  const wav = path.join(tmp, 'a.wav');
  let r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', clip, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg could not read the audio');
  // one word per segment: -ml 1 with split on word
  r = spawnSync('whisper-cli', ['-m', model, '-f', wav, '-ml', '1', '-sow', '-oj', '-of', path.join(tmp, 'a'), '-np', ...(process.env.WHISPER_GPU ? [] : ['-ng'])], { stdio: ['ignore', 'ignore', 'inherit'] });
  if (r.status !== 0) throw new Error('whisper-cli failed');
  const j = JSON.parse(fs.readFileSync(path.join(tmp, 'a.json'), 'utf8'));
  const words = (j.transcription || [])
    .map(s => ({ w: s.text.trim(), start: s.offsets.from, end: s.offsets.to }))
    .filter(x => x.w && !/^\[.*\]$/.test(x.w));
  fs.writeFileSync(out, JSON.stringify(words, null, 0).replace(/},{/g, '},\n{'));
  console.log(`${out}: ${words.length} words, ${((words.at(-1)?.end || 0) / 1000).toFixed(1)} s`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }) }
