// Preview a sequence on localhost: your clip plays with the graphics on top, synced to your words, with sound.
//   node preview.mjs my-clip.sequence.json [port]      -> open http://localhost:4530
// The page re-reads the sequence file when you reload, so edit the JSON (or let an agent edit it) and reload.
// Serves this kit folder, plus the clip, words and any local image paths that the sequence names.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { mapRefs } from './assets.mjs';

const [seqArg, portArg = '4530'] = process.argv.slice(2);
if (!seqArg || !fs.existsSync(seqArg)) { console.log('usage: node preview.mjs my-clip.sequence.json [port]'); process.exit(1) }
const root = path.dirname(new URL(import.meta.url).pathname), seqPath = path.resolve(seqArg), seqDir = path.dirname(seqPath);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm' };

// local files named in the sequence are served as /_m/<n><ext>; the list is rebuilt on every read
let MEDIA = [];
const local = v => {
  if (typeof v !== 'string' || !v.trim() || /^(https?:|data:|\/_m\/)/.test(v.trim())) return null;
  let f = v.trim().replace(/^file:\/\//, '').replace(/^~(?=\/)/, os.homedir());
  if (!path.isAbsolute(f)) f = path.join(seqDir, f);
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
};
const serve = f => { let i = MEDIA.indexOf(f); if (i < 0) { MEDIA.push(f); i = MEDIA.length - 1 } return `/_m/${i}${path.extname(f).toLowerCase()}` };
const mapStr = v => { const f = local(v); if (f) return serve(f); if (typeof v === 'string' && v.includes('|')) return v.split('\n').map(l => l.split('|').map(p => { const g = local(p); return g ? ` ${serve(g)} ` : p }).join('|')).join('\n'); return v };
// "@logo:Name" / "@photo:Name" are fetched by name (cached in library/), then served like any local file
const readSeq = async () => {
  const seq = JSON.parse(fs.readFileSync(seqPath, 'utf8')), missing = [];
  for (const b of seq.beats || []) { const r = await mapRefs(b.beat); b.beat = r.beat; missing.push(...r.missing) }
  MEDIA = [];
  const wf = local(seq.words);
  const words = wf ? JSON.parse(fs.readFileSync(wf, 'utf8')) : [];
  const video = local(seq.video);
  const beats = (seq.beats || []).map(b => Object.assign({}, b, { beat: Object.fromEntries(Object.entries(b.beat || {}).map(([k, v]) => [k, mapStr(v)])) }));
  return { missing: [...new Set(missing)], name: path.basename(seqPath), video: video ? serve(video) : null, videoMissing: !video ? seq.video : null, words, wordsMissing: !wf ? seq.words : null, beats };
};

http.createServer(async (q, s) => {
  const u = decodeURIComponent(q.url.split(/[?#]/)[0]);
  if (u === '/') { s.writeHead(302, { location: '/sequence.html' }); return s.end() }
  if (u === '/_seq.json') {
    try { const j = JSON.stringify(await readSeq()); s.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return s.end(j) }
    catch (e) { s.writeHead(500, { 'content-type': 'application/json' }); return s.end(JSON.stringify({ error: e.message })) }
  }
  const m = /^\/_m\/(\d+)/.exec(u), f = m ? MEDIA[+m[1]] : path.join(root, u);
  if (!f || (!m && !f.startsWith(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end() }
  const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', size = fs.statSync(f).size;
  const r = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (r) {
    const a = r[1] ? +r[1] : size - +r[2], b = r[1] && r[2] ? Math.min(+r[2], size - 1) : size - 1;
    s.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1, 'cache-control': 'no-store' });
    return fs.createReadStream(f, { start: a, end: b }).pipe(s);
  }
  s.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size, 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(+portArg, () => console.log(`Preview: http://localhost:${portArg}  (${path.basename(seqPath)}; reload the page after editing it)`));
