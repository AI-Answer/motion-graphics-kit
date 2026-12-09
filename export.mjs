// Export one graphic as a video file for your editor.
//   node export.mjs '<beat JSON>' out.mov [fps]
//   node export.mjs beat.json out.mov 30
//   node export.mjs my-clip.sequence.json#2 out.mov   graphic 2 of a sequence, synced to your words, on your clip
// Graphics that sit over footage export with a transparent background (ProRes 4444, alpha).
// Full-screen cards and scenes export opaque. A cues file (out.cues.json) lists the sound-effect times in ms.
// Scenes use your footage and cutout: add "footage": "/path/clip.mp4" and "matte": "/path/cutout.mov" to the beat.
// Any field that is a path to a file on this computer (logos, screenshots) is served to the page.
// "@logo:Name" and "@photo:Name" are fetched by name first (assets.mjs).
// Needs Google Chrome and ffmpeg. Uses your saved style if you pass "tokens" in the beat.
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mapRefs } from './assets.mjs';

const [beatArg, out = 'graphic.mov', fpsArg] = process.argv.slice(2);
if (!beatArg) { console.log("usage: node export.mjs '<beat JSON>' out.mov [fps]"); process.exit(1) }
// one graphic of a sequence: its beat with footage, start, sync and exit filled from the words
async function fromSequence(arg) {
  const [file, n] = arg.split('#'), dir = path.dirname(path.resolve(file)), seq = JSON.parse(fs.readFileSync(file, 'utf8'));
  const abs = v => v && (path.isAbsolute(v) ? v : path.join(dir, v));
  await import('./seqlib.js');
  const words = JSON.parse(fs.readFileSync(abs(seq.words), 'utf8'));
  const { beats, problems } = globalThis.WPSEQ.resolve(seq, words);
  problems.forEach(p => console.log('sequence: ' + p));
  const b = beats.find(x => x.i === (+n || 1) - 1);
  if (!b) { console.log(`no graphic ${n} in ${file}`); process.exit(1) }
  return Object.assign(b.beat, { footage: abs(seq.video) });
}
const raw = /\.json#\d+$/.test(beatArg) ? await fromSequence(beatArg) : JSON.parse(fs.existsSync(beatArg) ? fs.readFileSync(beatArg, 'utf8') : beatArg);
const { beat, missing } = await mapRefs(raw);
missing.forEach(m => console.log('asset not found, the graphic uses a letter instead: ' + m));
const root = path.dirname(new URL(import.meta.url).pathname);
const localPath = v => { const f = v.startsWith('file://') ? decodeURIComponent(new URL(v).pathname) : v.replace(/^~(?=\/)/, os.homedir()); return path.isAbsolute(f) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null };
// frame rate: the one you give, else your footage's own (so no frame repeats or drops in the edit), else 30
const footFps = (() => {
  const f = typeof beat.footage === 'string' && localPath(beat.footage);
  if (!f || !/\.(mp4|mov|m4v|webm)$/i.test(f)) return null;
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f], { encoding: 'utf8' });
  return r.status ? null : r.stdout.trim() || null;
})();
const rate = fpsArg || footFps || '30';                     // ffmpeg rate, may be a fraction like 24000/1001
const num = r => r.includes('/') ? r.split('/')[0] / r.split('/')[1] : +r, fps = num(rate);
if (fpsArg && footFps && Math.abs(fps - num(footFps)) > .01) console.log(`note: your footage is ${footFps} fps; exporting at ${rate} repeats or drops frames`);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' };
// local files named in the beat are served as /_m/<n><ext>
// a whole field, or one part of a "a | b | c" line (for example a logo in the compare rows)
const MEDIA = [];
const serve = f => { MEDIA.push(f); return `/_m/${MEDIA.length - 1}${path.extname(f).toLowerCase()}` };
for (const [k, v] of Object.entries(beat)) {
  if (typeof v !== 'string') continue;
  const f = localPath(v.trim());
  if (f) { beat[k] = serve(f); continue }
  if (v.includes('|')) beat[k] = v.split('\n').map(l => l.split('|').map(p => { const g = p.trim() && localPath(p.trim()); return g ? ` ${serve(g)} ` : p }).join('|')).join('\n');
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// static server for the kit folder
const server = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split(/[?#]/)[0]), m = /^\/_m\/(\d+)/.exec(u);
  const f = m ? MEDIA[+m[1]] : path.join(root, u);
  if (!f || (!m && !f.startsWith(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end() }
  const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', size = fs.statSync(f).size;
  // byte ranges, so the page can seek inside videos
  const r = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (r) {
    const a = r[1] ? +r[1] : size - +r[2], b = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    s.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 });
    return fs.createReadStream(f, { start: a, end: b }).pipe(s);
  }
  s.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size }); fs.createReadStream(f).pipe(s);
}).listen(0);
const port = server.address().port, dbg = 9300 + Math.floor(Math.random() * 600);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-export-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${dbg}`, `--user-data-dir=${tmp}/profile`, '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });

let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) });
const evaluate = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;
try {
  let tgt;
  for (let i = 0; i < 50 && !tgt; i++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page') } catch (e) {} }
  if (!tgt) throw new Error('Chrome did not start: ' + CHROME);
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id) } };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/render.html#${encodeURIComponent(JSON.stringify(beat))}` });
  for (let i = 0; i < 100 && !(await evaluate('document.body&&document.body.dataset.ready')); i++) await sleep(150);
  const over = await evaluate(`(WP.reg.find(c=>c.id===${JSON.stringify(beat.type)})||{}).over`);
  const clear = over === 'footage';
  if (clear) {
    // re-open without the stand-in footage, on a transparent page
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/render.html?clear=1#${encodeURIComponent(JSON.stringify(beat))}` });
    await sleep(300);
    for (let i = 0; i < 100 && !(await evaluate('document.body&&document.body.dataset.ready')); i++) await sleep(150);
  }
  await sleep(300);
  const end = await evaluate('window.WP_END'), cues = await evaluate('WP.dedupe(window.WP_CUES || [])'), SOUNDS = await evaluate('WP.SOUNDS');
  const n = Math.ceil(end / 1000 * fps);
  fs.mkdirSync(`${tmp}/f`);
  for (let f = 0; f < n; f++) {
    await evaluate(`WP.seekAsync(document.getElementById('s'),${f * 1000 / fps}).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0)))))`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${tmp}/f/${String(f).padStart(5, '0')}.png`, Buffer.from(shot.data, 'base64'));
  }
  const enc = clear ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] : ['-c:v', 'prores_ks', '-profile:v', '3', '-pix_fmt', 'yuv422p10le'];
  // sound: every cue's file delayed to its time at its level, mixed into one track (silence if none)
  const snd = cues.filter(c => SOUNDS[c.kind] && fs.existsSync(path.join(root, 'sfx', SOUNDS[c.kind][0])));
  const ain = snd.flatMap(c => ['-i', path.join(root, 'sfx', SOUNDS[c.kind][0])]);
  const durS = (n / fps).toFixed(3);
  const fc = snd.length
    ? snd.map((c, i) => `[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${Math.max(0, c.at)}:all=1,volume=${SOUNDS[c.kind][1]}[s${i}]`).join(';') + `;${snd.map((_, i) => `[s${i}]`).join('')}amix=inputs=${snd.length}:normalize=0,apad,atrim=0:${durS}[a]`
    : `anullsrc=r=48000:cl=stereo,atrim=0:${durS}[a]`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', rate, '-i', `${tmp}/f/%05d.png`, ...ain, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', ...enc, '-c:a', 'pcm_s16le', out], { stdio: 'inherit' });
  if (r.status) throw new Error('ffmpeg failed');
  fs.writeFileSync(out.replace(/\.[^.]+$/, '') + '.cues.json', JSON.stringify(cues, null, 1));
  console.log(`${out}: ${n} frames at ${rate} fps, ${clear ? 'transparent' : 'opaque'}; ${snd.length} sounds mixed in`);
} finally {
  try { ws && ws.close() } catch (e) {}
  const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, sleep(3000)]);
  server.close(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
