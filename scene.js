/* Scene runtime: a world behind the graphics, a camera that moves through it with depth of field,
   footage treatments (blur part of the frame, darken, push, shrink into a card), your cutout on top
   so graphics can sit behind you, and visual pieces (glass logo tiles, people cutouts, screenshot
   windows, bars, rings). Load after kit.js. Every helper is added to the h object that build() gets.

   Depth model. A scene is a stack of layers. Each layer has a depth z (0 = your footage, negative =
   nearer the camera, positive = further away). You lay out each layer in stage pixels as it looks at
   rest. The camera then moves: x and y pan, z dollies in (positive = forward), focus picks the depth
   that is sharp. Nearer layers move more than far ones (parallax) and layers away from the focus
   blur (T.dof px per 500 depth units, times T.blur). */
(function () {
  const H = WP.H, T = WP.T, { A, el, rng } = H;
  const F = 1000; // focal length in depth units
  const CAM_E = 'cubic-bezier(.6,0,.15,1)'; // camera moves: leaves quickly, long soft landing (no dead start)
  const blurK = () => (T.blur ?? 1);

  /* ---------- world: the backdrop every scene lives in ---------- */
  // A dark base with slow drifting glows and dust. Wider than the frame, so the camera can pan across it.
  const world = (parent, o = {}) => {
    const w = el('div', 'wp-world', parent);
    const c = el('canvas', '', w); c.width = 1440; c.height = 540; // drawn at half size, blurred by scaling
    const x = c.getContext('2d'), r = rng(o.seed || 21), hex = T.world, glow = T.worldGlow;
    x.fillStyle = hex; x.fillRect(0, 0, 1440, 540);
    const blob = (cx, cy, rad, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, H.rgba(col, a)); g.addColorStop(1, H.rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 1440, 540) };
    for (let i = 0; i < 7; i++) blob(r() * 1440, r() * 540, 140 + r() * 260, i % 3 ? glow : T.accent, i % 3 ? .55 : .22);
    for (let i = 0; i < 3; i++) blob(r() * 1440, r() * 540, 200 + r() * 200, '#000000', .55);
    // the glow breathes and drifts for the whole scene
    A(c, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${-40 - r() * 60}px,${20 - r() * 40}px) scale(1.06)` }], o.dur || 8000, 0, 'linear');
    if (T.dust > 0) {
      const n = Math.round(60 * T.dust);
      for (let i = 0; i < n; i++) {
        const d = el('i', 'wp-dust', w), sz = 1.5 + r() * 3.5;
        Object.assign(d.style, { left: r() * 5760 + 'px', top: r() * 1400 + 'px', width: sz + 'px', height: sz + 'px', opacity: .15 + r() * .5 });
        const dur = 6000 + r() * 9000;
        A(d, [{ transform: 'translate(0,0)' }, { transform: `translate(${(r() - .5) * 120}px,${-80 - r() * 160}px)` }], dur, -r() * dur, 'linear', 'both').effect.updateTiming({ iterations: Infinity });
      }
    }
    return w;
  };

  /* ---------- camera ---------- */
  // const S = h.scene(g); const L = S.layer(z); S.start({x,y,z,focus}); S.move(at,{...},dur); S.run(endMs)
  const scene = (parent, o = {}) => {
    const root = el('div', 'wp-scene', parent);
    const layers = [];
    let state = Object.assign({ x: 0, y: 0, z: 0, focus: 0 }, o.start || {});
    const moves = [];
    const s0 = z => F / (F + z);
    const S = {
      root,
      // a full-stage layer at depth z; lay out its content in stage px as it looks at rest
      layer(z = 0, cls = '', lo = {}) { const L = el('div', 'wp-layer ' + cls, root); L.dataset.z = z; layers.push({ L, z, max: lo.maxBlur ?? 40 }); return L },
      // the camera x/y that centres a point (stage offset px from the frame centre, at rest) on layer z
      aim(z, px, py = 0) { return { x: px / s0(z), y: py / s0(z) } },
      start(st) { Object.assign(state, st); return S },
      // camera move starting at `at` ms, lasting dur ms, to the partial state st
      move(at, st, dur = T.camDur, ease = CAM_E) { moves.push({ at, dur, st, ease }); return S },
      run(end) {
        // exit: at beat.out (ms) or the natural end, the camera returns to where it started, graphics
        // shrink and fade, veils clear and framed footage grows back to full frame. beat.exit=false skips it.
        const b = H.beat || {};
        if (b.exit !== false) {
          const ex = Math.max(400, +b.out || end), XD = 450;
          S.move(ex, Object.assign({}, state), XD, CAM_E);
          for (const { L } of layers) if (!L.querySelector('.wp-plate, .wp-world'))
            A(L, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.96' }], 220, ex, WP.EI, 'forwards');
          root.querySelectorAll('.wp-cardframe').forEach(f => A(f, [{ opacity: 1 }, { opacity: 0 }], 150, ex, 'ease-in', 'forwards'));
          root.querySelectorAll('.wp-veil').forEach(v => A(v, [{ backdropFilter: 'blur(0px)', background: 'rgba(0,0,0,0)' }], 380, ex + 60, 'ease-in-out', 'forwards'));
          root.querySelectorAll('.wp-plate').forEach(e => { if (e._card) A(e, [{ transform: e._card.tf, clipPath: e._card.clip }, { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' }], XD, ex, CAM_E, 'forwards') });
          H.sfx('swish', ex);
          end = ex + XD;
        }
        moves.sort((a, b) => a.at - b.at);
        // timeline of camera states: hold, move, hold, move...
        const keys = [{ t: 0, s: Object.assign({}, state), ease: 'linear' }];
        let cur = Object.assign({}, state);
        for (const m of moves) {
          const t0 = Math.max(m.at, keys[keys.length - 1].t);
          if (t0 > keys[keys.length - 1].t) keys.push({ t: t0, s: Object.assign({}, cur), ease: m.ease, mid: true });
          else keys[keys.length - 1].ease = m.ease;
          cur = Object.assign({}, cur, m.st);
          keys.push({ t: t0 + m.dur, s: Object.assign({}, cur), ease: 'linear' });
        }
        // after the last move the camera keeps creeping forward, so the frame never freezes
        const last = keys[keys.length - 1];
        const total = Math.max(end, last.t + 1);
        keys.push({ t: total, s: Object.assign({}, cur, { z: cur.z + 6 * (T.drift ?? 2) }), ease: 'linear' });
        // layers within 150 units of the focus stay sharp; beyond that, T.dof px per 500 units
        const depthBlur = (z, st, max = 40) => Math.min(max, T.dof * blurK() * Math.max(0, Math.abs(z - st.focus) - 150) / 500);
        for (const { L, z, max } of layers) {
          const kf = keys.map(k => {
            const s = F / Math.max(80, F + z - k.s.z), sc = s / s0(z);
            return { offset: Math.min(1, k.t / total), easing: k.ease, transform: `translate(${(-k.s.x * s).toFixed(2)}px,${(-k.s.y * s).toFixed(2)}px) scale(${sc.toFixed(4)})`, filter: `blur(${depthBlur(z, k.s, max).toFixed(2)}px)` };
          });
          kf[0].offset = 0;
          // motion blur in the middle of each move (a filter-only keyframe): a whip, not a slide
          const out = [];
          kf.forEach((k, i) => {
            out.push(k);
            const nx = keys[i + 1];
            const pan = nx ? Math.hypot(nx.s.x - keys[i].s.x, nx.s.y - keys[i].s.y) : 0;
            if (nx && pan > 300 && nx.t - keys[i].t > 200 && blurK() > 0) {
              const mid = (depthBlur(z, keys[i].s, max) + depthBlur(z, nx.s, max)) / 2 + 6 * blurK();
              out.push({ offset: Math.min(1, (keys[i].t + nx.t) / 2 / total), easing: 'ease-out', filter: `blur(${mid.toFixed(2)}px)` });
            }
          });
          A(L, out, total, 0, 'linear');
        }
        return total;
      }
    };
    return S;
  };

  /* ---------- your footage inside a scene ---------- */
  // plate(back, front): your footage on layer `back`, your cutout (if you added one) on layer `front`.
  // Put graphics on layers between them to place them behind you. Returns {wrap, cut, has}.
  const media = () => {
    const m = WP.media(), b = H.beat || {};
    const pick = (u, cur) => u ? { url: u, kind: /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(u) ? 'video' : 'image' } : cur;
    return { footage: pick(b.footage, m.footage), matte: pick(b.matte, m.matte) };
  };
  const mediaEl = (parent, f, cls) => {
    if (f && f.kind === 'video') { const v = el('video', cls, parent); v.src = f.url; v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'auto'; v.dataset.start = +(H.beat || {}).footStart || 0; return v }
    if (f) { const i = el('img', cls, parent); i.src = f.url; i.alt = ''; return i }
    return null;
  };
  const plate = (back, front) => {
    const md = media();
    const wrap = el('div', 'wp-plate', back);
    if (!mediaEl(wrap, md.footage, 'wp-pm')) el('div', 'wp-pm wp-standin', wrap);
    const veils = el('div', 'wp-veils', wrap);
    let cut = null;
    if (front && md.matte) { cut = el('div', 'wp-plate wp-cut', front); mediaEl(cut, md.matte, 'wp-pm') }
    return { wrap, veils, cut, has: !!cut, parts: cut ? [wrap, cut] : [wrap] };
  };
  // blur and darken one part of the footage: 'full' | 'left' | 'right' | 'top' | 'bottom'
  const MASK = {
    full: 'none',
    left: 'linear-gradient(90deg,#000 0,#000 44%,transparent 56%)',
    right: 'linear-gradient(270deg,#000 0,#000 44%,transparent 56%)',
    top: 'linear-gradient(180deg,#000 0,#000 40%,transparent 58%)',
    bottom: 'linear-gradient(0deg,#000 0,#000 40%,transparent 58%)'
  };
  const veil = (p, o = {}) => {
    const v = el('div', 'wp-veil', p.veils);
    // o.edge (0..100): where the blur starts, in % of the frame from the blurred side's far edge
    let m = MASK[o.region || 'full'] || 'none';
    if (o.edge != null && /left|right|top|bottom/.test(o.region)) {
      const dir = { left: '90deg', right: '270deg', top: '180deg', bottom: '0deg' }[o.region], e = +o.edge;
      m = `linear-gradient(${dir},#000 0,#000 ${Math.max(0, e - 5)}%,transparent ${Math.min(100, e + 5)}%)`;
    }
    v.style.webkitMaskImage = v.style.maskImage = m;
    const px = (o.blur ?? 24) * blurK(), dark = o.darken ?? .35, at = o.at || 0, dur = o.dur || 600;
    A(v, [{ backdropFilter: 'blur(0px)', background: 'rgba(0,0,0,0)' }, { backdropFilter: `blur(${px}px)`, background: `rgba(0,0,0,${dark})` }], dur, at, 'ease-out');
    if (o.out) A(v, [{ backdropFilter: `blur(${px}px)`, background: `rgba(0,0,0,${dark})` }, { backdropFilter: 'blur(0px)', background: 'rgba(0,0,0,0)' }], o.outDur || 400, o.out, 'ease-in', 'forwards');
    return v;
  };
  // shrink the footage (and your cutout) into a framed card at {x,y,w,h} (stage px), cropped around fx (0..1)
  const toCard = (p, o) => {
    const { x, y, w, h: hh } = o, at = o.at || 0, dur = o.dur || 700, fx = o.fx ?? .5;
    const sc = hh / 1080, cropW = w / sc, side = Math.max(0, 1920 - cropW), l = side * fx, rr = side - l, rad = (o.r ?? 18) / sc;
    const tx = x - l * sc, ty = y;
    p.parts.forEach(e => {
      e.style.transformOrigin = '0 0';
      const tf = `translate(${tx}px,${ty}px) scale(${sc})`, clip = `inset(0px ${rr}px 0px ${l}px round ${rad}px)`;
      e._card = { tf, clip };
      A(e, [{ transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { transform: tf, clipPath: clip }], dur, at, WP.E);
    });
    const fr = el('div', 'wp-cardframe', p.wrap.parentNode);
    Object.assign(fr.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px', borderRadius: (o.r ?? 18) + 'px' });
    A(fr, [{ opacity: 0 }, { opacity: 1 }], 300, at + dur * .7, 'ease-out');
    return fr;
  };
  // push the footage in (scale about a point), for emphasis
  const push = (p, at, to = 1.12, dur = 1200, ox = '50%', oy = '40%') => p.parts.forEach(e => { e.style.transformOrigin = `${ox} ${oy}`; A(e, [{ transform: 'scale(1)' }, { transform: `scale(${to})` }], dur, at, WP.E) });

  /* ---------- visual pieces ---------- */
  // glass tile with a logo (img URL) or the first letter of the name; optional number badge
  const tile = (parent, o = {}) => {
    const t = el('div', 'wp-tile', parent), size = o.size || 200;
    Object.assign(t.style, { left: (o.x - size / 2) + 'px', top: (o.y - size / 2) + 'px', width: size + 'px', height: size + 'px', fontSize: (size * .42) + 'px', padding: (size * .07) + 'px' });
    const face = el('div', 'wp-tile-face', t);
    // a full app icon (square, opaque corners) fills the tile; a logo mark (transparent or wide) sits
    // inside it with room around it, on dark glass. o.fit = 'cover' | 'contain' forces one.
    if (o.img) {
      const i = el('img', '', face); i.alt = o.name || '';
      const fit = f => face.classList.toggle('mark', f === 'contain');
      fit(o.fit || 'contain');
      if (!o.fit) i.onload = () => {
        try {
          const r = i.naturalWidth / i.naturalHeight, c = document.createElement('canvas'); c.width = c.height = 8;
          const x = c.getContext('2d'); x.drawImage(i, 0, 0, 8, 8);
          const a = [[1, 1], [6, 1], [1, 6], [6, 6]].map(([u, v]) => x.getImageData(u, v, 1, 1).data[3]);
          fit(r > .9 && r < 1.1 && Math.min(...a) > 200 ? 'cover' : 'contain');
        } catch (e) { fit('contain') }
      };
      i.src = o.img;
    }
    else el('span', 'wp-tile-l', face, String(o.name || '?').trim().charAt(0).toUpperCase());
    if (o.num != null) el('b', 'wp-tile-n', t, String(o.num));
    return t;
  };
  // a person or object cut out on a transparent PNG
  const cutout = (parent, o = {}) => {
    const c = el('img', 'wp-cutout', parent); c.src = o.img; c.alt = o.name || '';
    Object.assign(c.style, { left: o.x + 'px', top: o.y + 'px', height: (o.h || 520) + 'px' });
    if (o.flip) c.style.transform = 'scaleX(-1)';
    return c;
  };
  // a screenshot in a glass window (img URL); empty = a plain window with lines
  const win = (parent, o = {}) => {
    const w = el('div', 'wp-win', parent);
    Object.assign(w.style, { left: o.x + 'px', top: o.y + 'px', width: o.w + 'px', height: (o.h || o.w * .62) + 'px' });
    const bar = el('div', 'wp-win-bar', w); for (let i = 0; i < 3; i++) el('i', '', bar);
    const body = el('div', 'wp-win-body', w);
    if (o.img) { const i = el('img', '', body); i.src = o.img; i.alt = '' }
    else for (let i = 0; i < 5; i++) { const l = el('i', 'wp-win-line', body); l.style.width = (40 + (i * 37) % 50) + '%' }
    return w;
  };
  // horizontal bars: rows [{name, value, img, hi}], the largest value fills w. Returns the end time.
  const bars = (parent, rows, o = {}) => {
    const box = el('div', 'wp-bars', parent);
    Object.assign(box.style, { left: o.x + 'px', top: o.y + 'px', width: o.w + 'px' });
    const max = Math.max(...rows.map(r => +r.value || 0)) || 1, at = o.at || 0;
    let end = at;
    rows.forEach((r, i) => {
      const row = el('div', 'wp-bar' + (r.hi ? ' hi' : ''), box);
      const head = el('div', 'wp-bar-h', row);
      tile(head, { x: 48, y: 48, size: 96, img: r.img, name: r.name });
      el('span', 'wp-bar-name', head, r.name);
      const track = el('div', 'wp-bar-t', row), fill = el('div', 'wp-bar-f', track);
      const t = at + i * 110;
      H.fadeUp(row, t, 24);
      A(fill, [{ width: '0%' }, { width: (100 * (+r.value || 0) / max).toFixed(1) + '%' }], 600, t + 100, WP.E);
      if (r.label) { const lb = el('span', 'wp-bar-v', fill, r.label); A(lb, [{ opacity: 0 }, { opacity: 1 }], 160, t + 500, 'ease-out') }
      end = t + 700;
    });
    return end;
  };
  // progress ring around a point; frac 0..1
  const ring = (parent, o = {}) => {
    const r = o.r || 60, sv = el('div', 'wp-ring', parent);
    Object.assign(sv.style, { left: (o.x - r - 8) + 'px', top: (o.y - r - 8) + 'px' });
    sv.innerHTML = `<svg width="${2 * r + 16}" height="${2 * r + 16}" aria-hidden="true"><circle cx="${r + 8}" cy="${r + 8}" r="${r}" class="bg"/><circle cx="${r + 8}" cy="${r + 8}" r="${r}" class="fg" pathLength="1" transform="rotate(-90 ${r + 8} ${r + 8})"/></svg>`;
    const fg = sv.querySelector('.fg');
    A(fg, [{ strokeDasharray: '0 1' }, { strokeDasharray: `${o.frac ?? 1} 1` }], o.dur || 900, o.at || 0, WP.E);
    return sv;
  };
  // fly an element in from depth (scale + blur + fade), the default entrance for scene pieces
  const flyIn = (e, at, o = {}) => {
    const b = (o.blur ?? 8) * blurK();
    return A(e, [{ opacity: 0, transform: `translate(${o.dx || 0}px,${o.dy ?? 30}px) scale(${o.from ?? .85})`, filter: `blur(${b}px)` }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], o.dur || 340, at, WP.E);
  };
  // words appear one by one: each fades up a few px out of a light blur. Returns the end time.
  const wordsIn = (e, text, at, gap = 90) => {
    const ws = H.words(e, String(text)), b = 6 * blurK();
    ws.forEach((w, i) => { w.style.display = 'inline-block'; A(w, [{ opacity: 0, transform: 'translateY(10px)', filter: `blur(${b}px)` }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], 220, at + i * gap, WP.E) });
    return at + Math.max(0, ws.length - 1) * gap + 220;
  };
  // slow idle float so pieces never freeze
  const float = (e, at, amp = 10, dur = 4000) => A(e, [{ translate: '0 0' }, { translate: `0 ${-amp}px` }, { translate: '0 0' }], dur, at, 'ease-in-out', 'none').effect.updateTiming({ iterations: Infinity });

  // parse "a | b | c" lines into arrays
  const rows = (text, n) => String(text || '').split('\n').map(s => s.trim()).filter(Boolean).map(l => { const p = l.split('|').map(s => s.trim()); while (p.length < n) p.push(''); return p });

  // when a named moment happens: beat.sync[key] (ms from the beat start, usually the start of a spoken word) or the default
  const at = (key, def) => { const s = (H.beat || {}).sync; return s && s[key] != null && isFinite(+s[key]) ? +s[key] : def };

  Object.assign(H, { at, world, scene, plate, veil, toCard, push, tile, cutout, win, bars, ring, flyIn, wordsIn, float, rows, CAM_E });

  const css = document.createElement('style');
  css.textContent = `
.wp-scene,.wp-layer{position:absolute;left:0;top:0;width:1920px;height:1080px}
.wp-layer{transform-origin:960px 540px;will-change:transform,filter}
.wp-world{position:absolute;left:-1920px;top:-160px;width:5760px;height:1400px;overflow:hidden;background:var(--world)}
.wp-world canvas{position:absolute;left:0;top:0;width:5760px;height:1400px;transform-origin:50% 50%}
.wp-dust{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.6)}
.wp-plate{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden}
.wp-plate .wp-pm{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.wp-cut{overflow:visible}
.wp-veils,.wp-veil{position:absolute;inset:0}
.wp-cardframe{position:absolute;box-shadow:0 0 0 3px var(--accent),0 0 28px 4px color-mix(in srgb,var(--accent) 55%,transparent),0 40px 80px rgba(0,0,0,.5);pointer-events:none}
.wp-tile{position:absolute;border-radius:24%;box-sizing:border-box;background:linear-gradient(150deg,rgba(255,255,255,.34),rgba(255,255,255,.06) 45%,rgba(255,255,255,.14));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.55),inset 0 -10px 24px rgba(0,0,0,.25),0 30px 60px rgba(0,0,0,.45);backdrop-filter:blur(calc(10px * var(--blur)))}
.wp-tile-face{width:100%;height:100%;border-radius:20%;overflow:hidden;display:grid;place-items:center;background:linear-gradient(160deg,color-mix(in srgb,var(--accent) 85%,#fff 15%),color-mix(in srgb,var(--accent) 70%,#000 30%))}
.wp-tile-face img{width:100%;height:100%;object-fit:cover}
.wp-tile-face.mark{background:linear-gradient(160deg,#2a2420,#120f0d)}
.wp-tile-face.mark img{width:72%;height:72%;object-fit:contain}
.wp-tile-l{font:700 1em/1 var(--sans);color:#fff}
.wp-tile-n{position:absolute;left:-6%;top:-6%;min-width:30%;height:30%;border-radius:999px;background:#fff;color:var(--ink);font:700 .34em/1 var(--sans);display:grid;place-items:center;box-shadow:0 6px 14px rgba(0,0,0,.35)}
.wp-cutout{position:absolute;filter:drop-shadow(0 30px 40px rgba(0,0,0,.45))}
.wp-win{position:absolute;border-radius:18px;overflow:hidden;background:rgba(20,16,15,.72);box-shadow:0 0 0 1.5px rgba(255,255,255,.22),0 40px 90px rgba(0,0,0,.55);backdrop-filter:blur(calc(14px * var(--blur)))}
.wp-win-bar{height:38px;display:flex;gap:9px;align-items:center;padding:0 16px;border-bottom:1px solid rgba(255,255,255,.1)}
.wp-win-bar i{width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.28)}
.wp-win-body{position:absolute;left:0;right:0;top:39px;bottom:0;padding:28px;display:flex;flex-direction:column;gap:18px}
.wp-win-body img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.wp-win-line{display:block;height:14px;border-radius:7px;background:rgba(255,255,255,.14)}
.wp-bars{position:absolute;display:flex;flex-direction:column;gap:44px}
.wp-bar{display:grid;grid-template-columns:400px 1fr;align-items:center;gap:30px}
.wp-bar-h{position:relative;height:96px;padding-left:122px;display:flex;align-items:center}
.wp-bar-name{font:600 44px/1.1 var(--sans);color:rgba(255,255,255,.78);white-space:nowrap}
.wp-bar.hi .wp-bar-name{color:#fff}
.wp-bar-t{height:96px;border-radius:22px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.12);overflow:hidden}
.wp-bar-f{position:relative;height:100%;border-radius:22px;background:linear-gradient(90deg,rgba(255,255,255,.22),rgba(255,255,255,.34));display:flex;align-items:center;justify-content:flex-end}
.wp-bar.hi .wp-bar-f{background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 70%,#000 10%),var(--accent));box-shadow:0 0 30px color-mix(in srgb,var(--accent) 50%,transparent)}
.wp-bar-v{font:700 38px/1 var(--sans);color:#fff;padding:0 20px;white-space:nowrap}
.wp-ring{position:absolute}
.wp-ring circle{fill:none;stroke-width:10}
.wp-ring .bg{stroke:rgba(255,255,255,.12)}
.wp-ring .fg{stroke:var(--accent);stroke-linecap:round}
`;
  document.head.appendChild(css);
})();
