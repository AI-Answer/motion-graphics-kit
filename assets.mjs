// Real assets by name: the agent writes what to show, this fetches it. No file paths, no picking by hand.
//   "@logo:Anthropic"    the brand's mark (lobe-icons for AI brands, then simple-icons, then Wikidata's logo)
//   "@photo:Jack Ma"     a photo of the person from Wikimedia Commons, cut out on this computer (PNG with alpha)
//   "@image:Alibaba"     the main photo of a thing or place from Wikimedia Commons, as is
// A name can also be a Wikidata id ("@photo:Q1137062") when a name is ambiguous. A logo can carry the brand's
// site, "@logo:Higgsfield (higgsfield.ai)": when no library has the mark, the site's own app icon is used.
//
//   node assets.mjs my-clip.sequence.json    fetch everything the sequence names and write my-clip.credits.txt
//   node assets.mjs "@photo:Jack Ma" ...     fetch single references
// preview.mjs and export.mjs call this by themselves, so a sequence just works.
//
// Files are cached in library/ (WP_LIBRARY to change it) with library/index.json: file, source page, licence and
// credit line per asset. Fetched once, reused in every video. Logos from lobe-icons (MIT) and simple-icons (CC0) are
// trademarks of their owners. Commons photos carry their own licence: the credit line goes in the video description.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const KIT = path.dirname(new URL(import.meta.url).pathname);
export const LIB = path.resolve(process.env.WP_LIBRARY || path.join(KIT, 'library'));
const UA = 'warm-paper-motion-kit/0.2 (asset lookup; https://github.com/AI-Answer/motion-graphics-kit)';
const CDN = 'https://cdn.jsdelivr.net/npm/';
export const REF = /^@(logo|photo|image):(.+)$/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/&/g, 'and').replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/[^a-z0-9]/g, '');
const key = (kind, name) => `${kind}:${String(name).trim().toLowerCase()}`;
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const readIndex = () => { try { return JSON.parse(fs.readFileSync(path.join(LIB, 'index.json'), 'utf8')) } catch { return {} } };
const writeIndex = idx => { fs.mkdirSync(LIB, { recursive: true }); fs.writeFileSync(path.join(LIB, 'index.json'), JSON.stringify(idx, null, 1)) };

// polite fetch: our user agent, retries on 429 / 5xx / network errors
async function get(url, as = 'json') {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA } });
      if (r.status === 404) return null;
      if (r.ok) return as === 'json' ? await r.json() : as === 'text' ? await r.text() : Buffer.from(await r.arrayBuffer());
    } catch { }
    await sleep(800 * (i + 1) ** 2);
  }
  throw new Error(`could not fetch ${url}`);
}

/* ---------- Wikidata: name -> entity with its logo (P154), image (P18), instance of (P31) ---------- */
const WD = 'https://www.wikidata.org/w/api.php?format=json&';
async function entity(name, want) {
  let ids = /^Q\d+$/.test(name.trim()) ? [name.trim()] : [];
  if (!ids.length) {
    const s = await get(WD + 'action=wbsearchentities&language=en&limit=7&search=' + encodeURIComponent(name));
    ids = (s?.search || []).map(x => x.id);
  }
  if (!ids.length) return null;
  const e = await get(WD + 'action=wbgetentities&props=claims|labels&languages=en&ids=' + ids.join('|'));
  const val = (c, p) => (c[p] || []).map(x => x.mainsnak?.datavalue?.value).filter(Boolean);
  const list = ids.map(id => e?.entities?.[id]).filter(Boolean).map(x => ({
    id: x.id, label: x.labels?.en?.value || name, human: val(x.claims, 'P31').some(v => v.id === 'Q5'),
    logo: val(x.claims, 'P154')[0], image: val(x.claims, 'P18')[0]
  }));
  // search order is relevance; take the first that has what we need
  return list.find(x => want === 'photo' ? x.human && x.image : want === 'logo' ? x.logo : x.image) || null;
}
async function commons(file, width) {
  const q = await get('https://commons.wikimedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=' + width + '&titles=' + encodeURIComponent('File:' + file));
  const p = Object.values(q?.query?.pages || {})[0], ii = p?.imageinfo?.[0];
  if (!ii) return null;
  const m = ii.extmetadata || {}, v = k => strip(m[k]?.value);
  return { url: ii.thumburl || ii.url, page: ii.descriptionurl, licence: v('LicenseShortName'), artist: v('Artist'), credit: v('Credit') };
}

/* ---------- logos ---------- */
const lum = hex => { const n = parseInt(hex, 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 };
let SI = null;
// the site's own icon: apple-touch-icon or the largest <link rel=icon>, else /apple-touch-icon.png
async function siteIcon(domain, base) {
  const home = 'https://' + domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '') + '/';
  const html = await get(home, 'text').catch(() => null) || '';
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(l => /rel=["'][^"']*icon/i.test(l)).map(l => ({
    href: (/href=["']([^"']+)["']/i.exec(l) || [])[1], size: +((/sizes=["'](\d+)/i.exec(l) || [])[1] || (/apple-touch/i.test(l) ? 180 : 32)), svg: /\.svg|image\/svg/i.test(l)
  })).filter(x => x.href).sort((a, b) => (b.svg - a.svg) || (b.size - a.size));
  for (const u of [...links.map(x => new URL(x.href, home).href), home + 'apple-touch-icon.png']) {
    const buf = await get(u, 'buf').catch(() => null);
    if (!buf || buf.length < 200) continue;
    const ext = buf.slice(0, 5).toString().includes('<svg') || buf.slice(0, 5).toString() === '<?xml' ? '.svg' : buf[0] === 0x89 ? '.png' : buf[0] === 0xff ? '.jpg' : buf.slice(0, 4).toString() === 'RIFF' ? '.webp' : null;
    if (!ext) continue;
    fs.writeFileSync(base + ext, buf); return { file: base + ext, source: u, licence: 'the brand\'s own site icon; a trademark of its owner' };
  }
  return null;
}
async function logo(full, base) {
  const dm = /^(.*?)\s*\(([^)]+\.[a-z]{2,})\)\s*$/i.exec(full), name = dm ? dm[1] : full, domain = dm ? dm[2] : null;
  const cands = [...new Set([slug(name), slug(String(name).split(/\s+/)[0])])].filter(Boolean);
  // 1. lobe-icons: AI brands, the colour mark first, then the plain mark drawn white for the dark tile
  for (const s of cands) for (const v of ['-color', '']) {
    const svg = await get(`${CDN}@lobehub/icons-static-svg@latest/icons/${s}${v}.svg`, 'text');
    if (svg) { fs.writeFileSync(base + '.svg', v ? svg : svg.replace(/currentColor/g, '#ffffff')); return { file: base + '.svg', source: `https://github.com/lobehub/lobe-icons (${s}${v})`, licence: 'MIT (lobe-icons); the mark is a trademark of its owner' } }
  }
  // 2. simple-icons: 3,000+ brands, one colour; dark brand colours are drawn white for the dark tile
  SI = SI || await get(CDN + 'simple-icons@latest/data/simple-icons.json');
  const n = String(name).toLowerCase(), hit = (SI || []).find(x => x.title.toLowerCase() === n || slug(x.title) === slug(name) || (x.aliases?.aka || []).some(a => a.toLowerCase() === n))
    || (SI || []).find(x => cands.includes(x.slug));
  if (hit) {
    const svg = await get(`${CDN}simple-icons@latest/icons/${hit.slug}.svg`, 'text');
    if (svg) { const col = lum(hit.hex) < .25 ? '#ffffff' : '#' + hit.hex; fs.writeFileSync(base + '.svg', svg.replace('<svg ', `<svg fill="${col}" `)); return { file: base + '.svg', source: `https://simpleicons.org (${hit.slug})`, licence: 'CC0 (simple-icons); the mark is a trademark of its owner' } }
  }
  // 3. Wikidata's logo file on Commons (often a wordmark)
  const e = await entity(name, 'logo');
  if (e) {
    const c = await commons(e.logo, 800);
    if (c) { const ext = path.extname(e.logo).toLowerCase() === '.svg' ? '.png' : path.extname(new URL(c.url).pathname) || '.png'; fs.writeFileSync(base + ext, await get(c.url, 'buf')); return { file: base + ext, source: c.page, licence: c.licence, artist: c.artist, entity: e.id } }
  }
  // 4. the brand's own site icon
  return domain ? siteIcon(domain, base) : null;
}

/* ---------- cutout tool (macOS Vision), compiled once ---------- */
function cutoutBin() {
  const bin = path.join(LIB, '.bin', 'cutout'), src = path.join(KIT, 'tools', 'cutout.swift');
  if (fs.existsSync(bin) && fs.statSync(bin).mtimeMs > fs.statSync(src).mtimeMs) return bin;
  if (process.platform !== 'darwin') throw new Error('cutouts need macOS (Vision). Cut the person out in your editor and give the PNG path instead.');
  fs.mkdirSync(path.dirname(bin), { recursive: true });
  const r = spawnSync('swiftc', ['-O', src, '-o', bin], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('could not compile tools/cutout.swift: ' + (r.stderr || '').slice(0, 300));
  return bin;
}

async function photo(name, base, kind) {
  const e = await entity(name, kind);
  if (!e) return null;
  const c = await commons(e.image, 1600);
  if (!c) return null;
  const raw = base + '.src' + (path.extname(new URL(c.url).pathname).toLowerCase() || '.jpg');
  fs.writeFileSync(raw, await get(c.url, 'buf'));
  const meta = { source: c.page, licence: c.licence, artist: c.artist, entity: e.id, label: e.label };
  if (kind === 'image') return Object.assign({ file: raw }, meta);
  const r = spawnSync(cutoutBin(), [raw, base + '.png', '--bust'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`cutout of ${name} failed: ${(r.stderr || '').trim()}`);
  const info = JSON.parse(r.stdout.trim().split('\n').pop());
  return Object.assign({ file: base + '.png', original: raw, w: info.w, h: info.h, face: info.face }, meta);
}

/* ---------- resolve ---------- */
let queue = Promise.resolve();   // one lookup at a time: polite to Wikimedia, and the index never races
export function resolve(ref) {
  const m = REF.exec(String(ref).trim());
  if (!m) return Promise.resolve(null);
  const [, kind, name] = m;
  const job = queue.then(async () => {
    const idx = readIndex(), k = key(kind, name);
    if (idx[k] && fs.existsSync(path.join(LIB, idx[k].file))) return Object.assign({}, idx[k], { path: path.join(LIB, idx[k].file) });
    fs.mkdirSync(path.join(LIB, kind), { recursive: true });
    const base = path.join(LIB, kind, slug(name.replace(/\s*\([^)]*\)\s*$/, '')) || 'x');
    const got = kind === 'logo' ? await logo(name.trim(), base) : await photo(name.trim(), base, kind);
    if (!got) { idx[k] = { missing: true, at: new Date().toISOString() }; writeIndex(idx); return null }
    const rec = Object.assign({ name: name.trim(), kind }, got, { file: path.relative(LIB, got.file) });
    if (rec.original) rec.original = path.relative(LIB, rec.original);
    rec.creditLine = credit(rec);
    idx[k] = rec; writeIndex(idx);
    return Object.assign({}, rec, { path: got.file });
  });
  queue = job.catch(() => {});
  return job;
}
export const credit = r => r.artist ? `${r.label || r.name}: photo by ${r.artist}, ${r.licence}, via Wikimedia Commons (${r.source})` : `${r.name} logo: ${r.source}`;

// every "@kind:Name" string inside a value (whole field, or a part of a "a | b | c" row)
export const refsIn = v => typeof v !== 'string' ? [] : v.split(/[\n|]/).map(s => s.trim()).filter(s => REF.test(s));
// replace refs with local paths (or with '' when nothing was found, so the graphic falls back to a letter)
export async function mapRefs(beat) {
  const out = {}, missing = [];
  for (const [k, v] of Object.entries(beat || {})) {
    if (typeof v !== 'string' || !v.includes('@')) { out[k] = v; continue }
    let s = v;
    for (const r of refsIn(v)) {
      let got = null;
      try { got = await resolve(r) } catch (e) { missing.push(`${r}: ${e.message}`) }
      if (!got) missing.push(`${r}: nothing found`);
      s = s.replace(r, got ? got.path : '');
    }
    out[k] = s;
    if (k === 'photo' && REF.test(v.trim())) { const rec = readIndex()[key(...REF.exec(v.trim()).slice(1))]; if (rec?.face) out.photoFace = JSON.stringify({ face: rec.face, w: rec.w, h: rec.h }) }
  }
  return { beat: out, missing: [...new Set(missing)] };
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2);
  if (!args.length) { console.log('usage: node assets.mjs my-clip.sequence.json | "@logo:Name" "@photo:Name" ...'); process.exit(1) }
  let refs = args.filter(a => REF.test(a)), seqFile = args.find(a => a.endsWith('.json'));
  if (seqFile) { const seq = JSON.parse(fs.readFileSync(seqFile, 'utf8')); for (const b of seq.beats || []) for (const v of Object.values(b.beat || {})) refs.push(...refsIn(v)) }
  refs = [...new Set(refs)];
  const credits = [];
  for (const r of refs) {
    try { const got = await resolve(r); console.log(got ? `${r} -> ${path.relative(process.cwd(), got.path)}  (${got.licence || ''})` : `${r} -> nothing found`); if (got) credits.push(got.creditLine) }
    catch (e) { console.log(`${r} -> failed: ${e.message}`) }
  }
  if (seqFile && credits.length) { const f = seqFile.replace(/\.sequence\.json$|\.json$/, '') + '.credits.txt'; fs.writeFileSync(f, credits.join('\n') + '\n'); console.log(`credits for the description: ${f}`) }
}
