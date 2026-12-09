/* Warm paper motion kit: tokens, helpers and the component registry.
   Every graphic plays on a 1920x1080 stage. Components read the look from CSS variables
   (set from the tokens) and the motion numbers from WP.T, so one token change restyles all.
   A component is WP.add({id, name, group, over, use, fields, css, build(g, d, h)}):
   - group: 'footage' (over the talking head), 'card' (full screen), 'frame' (screen, camera, HUD)
   - over: what is behind it: 'footage' | 'none' (the component paints its own background)
   - fields: [{k, label, def, multi?, options?}]  -> d[k] in build
   - build(g, d, h) adds DOM to g (the graphic layer), schedules animations with h, returns the end time in ms */
(function () {
  const DEF = window.WP_TOKENS || {};
  const T = Object.assign({}, DEF);
  const reg = [];
  const STORE = 'wpkit:';
  const store = {
    get(k) { try { return localStorage.getItem(STORE + k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(STORE + k, v) } catch (e) {} },
    del(k) { try { localStorage.removeItem(STORE + k) } catch (e) {} }
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- tokens -> CSS variables ---------- */
  const FONT_URL = {
    'Newsreader': 'Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400;1,6..72,500',
    'Instrument Serif': 'Instrument+Serif:ital@0;1',
    'Fraunces': 'Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,400;1,9..144,500',
    'Playfair Display': 'Playfair+Display:ital,wght@0,400;0,500;1,400;1,500',
    'DM Serif Display': 'DM+Serif+Display:ital@0;1',
    'DM Sans': 'DM+Sans:wght@400;500;700',
    'Inter': 'Inter:wght@400;500;700',
    'Manrope': 'Manrope:wght@400;500;700',
    'Space Grotesk': 'Space+Grotesk:wght@400;500;700',
    'JetBrains Mono': 'JetBrains+Mono:wght@400;500',
    'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;500',
    'Space Mono': 'Space+Mono:wght@400',
    'Archivo': 'Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900',
    'Montserrat': 'Montserrat:ital,wght@0,300..900;1,300..900',
    // fs: = Fontshare (free for commercial use, ITF Free Font License); one stylesheet per family
    'Clash Display': 'fs:clash-display@500,600,700',
    'General Sans': 'fs:general-sans@300,301,400,500,600,700',
    'Panchang': 'fs:panchang@500,700,800',
    'Satoshi': 'fs:satoshi@300,301,400,500,700,900'
  };
  /* Type presets: the headline font (keywords, names, titles, big numbers) with its weight, width, capitals and
     size, plus the text font that goes with it. One click on the board sets them all. */
  const TYPE = {
    archivo: { label: 'Archivo Expanded', display: 'Archivo', displayWeight: 800, displayItalic: 0, displayWidth: 125, displayCaps: 1, displayTrack: 0, displayScale: .8, sans: 'Archivo', serif: 'Archivo' },
    clash: { label: 'Clash Display', display: 'Clash Display', displayWeight: 700, displayItalic: 0, displayWidth: 100, displayCaps: 1, displayTrack: 0, displayScale: .95, sans: 'General Sans', serif: 'General Sans' },
    montserrat: { label: 'Montserrat', display: 'Montserrat', displayWeight: 800, displayItalic: 0, displayWidth: 100, displayCaps: 1, displayTrack: -.01, displayScale: .9, sans: 'Montserrat', serif: 'Montserrat' },
    panchang: { label: 'Panchang', display: 'Panchang', displayWeight: 800, displayItalic: 0, displayWidth: 100, displayCaps: 1, displayTrack: 0, displayScale: .68, sans: 'Satoshi', serif: 'Satoshi' },
    serif: { label: 'Serif italic (first look)', display: 'Newsreader', displayWeight: 500, displayItalic: 1, displayWidth: 100, displayCaps: 0, displayTrack: -.03, displayScale: 1, sans: 'DM Sans', serif: 'Newsreader' }
  };
  const loaded = new Map(); // font name -> promise that its stylesheet has loaded
  const loadFont = name => {
    if (loaded.has(name) || !FONT_URL[name]) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    const u = FONT_URL[name];
    l.href = u.startsWith('fs:') ? 'https://api.fontshare.com/v2/css?f[]=' + u.slice(3) + '&display=block' : 'https://fonts.googleapis.com/css2?family=' + u + '&display=block';
    loaded.set(name, new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 4000) }));
    document.head.appendChild(l);
  };
  const FALLBACK = { serif: ",Georgia,'Times New Roman',serif", sans: ',system-ui,sans-serif', mono: ',ui-monospace,Menlo,monospace' };
  function applyTokens(root = document.documentElement, T0 = T) {
    const T = T0;
    ['serif', 'sans', 'mono', 'display'].forEach(f => loadFont(T[f]));
    const s = root.style;
    const px = ['keywordSize', 'lineSize', 'headSize', 'radius', 'stroke'];
    for (const [k, v] of Object.entries(T)) {
      if (typeof v === 'string' && v[0] === '#') s.setProperty('--' + k, v);
      else if (px.includes(k)) s.setProperty('--' + k, v + 'px');
    }
    s.setProperty('--serif', `'${T.serif}'${FALLBACK.serif}`);
    s.setProperty('--sans', `'${T.sans}'${FALLBACK.sans}`);
    s.setProperty('--mono', `'${T.mono}'${FALLBACK.mono}`);
    // headline role
    s.setProperty('--display', `'${T.display || T.serif}'${T.displayItalic ? FALLBACK.serif : FALLBACK.sans}`);
    s.setProperty('--dW', T.displayWeight ?? 500);
    s.setProperty('--dS', T.displayItalic ? 'italic' : 'normal');
    s.setProperty('--dX', (T.displayWidth ?? 100) + '%');
    s.setProperty('--dCase', T.displayCaps ? 'uppercase' : 'none');
    s.setProperty('--dTrack', (T.displayTrack ?? -.03) + 'em');
    s.setProperty('--dScale', T.displayScale ?? 1);
    s.setProperty('--dWord', T.displayCaps ? '.14em' : '-.06em');   // capitals need a wider gap between words
    s.setProperty('--vignette', T.vignette);
    s.setProperty('--grain', T.grain);
    s.setProperty('--blur', T.blur ?? 1);
  }
  // wait for the font stylesheets first: document.fonts.load resolves at once when no @font-face matches yet
  const fontsReady = () => Promise.all([T.serif, T.sans, T.mono, T.display].map(f => loaded.get(f))).then(() => Promise.all([
    `${T.displayItalic ? 'italic' : 'normal'} ${T.displayWeight || 500} 100px '${T.display || T.serif}'`, `italic 300 40px '${T.sans}'`, `700 40px '${T.sans}'`,
    `italic 500 100px '${T.serif}'`, `400 100px '${T.serif}'`, `500 40px '${T.sans}'`, `400 40px '${T.sans}'`, `400 22px '${T.mono}'`
  ].map(f => document.fonts.load(f).catch(() => null)))).then(() => document.fonts.ready);

  /* ---------- animation helpers ---------- */
  // One pair of curves for the whole style. Entrances start fast and settle long (expo out);
  // exits start slow and leave fast. The browser's plain 'ease-out' and 'ease-in' are too soft
  // and read as template motion, so they are mapped to these.
  const E = 'cubic-bezier(.16,1,.3,1)', EI = 'cubic-bezier(.7,0,.84,0)';
  const CURVE = { 'ease-out': E, 'ease-in': EI, ease: E };
  const A = (el, kf, dur, delay = 0, ease = E, fill = 'both') =>
    el.animate(kf, { duration: reduce ? 1 : dur, delay: reduce ? 0 : delay, easing: CURVE[ease] || ease, fill });
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  // place e so that its first text baseline sits at y (stage px)
  const base = (e, y) => {
    let p = e.querySelector(':scope>.bp');
    if (!p) { p = document.createElement('i'); p.className = 'bp'; e.prepend(p) }
    e.style.top = (y - p.offsetTop) + 'px';
  };
  const show = (e, at) => A(e, [{ visibility: 'hidden' }, { visibility: 'visible' }], 2, Math.max(0, at - 2), 'linear');
  const hide = (e, at, dur = 250) => A(e, [{ opacity: 1 }, { opacity: 0 }], dur, at, 'ease-in', 'forwards');
  const words = (e, text) => {
    e.textContent = '';
    text.trim().split('\n').forEach((line, li) => {
      if (li) e.appendChild(document.createElement('br'));
      line.split(/\s+/).filter(Boolean).forEach(w => { el('span', 'w', e, w); e.appendChild(document.createTextNode(' ')) });
    });
    return $$('.w', e);
  };
  // type on letter by letter; the newest letters arrive faint, low and slightly large. Returns the end time.
  const type = (e, text, at, cps = 40) => {
    cps *= T.typeSpeed;
    // a long line still types inside typeMax: slow type-on is what makes a caption feel sluggish
    const n = String(text).trim().length;
    if (T.typeMax && n > 1) cps = Math.max(cps, n * 1000 / T.typeMax);
    e.textContent = '';
    let i = 0;
    String(text).trim().split('\n').forEach((line, li) => {
      if (li) e.appendChild(document.createElement('br'));
      line.split(/ +/).forEach((w, wi) => {
        if (wi) { e.appendChild(document.createTextNode(' ')); i++ }
        const t = el('span', 'tw', e);
        [...w].forEach(c => {
          const x = el('span', 'ch', t, c);
          const tt = at + i++ * 1000 / cps;
          show(x, tt);
          A(x, [{ opacity: .45, transform: 'translateY(8px) scale(1.08)' }, { opacity: 1, transform: 'none' }], 170, tt);
        });
      });
    });
    return at + i * 1000 / cps;
  };
  // keyword pop: odd words drop from above, even words rise from below, one overshoot. Returns the end time.
  const pop = (e, text, at, gap) => {
    gap = gap ?? T.wordGap;
    const ws = words(e, String(text).replace(/\n/g, ' '));
    ws.forEach((w, i) => {
      const dy = i % 2 ? 30 : -20, t = at + i * gap, o = T.overshoot;
      show(w, t);
      A(w, [{ transform: `translateY(${dy}px)` }, { transform: `translateY(${dy > 0 ? -o : o}px)`, offset: .55 }, { transform: 'none' }], 200, t);
    });
    return at + (ws.length - 1) * gap + 200;
  };
  // title words rise out of a mask at their baseline. Returns the end time.
  const mrise = (e, text, at, gap, dur = 420) => {
    gap = gap ?? T.wordGap;
    e.textContent = '';
    const ws = String(text).trim().split(/\s+/);
    ws.forEach((w, i) => {
      if (i) e.appendChild(document.createTextNode(' '));
      const m = el('span', 'mk', e), x = el('span', 'w', m, w);
      A(x, [{ transform: 'translateY(105%)' }, { transform: 'translateY(-7%)', offset: .5 }, { transform: 'none' }], dur, at + i * gap);
    });
    return at + (ws.length - 1) * gap + dur;
  };
  const fadeUp = (e, at, dy) => A(e, [{ opacity: 0, transform: `translateY(${dy ?? T.rise}px)` }, { opacity: 1, transform: 'none' }], T.fadeDur, at);
  const fadeIn = (e, at, dur = 250) => A(e, [{ opacity: 0 }, { opacity: 1 }], dur, at, 'ease-out');
  const scaleIn = (e, at, from = .9, dur = 320) => A(e, [{ opacity: 0, transform: `scale(${from})` }, { opacity: 1, transform: `scale(${1 + (1 - from) * .08})`, offset: .6 }, { opacity: 1, transform: 'none' }], dur, at);
  // draw an SVG path (give it pathLength="1")
  const draw = (p, at, dur) => A(p, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], dur, at, 'ease-in-out');

  /* ---------- seeded noise ---------- */
  const rng = seed => { let s = seed || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 };
  const noise2 = seed => {
    const r = rng(seed), N = 64, grid = Array.from({ length: N * N }, r), sm = t => t * t * (3 - 2 * t);
    const at = (a, b) => grid[((b % N + N) % N) * N + ((a % N + N) % N)];
    const nz = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v };
    return (x, y) => nz(x, y) * .6 + nz(x * 2.1 + 5, y * 2.1 + 3) * .3 + nz(x * 4.3 + 9, y * 4.3 + 1) * .1;
  };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` };
  const canvas = (g, cls = 'wp-cv') => { const c = el('canvas', cls, g); c.width = 1920; c.height = 1080; return c };

  /* ---------- backgrounds ---------- */
  // bg(g, kind, opts): 'paper' plain page, 'globe' page with an accent dot globe,
  // 'digits' off-white page with grey bands of scattered digits, 'contour' off-white page with accent dots on contour lines
  const bg = (g, kind, o = {}) => {
    const p = el('div', 'wp-page', g);
    p.style.background = kind === 'paper' || kind === 'globe' ? 'var(--paper)' : 'var(--cream)';
    if (kind === 'paper') return p;
    const c = canvas(p), x = c.getContext('2d'), r = rng(o.seed || 11);
    if (kind === 'globe') {
      const cx = o.x ?? 960, cy = o.y ?? 575, R = o.r ?? 350, fb = noise2(7);
      const set = ':-=+*#%@';
      x.font = 'bold 11px ui-monospace,Menlo,monospace'; x.textBaseline = 'middle';
      for (let y = cy - R; y < cy + R; y += 9) for (let X = cx - R; X < cx + R; X += 7) {
        const dx = (X - cx) / R, dy = (y - cy) / R, d = dx * dx + dy * dy; if (d > 1) continue;
        const z = Math.sqrt(1 - d); const a = Math.max(0, Math.min(1, (fb(X / 95, y / 95) - .36) * 2.2)) * (.35 + .65 * z);
        if (a < .03 || r() > .7 + a) continue;
        x.fillStyle = rgba(T.accent, (.3 + .7 * a).toFixed(2)); x.fillText(set[Math.min(set.length - 1, Math.floor(a * set.length))], X, y);
      }
      for (let i = 0; i < 520; i++) { x.fillStyle = rgba(T.accent, (.06 + r() * .3).toFixed(2)); x.fillRect(r() * 1920, r() * 1080, 1 + r() * 3, 1 + r() * 3) }
    } else if (kind === 'digits') {
      x.font = '400 15px ui-monospace,Menlo,monospace'; x.textBaseline = 'middle';
      const bands = o.bands || [[150, 120], [470, 60], [900, 140]];
      for (const [cy, h] of bands) for (let i = 0; i < 1400 * h / 100; i++) {
        const y = cy + (r() + r() + r() - 1.5) * h * .7, X = r() * 1920;
        x.fillStyle = rgba(T.muted, (.12 + r() * .35).toFixed(2));
        if (r() < .5) x.fillText(String(Math.floor(r() * 10)), X, y); else x.fillRect(X, y, 4 + r() * 22, 2);
      }
    } else if (kind === 'contour') {
      const f = noise2(o.seed || 5);
      for (let y = 0; y < 1080; y += 6) for (let X = 0; X < 1920; X += 6) {
        const v = f(X / 260, y / 260) * 9, d = Math.abs(v - Math.round(v));
        if (d < .035 && r() > .35) { x.fillStyle = rgba(T.accent, (.25 + r() * .35).toFixed(2)); x.fillRect(X, y, 3, 3) }
      }
    }
    return p;
  };

  /* ---------- footage, camera and look ---------- */
  let FOOT = null; // {url, kind:'image'|'video'} chosen by the user; null = stand-in
  const grainURL = (() => {
    let u; return () => {
      if (u) return u;
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), r = rng(3);
      for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
      x.putImageData(d, 0, 0); return u = c.toDataURL();
    };
  })();
  // footage layer: stand-in room or the user's file, inside a camera layer that the push-in moves
  const footage = (stage, o = {}) => {
    const cam = el('div', 'wp-cam', stage), f = el('div', 'wp-foot', cam);
    if (FOOT && FOOT.kind === 'video') { const v = el('video', '', f); v.src = FOOT.url; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.play().catch(() => {}) }
    else if (FOOT) { const i = el('img', '', f); i.src = FOOT.url; i.alt = '' }
    else f.classList.add('wp-standin');
    if (o.shot === 'close') f.style.transform = `scale(${T.punchIn})`, f.style.transformOrigin = '50% 30%';
    el('div', 'wp-vig', stage);
    const gr = el('div', 'wp-grain', stage); gr.style.backgroundImage = `url(${grainURL()})`;
    A(gr, [{ backgroundPosition: '0 0' }, { backgroundPosition: '-1000px 600px' }], 1200, 0, 'steps(9)', 'none').effect.updateTiming({ iterations: Infinity });
    if (T.pushIn > 1 && !o.still) A(cam, [{ transform: 'scale(1)' }, { transform: `scale(${T.pushIn})` }], T.pushDur * 1000, 0, 'linear');
    return cam;
  };
  const setFootage = f => { FOOT = f };
  // your cutout: the speaker on a transparent background (video with alpha or PNG), so graphics can sit behind you
  let MATTE = null;
  const setMatte = f => { MATTE = f };
  const media = () => ({ footage: FOOT, matte: MATTE });


  /* ---------- sound cues ----------
     Components call h.sfx(kind, atMs). Each kind maps to one real sound file in sfx/ and a level (SOUNDS).
     The board and the preview play them; export.mjs mixes them into the exported file. A kind with no
     file (paper) falls back to a synthesized stand-in. Same kind twice within 120 ms plays once. */
  const SFX = ['pop', 'whoosh', 'swish', 'click', 'paper', 'ding', 'type', 'thud', 'glitch', 'sparkle', 'riser', 'chime'];
  const SOUNDS = {
    pop: ['pop.mp3', .45], whoosh: ['whoosh-short.mp3', .55], swish: ['whoosh-short.mp3', .28], click: ['click.mp3', .6],
    ding: ['notification.mp3', .4], type: ['typing.mp3', .35], thud: ['impact-bass-1.mp3', .7], glitch: ['glitch-1.mp3', .35],
    sparkle: ['sparkle.mp3', .4], riser: ['riser.mp3', .4], chime: ['chime.mp3', .4]
  };
  const KIT = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const dedupe = cues => { const last = {}; return [...cues].sort((a, b) => a.at - b.at).filter(c => { const ok = !(c.kind in last) || c.at - last[c.kind] >= 120; if (ok) last[c.kind] = c.at; return ok }) };
  const BUF = {};
  const loadSound = kind => {
    const f = SOUNDS[kind]; if (!f || !AC) return Promise.resolve(null);
    return BUF[f[0]] || (BUF[f[0]] = fetch(KIT + 'sfx/' + f[0]).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).catch(() => null));
  };
  const sample = (kind, t0) => loadSound(kind).then(buf => {
    if (!buf) return synth(kind, t0);
    const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; g.gain.value = SOUNDS[kind][1] * T.sound;
    src.connect(g).connect(AC.destination); src.start(Math.max(AC.currentTime, t0));
  });
  let CUES = null, AC = null;
  const sfx = (kind, at) => { if (CUES) CUES.push({ kind, at: Math.round(at) }) };
  const noiseBuf = ac => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0), r = rng(9); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b };
  let NB;
  const synth = (kind, t0) => {
    const ac = AC, out = ac.createGain(); out.gain.value = T.sound; out.connect(ac.destination);
    const env = (g, a, d, peak = 1) => { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d) };
    const osc = (type, f0, f1, dur, peak = .5) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); env(g, .004, dur, peak); o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur + .05) };
    const noise = (ft, f0, f1, dur, peak = .5, q = 1, a = .01, off = 0) => { const n = ac.createBufferSource(); n.buffer = NB || (NB = noiseBuf(ac)); const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t0 + off); f.frequency.exponentialRampToValueAtTime(f1, t0 + off + dur); g.gain.setValueAtTime(0, t0 + off); g.gain.linearRampToValueAtTime(peak, t0 + off + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + off + a + dur); n.connect(f).connect(g).connect(out); n.start(t0 + off, Math.random() * .5); n.stop(t0 + off + a + dur + .05) };
    if (kind === 'pop') osc('sine', 900, 260, .09, .5);
    else if (kind === 'click') noise('highpass', 2500, 2500, .02, .6, 1, .001);
    else if (kind === 'whoosh') noise('bandpass', 300, 2800, .38, .45, 1.5, .18);
    else if (kind === 'paper') { for (let i = 0; i < 6; i++) noise('bandpass', 2500 + i * 300, 1800, .05, .35, 2, .005, i * .045) }
    else if (kind === 'ding') { osc('sine', 1320, 1318, .9, .3); osc('sine', 2640, 2636, .6, .12) }
    else if (kind === 'type') { for (let i = 0; i < 5; i++) noise('highpass', 3000, 3000, .015, .4, 1, .001, i * .07 + Math.random() * .02) }
    else if (kind === 'thud') osc('sine', 90, 38, .28, .8);
    else if (kind === 'glitch') { for (let i = 0; i < 4; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 200 + Math.random() * 1400; g.gain.setValueAtTime(.12, t0 + i * .045); g.gain.setValueAtTime(0, t0 + i * .045 + .03); o.connect(g).connect(out); o.start(t0 + i * .045); o.stop(t0 + i * .045 + .035) } }
  };
  // play a cue list now (board only; needs a user gesture first)
  const playCues = (cues, rate) => {
    if (!T.sound || !cues || !cues.length) return;
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const now = AC.currentTime + .08;
    dedupe(cues).forEach(c => SOUNDS[c.kind] ? sample(c.kind, now + c.at / 1000 / rate) : synth(c.kind, now + c.at / 1000 / rate));
  };

  /* ---------- registry, render, seek ---------- */
  const styleTags = new Set();
  const add = c => {
    reg.push(c);
    if (c.css && !styleTags.has(c.id)) { styleTags.add(c.id); const s = document.createElement('style'); s.textContent = c.css; document.head.appendChild(s) }
  };
  const H = { sfx, A, $, $$, el, base, show, hide, words, type, pop, mrise, fadeUp, fadeIn, scaleIn, draw, bg, canvas, rng, noise2, rgba, footage, T };
  const defaults = c => Object.fromEntries(c.fields.map(f => [f.k, f.def]));
  // render one beat {type, ...fields} into stage; returns {end} (ms)
  const render = (stage, beat, opt = {}) => {
    const c = reg.find(x => x.id === beat.type);
    if (!c) throw new Error('Unknown component: ' + beat.type);
    (stage.anims || []).forEach(a => a.cancel()); stage.getAnimations({ subtree: true }).forEach(a => a.cancel());
    stage.textContent = '';
    stage.className = 'wp-stage wp-' + c.id;
    if (c.over === 'footage' && !opt.transparent) footage(stage, { shot: beat.shot });
    // per-graphic style: beat.tokens overrides the style for this graphic only
    (stage._tok || []).forEach(k => stage.style.removeProperty(k)); stage._tok = [];
    const saved = Object.assign({}, T), own = beat.tokens && Object.keys(beat.tokens).length ? beat.tokens : null;
    if (own) {
      Object.assign(T, own);
      const before = new Set([...stage.style].filter(k => k.startsWith('--')));
      applyTokens(stage, T);
      stage._tok = [...stage.style].filter(k => k.startsWith('--') && !before.has(k));
    }
    const g = el('div', 'wp-g', stage);
    const d = Object.assign(defaults(c), beat);
    delete d.tokens;
    H.beat = beat;
    CUES = [];
    let end;
    try { end = c.build(g, d, H) || 0 } finally { if (own) { for (const k in T) delete T[k]; Object.assign(T, saved) } }
    // a full-screen card keeps moving while it holds: a slow linear scale over its whole length
    if (c.over === 'none' && T.drift > 0 && end > 0) A(g, [{ transform: 'scale(1)' }, { transform: `scale(${1 + T.drift / 100})` }], end, 0, 'linear');
    const cues = CUES.sort((a, b) => a.at - b.at); CUES = null;
    const rate = T.speed * (opt.rate || 1);
    stage.querySelectorAll('video').forEach(v => { v.muted = true; v.loop = true; v.playsInline = true; if (+v.dataset.start) v.currentTime = v.dataset.start / 1000; v.play().catch(() => {}) });
    stage.cues = cues.map(q => ({ kind: q.kind, at: Math.round(q.at / T.speed) }));
    if (opt.sound) playCues(cues, rate);
    // keep every animation: the browser drops finished ones with fill none, and seek must still reach them
    stage.anims = stage.getAnimations({ subtree: true });
    stage.anims.forEach(a => { if (a.effect.getTiming().iterations !== Infinity) a.playbackRate = T.speed * (opt.rate || 1) });
    return { end: end / T.speed, comp: c, cues: stage.cues };
  };
  // freeze every animation on the stage at time ms (for frame capture)
  // a video can start at data-start (ms into the file), so a scene shows the same moment of your clip
  const vidTime = (v, ms) => { const d = v.duration || 0, t = ((+v.dataset.start || 0) + ms) / 1000; return d ? t % d : 0 };
  const seek = (stage, ms) => {
    (stage.anims || stage.getAnimations({ subtree: true })).forEach(a => { a.pause(); a.currentTime = ms * a.playbackRate });
    stage.querySelectorAll('video').forEach(v => { v.pause(); v.currentTime = vidTime(v, ms) });
  };
  // seek and wait until every video shows the frame at ms (frame export)
  const seekAsync = async (stage, ms) => {
    const vs = [...stage.querySelectorAll('video')];
    await Promise.all(vs.map(v => v.readyState >= 1 ? 0 : new Promise(r => { v.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 8000) })));
    const waits = vs.map(v => { const t = vidTime(v, ms); if (Math.abs(v.currentTime - t) < 1e-3 && v.readyState >= 2) return 0; return new Promise(r => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 8000) }) });
    seek(stage, ms);
    await Promise.all(waits);
  };

  /* ---------- token persistence ---------- */
  const load = () => { const s = store.get('tokens'); if (s) try { Object.assign(T, JSON.parse(s)) } catch (e) {} };
  const save = () => store.set('tokens', JSON.stringify(T));
  const reset = () => { for (const k in T) delete T[k]; Object.assign(T, DEF); store.del('tokens') };

  window.WP = { TYPE, SFX, SOUNDS, dedupe, KIT, playCues, T, DEF, reg, add, render, seek, seekAsync, applyTokens, fontsReady, load, save, reset, setFootage, setMatte, media, store, defaults, FONTS: Object.keys(FONT_URL), H, E, EI };
})();
