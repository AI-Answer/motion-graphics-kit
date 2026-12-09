/* Frame graphics: screen focus, camera viewfinder, colour HUD, step header. Measured against the reference frames. */
(function () {
  // timecode that counts up: one rolling digit strip per field, stepped with WAAPI so WP.seek can freeze it.
  // start 'HH:MM:SS:FF'; returns the wrapper span.
  const tc = (h, parent, start, fps, at, dur) => {
    const p = String(start).match(/(\d+):(\d+):(\d+):(\d+)/) || [0, 0, 0, 0, 0];
    const [H, M, S, F] = p.slice(1).map(Number), wrap = h.el('span', 'tc', parent);
    const pad = n => String(n).padStart(2, '0');
    const col = (n, period, frac) => {
      const c = h.el('span', 'tcc', wrap), s = h.el('span', 'tcs', c);
      for (let i = 0; i < n; i++) h.el('span', '', s, pad(i));
      const a = h.A(s, [{ transform: 'translateY(0)' }, { transform: `translateY(${-n * 1.2}em)` }], period, at, `steps(${n})`);
      a.effect.updateTiming({ iterationStart: frac % 1, iterations: Math.ceil(dur / period) + 1 });
    };
    const fs = (F % fps) / fps;
    h.el('span', '', wrap, pad(H) + ':');
    col(60, 3600000, (M + (S + fs) / 60) / 60); h.el('span', '', wrap, ':');
    col(60, 60000, (S + fs) / 60); h.el('span', '', wrap, ':');
    col(fps, 1000, fs);
    return wrap;
  };
  // blink on/off every half period
  const blink = (h, e, at, dur, period = 1000) =>
    h.A(e, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: .1, offset: .5 }, { opacity: .1 }], period, at, 'linear')
      .effect.updateTiming({ iterations: Math.ceil(dur / period) + 1 });
  const media = (h, parent, url, cls) => {
    const v = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);
    const m = h.el(v ? 'video' : 'img', cls, parent);
    m.src = url;
    if (v) { m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = true; m.play().catch(() => {}) } else m.alt = '';
    return m;
  };
  // place a single-line text so its baseline sits at y, in pure CSS: a 1000 px strut sets the baseline,
  // so the position holds even if the web font arrives after build (h.base measures once at build time)
  const bl = (h, e, y) => {
    const s = document.createElement('i'); s.className = 'fbs'; e.prepend(s);
    e.style.top = (y - 1000) + 'px'; e.style.lineHeight = '0';
  };
  const FBS = sel => `${sel} .fbs{display:inline-block;width:0;height:1000px}`;
  const TC_CSS = sel => `${sel} .tc{white-space:nowrap}${sel} .tcc{display:inline-block;height:1.2em;line-height:1.2em;overflow:hidden;vertical-align:top}${sel} .tcs{display:block}${sel} .tcs span{display:block;height:1.2em}`;
  // white pointing hand with a dark outline; fingertip at (12.75, 2) in a 32x32 box
  const HAND = `<svg viewBox="0 0 32 32" width="160" height="160" aria-hidden="true"><path d="M10.5 4.5c0-1.4 1-2.5 2.25-2.5S15 3.1 15 4.5V12c.4-.9 1.2-1.4 2.1-1.4 1.2 0 2.1.9 2.2 2 .4-.6 1.1-1 1.9-1 1.2 0 2.2 1 2.2 2.2v.4c.4-.3.9-.5 1.4-.5 1.2 0 2.2 1 2.2 2.2V22c0 4.4-3.6 8-8 8h-2.4c-2.6 0-5-1.3-6.5-3.4l-4.6-6.6c-.7-1-.5-2.4.5-3.1 1-.7 2.3-.6 3.1.3l2.1 2.4V4.5z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/><path d="M15 12v5.5M19.3 13.4v4.4M23.5 15.4v3.4" stroke="#111" stroke-width="1.2" stroke-linecap="round"/></svg>`;

  WP.add({
    id: 'screen', name: 'Screen focus', group: 'frame', over: 'none',
    use: 'Points at the one button that matters in a screen recording: the shot zooms in on it, a glowing ring marks it and a hand clicks it. Paste a screenshot and give the button position in %, or leave it empty for a stand-in dialog. Dialog text: first line is the address line, the rest are paragraphs.',
    fields: [
      { k: 'img', label: 'Screenshot URL (empty = stand-in dialog)', def: '' },
      { k: 'text', label: 'Dialog text', multi: true, def: 'Dialog title line\nDialog body text. Put the words of the real screen here, or a screenshot in the field above.\nSecond paragraph.' },
      { k: 'btn', label: 'Button', def: 'Continue' },
      { k: 'btn2', label: 'Other button (empty = none)', def: 'Cancel' },
      { k: 'fx', label: 'Focus x % (screenshot)', def: '50' },
      { k: 'fy', label: 'Focus y % (screenshot)', def: '50' },
      { k: 'zoom', label: 'Zoom', def: '2.1' }
    ],
    css: `.wp-screen .sur{position:absolute;inset:0;background:#0b0b0c} /* dark surround of a mocked app, not a style colour */
.wp-screen .cam{position:absolute;left:960px;top:540px;transform-origin:0 0}
.wp-screen .cam img{display:block;width:1920px;height:auto}
.wp-screen .shot{position:relative;width:1920px;height:1080px;overflow:hidden}
/* stand-in app: desktop and window colours belong to the mocked app, not to the style */
.wp-screen .app{position:absolute;inset:0;background:linear-gradient(160deg,#4a5d8c,#1d2740 55%,#2d3d66)}
.wp-screen .win{position:absolute;left:52px;top:44px;width:1816px;height:992px;border-radius:16px;background:#141413;filter:blur(calc(3px * var(--blur,1)));overflow:hidden}
.wp-screen .win i{position:absolute;display:block;border-radius:12px;background:#1f1f1d}
.wp-screen .dim{position:absolute;inset:0;background:rgba(0,0,0,.45)}
.wp-screen .dlg{position:absolute;left:612px;bottom:210px;width:690px;box-sizing:border-box;padding:30px 32px 28px;border-radius:18px;background:#262624;border:1px solid #3b3a37;box-shadow:0 30px 80px rgba(0,0,0,.6);font-family:var(--sans);display:flex;flex-direction:column;gap:20px}
.wp-screen .url{height:50px;line-height:50px;padding:0 18px;border-radius:10px;background:#1e1d1b;border:1px solid #3b3a37;color:#ecebe6;font-size:19px;white-space:nowrap;overflow:hidden}
.wp-screen .pp{margin:0;color:#a8a6a0;font-size:18px;line-height:1.5}
.wp-screen .btns{display:flex;justify-content:flex-end;gap:12px;margin-top:6px}
.wp-screen .b{position:relative;height:42px;line-height:42px;padding:0 18px;border-radius:10px;font-size:17px;font-weight:500;white-space:nowrap}
.wp-screen .b2{background:#31302e;color:#ecebe6;border:1px solid #45443f;box-sizing:border-box}
.wp-screen .b1{background:#faf9f5;color:#1a1918}
.wp-screen .ring{position:absolute;box-sizing:border-box;border:4px solid var(--accent);box-shadow:0 0 22px 4px color-mix(in srgb,var(--accent) 65%,transparent),inset 0 0 12px color-mix(in srgb,var(--accent) 45%,transparent)}
.wp-screen .hand{position:absolute;width:160px;height:160px;transform-origin:40% 6%}
.wp-screen .hand svg{display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}`,
    build(g, d, h) {
      h.el('div', 'sur', g);
      const cam = h.el('div', 'cam', g), z = Math.max(1, +d.zoom || 2.1);
      let fx, fy, tx, ty, rw, rh, rr, btn = null;
      if (d.img) {
        const im = h.el('img', '', cam); im.src = d.img; im.alt = '';
        fx = +d.fx || 0; fy = +d.fy || 0; tx = 960; ty = 540; rw = 260; rh = 96; rr = 18;
      } else {
        const s = h.el('div', 'shot', cam), app = h.el('div', 'app', s), win = h.el('div', 'win', app);
        [[80, 60, 1650, 300], [190, 400, 1440, 64], [190, 490, 680, 120], [950, 490, 680, 120], [190, 640, 680, 120], [950, 640, 680, 120], [190, 790, 680, 120], [950, 790, 680, 120]]
          .forEach(([l, t, w, hh]) => Object.assign(h.el('i', '', win).style, { left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px' }));
        h.el('div', 'dim', s);
        const dl = h.el('div', 'dlg', s), [u = '', ...ps] = String(d.text).split('\n');
        if (u.trim()) h.el('div', 'url', dl, u.trim());
        ps.filter(x => x.trim()).forEach(x => h.el('p', 'pp', dl, x.trim()));
        const bs = h.el('div', 'btns', dl);
        if (d.btn2) h.el('div', 'b b2', bs, d.btn2);
        btn = h.el('div', 'b b1', bs, d.btn || 'Continue');
        // focus = centre of the button, read from layout (stage px, unscaled; the button's offsetParent is the dialog)
        const bx = dl.offsetLeft + btn.offsetLeft + btn.offsetWidth / 2;
        const by = dl.offsetTop + btn.offsetTop + btn.offsetHeight / 2;
        fx = bx / 19.2; fy = by / 10.8; tx = 1128; ty = 625;
      }
      // camera: whole shot centred, then the focus point lands at (tx,ty) scaled by z
      const k0 = { transform: 'translate(-50%,-50%) scale(1)' };
      const k1 = { transform: `translate(calc(${tx - 960}px - ${z * fx}%),calc(${ty - 540}px - ${z * fy}%)) scale(${z})` };
      h.A(cam, [k0, k1], 480, 250, 'cubic-bezier(.65,0,.35,1)');
      h.A(cam, [{ filter: 'blur(0px)' }, { filter: `blur(${5 * (h.T.blur ?? 1)}px)`, offset: .5 }, { filter: 'blur(0px)' }], 480, 250, 'ease-in-out', 'none');
      h.sfx('whoosh', 230);
      // glowing ring around the button
      const ring = h.el('div', 'ring', btn || g);
      if (btn) Object.assign(ring.style, { left: '-5px', top: '-5px', right: '-5px', bottom: '-5px', borderRadius: '14px', borderWidth: '2px', boxShadow: '0 0 10px 2px color-mix(in srgb,var(--accent) 65%,transparent)' });
      else Object.assign(ring.style, { left: tx - rw / 2 + 'px', top: ty - rh / 2 + 'px', width: rw + 'px', height: rh + 'px', borderRadius: rr + 'px' });
      h.A(ring, [{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(.98)', offset: .7 }, { opacity: 1, transform: 'none' }], 300, 1150, 'ease-out');
      h.hide(ring, 2050, 300);
      h.sfx('pop', 1150);
      // hand moves in from the lower right, fingertip just below the button centre, then clicks
      const hand = h.el('div', 'hand', g); hand.innerHTML = HAND;
      const hx = tx - 64, hy = ty + 12; // fingertip (12.75,2)/32 of 160 px lands just below the button centre
      Object.assign(hand.style, { left: hx + 'px', top: hy + 'px' });
      h.A(hand, [{ opacity: 0, transform: 'translate(260px,300px)' }, { opacity: 1, transform: 'translate(0,0)', offset: .3 }, { opacity: 1, transform: 'translate(0,0)' }], 520, 720, 'cubic-bezier(.16,1,.3,1)');
      h.A(hand, [{ transform: 'scale(1)' }, { transform: 'scale(.86)', offset: .4 }, { transform: 'scale(1)' }], 240, 1550, 'ease-out', 'none');
      h.sfx('click', 1600);
      if (btn) h.A(btn, [{ filter: 'brightness(1)' }, { filter: 'brightness(.78)', offset: .4 }, { filter: 'brightness(1)' }], 260, 1560, 'ease-out', 'none');
      else h.A(ring, [{ boxShadow: '0 0 22px 4px var(--accent)' }, { boxShadow: '0 0 44px 14px var(--accent)', offset: .4 }, { boxShadow: '0 0 22px 4px var(--accent)' }], 300, 1560, 'ease-out', 'none');
      return 2800;
    }
  });

  WP.add({
    id: 'viewfinder', name: 'Camera viewfinder', group: 'frame', over: 'footage',
    use: 'Frames a picture as if through a camera: corner brackets, a blinking REC dot and a running timecode. A word before the picture, then the picture rises in with a second word. On the dark page it shows your image (or a flat sun-over-hills stand-in); over footage it frames you.',
    fields: [
      { k: 'w1', label: 'Word before the picture', def: 'Word one.' },
      { k: 'w2', label: 'Word over the picture', def: 'Word two.' },
      { k: 'rec', label: 'Label', def: 'REC' },
      { k: 'tc', label: 'Start timecode', def: '00:00:00:15' },
      { k: 'spec', label: 'Corner note', def: '24 FPS · 16:9' },
      { k: 'img', label: 'Picture URL (empty = flat illustration)', def: '' },
      { k: 'bg', label: 'Background', def: 'Dark page', options: ['Dark page', 'Footage'] }
    ],
    css: `.wp-viewfinder .pg{position:absolute;inset:0;background:radial-gradient(ellipse 60% 55% at 50% 50%,color-mix(in srgb,var(--paper) 3%,var(--dark)),var(--dark) 70%,color-mix(in srgb,#000 30%,var(--dark)))}
.wp-viewfinder .pic{position:absolute;left:258px;top:144px;width:1404px;height:791px;overflow:hidden}
.wp-viewfinder .pic img,.wp-viewfinder .pic video{width:100%;height:100%;object-fit:cover;display:block}
.wp-viewfinder .ill{position:absolute;left:0;top:0;width:1404px;height:791px}
.wp-viewfinder .ln{position:absolute;left:258px;top:539px;width:1404px;height:3px;background:color-mix(in srgb,var(--onFootage) 85%,transparent)}
.wp-viewfinder .brk{position:absolute;width:124px;height:124px;border:0 solid var(--onFootage)}
.wp-viewfinder .tl{left:258px;top:144px;border-width:4px 0 0 4px}.wp-viewfinder .tr{left:1538px;top:144px;border-width:4px 4px 0 0}
.wp-viewfinder .bl{left:258px;top:811px;border-width:0 0 4px 4px}.wp-viewfinder .br{left:1538px;top:811px;border-width:0 4px 4px 0}
.wp-viewfinder .lab{position:absolute;font:400 21px/1.2 var(--mono);letter-spacing:.12em;color:color-mix(in srgb,var(--onFootage) 80%,transparent);white-space:nowrap}
.wp-viewfinder .rec{left:340px}.wp-viewfinder .tcl{right:312px;color:color-mix(in srgb,var(--onFootage) 70%,transparent)}.wp-viewfinder .spec{left:310px}
.wp-viewfinder .dot{position:absolute;left:310px;top:197px;width:15px;height:15px;border-radius:50%;background:var(--accent)}
.wp-viewfinder .cr{position:absolute;left:944px;top:524px;width:32px;height:32px}
.wp-viewfinder .cr::before,.wp-viewfinder .cr::after{content:"";position:absolute;background:color-mix(in srgb,var(--onFootage) 85%,transparent)}
.wp-viewfinder .cr::before{left:15px;top:0;width:2px;height:32px}.wp-viewfinder .cr::after{left:0;top:15px;width:32px;height:2px}
.wp-viewfinder .wd{position:absolute;font:var(--dS) var(--dW) calc(147px * var(--dScale))/1 var(--display);font-stretch:var(--dX);text-transform:var(--dCase);color:var(--onFootage);letter-spacing:-.03em;white-space:nowrap}
.wp-viewfinder .w1{left:0;width:1920px;text-align:center}.wp-viewfinder .w2{left:338px}
${TC_CSS('.wp-viewfinder')}${FBS('.wp-viewfinder')}`,
    build(g, d, h) {
      const dark = d.bg !== 'Footage', OUT = 3000, END = 3800;
      let pic = null;
      if (dark) {
        h.el('div', 'pg', g);
        pic = h.el('div', 'pic', g);
        if (d.img) {
          const m = media(h, pic, d.img, '');
          h.A(m, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], 700, 850, 'ease-out');
        } else {
          // flat sun over four hills in style tones: dark page mixed toward cream, sun in the accent
          // hill outlines measured on the reference (picture px), smoothed with Catmull-Rom curves
          const cr = pts => pts.map((q, i) => {
            if (!i) return `M${q[0]} ${q[1]}`;
            const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = pts[i + 1] || q;
            return `C${(b[0] + (q[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (q[1] - a[1]) / 6).toFixed(1)} ${(q[0] - (c[0] - b[0]) / 6).toFixed(1)} ${(q[1] - (c[1] - b[1]) / 6).toFixed(1)} ${q[0]} ${q[1]}`;
          }).join('') + 'V791H0Z';
          const L = (pts, c, y0) => `<g class="hl" data-y="${y0}"><path d="${cr(pts)}" fill="color-mix(in srgb,var(--cream) ${c}%,var(--dark))"/></g>`;
          pic.innerHTML = `<svg class="ill" viewBox="0 0 1404 791" aria-hidden="true">
${L([[0, 453], [582, 366], [882, 381], [1092, 358], [1404, 384]], 11, 460)}
<circle class="sun" cx="975" cy="411" r="100" fill="var(--accent)"/>
${L([[0, 543], [612, 476], [942, 506], [1242, 483], [1404, 491]], 29, 360)}
${L([[0, 633], [642, 591], [1092, 621], [1242, 603], [1404, 606]], 57, 250)}
${L([[0, 723], [792, 704], [1404, 726]], 86, 140)}</svg>`;
          const sun = h.$('.sun', pic);
          sun.style.transformBox = 'fill-box'; sun.style.transformOrigin = 'center';
          h.A(sun, [{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1.06', offset: .7 }, { opacity: 1, scale: '1' }], 220, 800, 'ease-out');
          h.A(sun, [{ translate: '0px 267px' }, { translate: '0px 0px' }], 900, 1000, 'cubic-bezier(.3,.6,.3,1)');
          h.$$('.hl', pic).forEach((l, i) => h.A(l, [{ transform: `translateY(${l.dataset.y}px)` }, { transform: 'none' }], 380, 900 + i * 170, 'cubic-bezier(.2,.8,.3,1)'));
        }
        // exit: the picture closes from top and bottom into a line
        h.A(pic, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(49.8% 0 49.8% 0)' }], 420, OUT + 80, 'cubic-bezier(.5,0,.75,0)');
        const ln = h.el('div', 'ln', g); h.show(ln, OUT + 480); h.hide(ln, OUT + 650, 150);
      }
      ['tl', 'tr', 'bl', 'br'].forEach(c => h.hide(h.el('div', 'brk ' + c, g), OUT + 460, 60));
      const dot = h.el('div', 'dot', g), rec = h.el('div', 'lab rec', g, d.rec);
      const tcl = h.el('div', 'lab tcl', g); tc(h, tcl, d.tc, 24, 0, END);
      const spec = h.el('div', 'lab spec', g, d.spec);
      h.base(rec, 213); h.base(tcl, 213); h.base(spec, 887);
      blink(h, dot, 0, END);
      [dot, rec, tcl].forEach(e => h.hide(e, OUT, 60)); h.hide(spec, 800, 120);
      h.sfx('whoosh', 0);
      if (d.w1) {
        const w1 = h.el('div', 'wd w1', g, d.w1); bl(h, w1, 597);
        h.A(w1, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: `blur(${6 * (h.T.blur ?? 1)}px)` }], 260, 420, 'ease-in', 'forwards');
      }
      const cr = h.el('div', 'cr', g); h.A(cr, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], 380, 450, 'linear');
      h.sfx('pop', 800);
      if (d.w2) {
        const w2 = h.el('div', 'wd w2', g, d.w2); bl(h, w2, 417);
        h.A(w2, [{ opacity: 0, filter: `blur(${4 * (h.T.blur ?? 1)}px)` }, { opacity: 1, filter: 'blur(0px)' }], 300, 1550, 'ease-out');
        h.hide(w2, OUT, 60);
      }
      h.sfx('whoosh', OUT + 60);
      return END;
    }
  });

  // morph shapes: every outline sampled at the same N angles so clip-path polygons interpolate
  const N = 64, R = 128;
  const poly = f => 'polygon(' + Array.from({ length: N }, (_, k) => {
    const t = 2 * Math.PI * k / N - Math.PI / 2, r = f(t) * R;
    return `${(150 + r * Math.cos(t)).toFixed(1)}px ${(150 + r * Math.sin(t)).toFixed(1)}px`;
  }).join(',') + ')';
  const ngon = (n, t0, s = 1) => t => { const a = 2 * Math.PI / n, u = ((t - t0) % a + a) % a; return s * Math.cos(Math.PI / n) / Math.cos(u - Math.PI / n) };
  const sup = (p, a, b, rot = 0) => t => { const c = Math.abs(Math.cos(t - rot) / a), s = Math.abs(Math.sin(t - rot) / b); return Math.pow(Math.pow(c, p) + Math.pow(s, p), -1 / p) };
  const SHAPES = [
    ['CIRCLE', () => 1], ['TRIANGLE', ngon(3, -Math.PI / 2, 1.15)], ['PLAY', ngon(3, 0, 1.15)],
    ['SPARKLE', sup(.62, 1.1, 1.1)], ['DASH', sup(4, 1.15, .24, -Math.PI / 3)], ['SQUARE', sup(4.5, .85, .85)]
  ].map(([n, f]) => [n, poly(f)]);

  WP.add({
    id: 'hud', name: 'Colour HUD', group: 'frame', over: 'none',
    use: 'A loud motion-reel beat on a full colour field: thin corner marks, tiny mono labels, a progress line, a glowing shape that morphs while dots orbit it, and you in a tilted inset card. Labels: one per line, top left, top right, bottom left, bottom right; a timecode in a label counts up.',
    fields: [
      { k: 'c', label: 'Field colour (outside the style on purpose)', def: '#3F42F2' },
      { k: 'labels', label: 'Corner labels', multi: true, def: 'TOP LEFT      TOP RIGHT\nCHAPTER LABEL\n● REC   00:00:00:00   60 FPS\nBOTTOM LINE' },
      { k: 'img', label: 'Inset image or video URL (empty = stand-in)', def: '' }
    ],
    css: `.wp-hud .fld{position:absolute;inset:0}
.wp-hud .cm{position:absolute;width:21px;height:21px;border:0 solid rgba(255,255,255,.8)}
.wp-hud .c1{left:33px;top:33px;border-width:2px 0 0 2px}.wp-hud .c2{right:33px;top:33px;border-width:2px 2px 0 0}
.wp-hud .c3{left:33px;bottom:33px;border-width:0 0 2px 2px}.wp-hud .c4{right:33px;bottom:33px;border-width:0 2px 2px 0}
.wp-hud .lb{position:absolute;font:500 16px/1.2 var(--mono);letter-spacing:.16em;color:rgba(255,255,255,.78);white-space:pre;text-transform:uppercase}
.wp-hud .l1{left:72px}.wp-hud .l3{left:72px}.wp-hud .l2,.wp-hud .l4{right:72px;text-align:right}
.wp-hud .ml{left:220px}.wp-hud .mr{left:1400px;text-transform:none}.wp-hud .ms{position:absolute;left:0;top:0;white-space:pre}
.wp-hud .trk{position:absolute;left:72px;top:1037px;width:1776px;height:2px;background:rgba(255,255,255,.22)}
.wp-hud .bar{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(255,255,255,.85);transform-origin:left}
.wp-hud .halo{position:absolute;left:660px;top:226px;width:600px;height:600px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.28),rgba(255,255,255,0))}
.wp-hud .ring{position:absolute;left:960px;top:526px;width:0;height:0}
.wp-hud .dt{position:absolute;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:15px solid #fff;margin:-8px 0 0 -9px}
.wp-hud .glow{position:absolute;left:810px;top:376px;width:300px;height:300px;filter:drop-shadow(0 0 10px rgba(255,255,255,.95)) drop-shadow(0 0 34px rgba(255,255,255,.6))}
.wp-hud .shp{position:absolute;inset:0;background:#fff}
.wp-hud .ins{position:absolute;left:1406px;top:692px;width:352px;height:308px;border-radius:24px;overflow:hidden;transform:rotate(7deg);border:2px solid rgba(0,0,0,.35);box-shadow:0 22px 44px rgba(0,0,0,.35);background:#201c1a}
.wp-hud .ins img,.wp-hud .ins video{width:100%;height:100%;object-fit:cover;display:block}
.wp-hud .ins .wp-standin{position:absolute;left:50%;top:50%;width:1920px;height:1080px;margin:-540px 0 0 -960px;transform:scale(.3)}
${TC_CSS('.wp-hud')}`,
    build(g, d, h) {
      const c = /^#[0-9a-f]{3,8}$/i.test(String(d.c).trim()) ? String(d.c).trim() : '#3F42F2', END = 4200;
      h.el('div', 'fld', g).style.background = `radial-gradient(ellipse 65% 70% at 50% 48%,color-mix(in srgb,#fff 12%,${c}),${c} 55%,color-mix(in srgb,#000 14%,${c}))`;
      ['c1', 'c2', 'c3', 'c4'].forEach(k => h.el('div', 'cm ' + k, g));
      const ls = String(d.labels).split('\n');
      [[1, 60], [2, 60], [3, 1025], [4, 1025]].forEach(([i, y]) => {
        const t = (ls[i - 1] || '').replace(/\s+$/, ''), e = h.el('div', 'lb l' + i, g);
        const m = t.match(/\d+:\d+:\d+:\d+/);
        if (m) {
          const fps = +((t.match(/(\d+)\s*FPS/i) || [])[1]) || 24;
          e.appendChild(document.createTextNode(t.slice(0, m.index)));
          tc(h, e, m[0], Math.min(120, fps), 0, END);
          e.appendChild(document.createTextNode(t.slice(m.index + m[0].length)));
        } else e.textContent = t;
        h.base(e, y);
      });
      const tr = h.el('div', 'trk', g), bar = h.el('div', 'bar', tr);
      h.A(bar, [{ transform: 'scaleX(.12)' }, { transform: 'scaleX(.88)' }], END, 0, 'linear');
      h.el('div', 'halo', g);
      // dots on a ring, mixed white and deep field tone, the ring turning slowly
      const ring = h.el('div', 'ring', g), r = h.rng(21);
      for (let i = 0; i < 20; i++) {
        const a = i / 20 * Math.PI * 2 + (r() - .5) * .2, rad = 330 + (r() - .5) * 50, dt = h.el('div', 'dt', ring);
        dt.style.left = (Math.cos(a) * rad).toFixed(1) + 'px'; dt.style.top = (Math.sin(a) * rad).toFixed(1) + 'px';
        dt.style.transform = `rotate(${Math.round(r() * 360)}deg) scale(${(.7 + r() * .5).toFixed(2)})`;
        if (r() < .3) dt.style.borderBottomColor = `color-mix(in srgb,#000 55%,${c})`;
        h.fadeIn(dt, 40 + i * 12, 160);
      }
      h.A(ring, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(50deg)' }], END, 0, 'linear');
      const gl = h.el('div', 'glow', g), sh = h.el('div', 'shp', gl);
      h.scaleIn(gl, 0, .6, 300);
      const kf = [], STEP = 640, MORPH = 300;
      SHAPES.forEach(([, p], i) => {
        if (i) kf.push({ clipPath: SHAPES[i - 1][1], offset: (i * STEP - MORPH) / END, easing: 'ease-in-out' });
        kf.push({ clipPath: p, offset: i ? i * STEP / END : 0 });
      });
      kf.push({ clipPath: SHAPES[SHAPES.length - 1][1], offset: 1 });
      h.A(sh, kf, END, 0, 'linear');
      h.A(sh, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(40deg)' }], END, 0, 'linear');
      // middle labels follow the morph
      const ml = h.el('div', 'lb ml', g), mr = h.el('div', 'lb mr', g);
      SHAPES.slice(0, -1).forEach(([n], i) => {
        const a = h.el('span', 'ms', ml, `MORPH · ${n} → ${SHAPES[i + 1][0]}`), b = h.el('span', 'ms', mr, `t ${(i / 5).toFixed(2)} · ROT ${(i * 8.4).toFixed(1)}°`);
        [a, b].forEach(e => { if (i) h.show(e, i * STEP); if (i < SHAPES.length - 2) h.hide(e, (i + 1) * STEP, 1) });
      });
      h.base(ml, 548); h.base(mr, 548);
      const ins = h.el('div', 'ins', g);
      if (d.img) media(h, ins, d.img, ''); else h.el('div', 'wp-standin', ins);
      h.A(ins, [{ opacity: 0, transform: 'rotate(12deg) scale(.9)' }, { opacity: 1, transform: 'rotate(7deg)' }], 320, 60, 'cubic-bezier(.16,1,.3,1)');
      h.sfx('whoosh', 0);
      SHAPES.slice(1).forEach((_, i) => h.sfx('pop', (i + 1) * STEP - MORPH / 2));
      return END;
    }
  });

  WP.add({
    id: 'step', name: 'Step header', group: 'frame', over: 'footage',
    use: 'Opens a numbered step of a demo: "Step #1" in large italic, a logo chip and a label chip (for example the model you use), and a prompt bar that types the prompt. On a cream page, or over light top-down footage.',
    fields: [
      { k: 't', label: 'Step', def: 'Step #1' },
      { k: 'chip', label: 'Label chip', def: 'Chip' },
      { k: 'p', label: 'Prompt', def: 'the prompt you typed' },
      { k: 'logo', label: 'Logo URL (empty = burst shape)', def: '' },
      { k: 'bg', label: 'Background', def: 'Cream page', options: ['Cream page', 'Footage'] }
    ],
    css: `.wp-step .pg{position:absolute;inset:0;background:var(--cream)}
${FBS('.wp-step')}.wp-step .st .mk{line-height:1}
.wp-step .st{position:absolute;left:153px;font:var(--dS) var(--dW) calc(136px * var(--dScale))/1 var(--display);font-stretch:var(--dX);text-transform:var(--dCase);color:var(--ink);letter-spacing:-.04em;word-spacing:-.08em;white-space:nowrap}
.wp-step .lg{position:absolute;left:627px;top:130px;width:193px;height:180px;background:color-mix(in srgb,var(--accent) 18%,var(--card));box-shadow:0 6px 16px rgba(60,30,10,.12);display:flex;align-items:center;justify-content:center;overflow:hidden}
.wp-step .lg img{max-width:150px;max-height:140px;display:block}
.wp-step .ch{position:absolute;left:820px;top:135px;height:165px;box-sizing:border-box;padding:33px 28px 0 29px;background:color-mix(in srgb,var(--accentFill) 62%,var(--card));box-shadow:0 6px 16px rgba(60,30,10,.12)}
.wp-step .ci{height:106px;box-sizing:border-box;padding:0 14px 0 6px;background:color-mix(in srgb,var(--accent) 12%,var(--card));transform:rotate(-.8deg);font:500 80px/106px var(--sans);color:var(--ink);white-space:nowrap;letter-spacing:.005em}
.wp-step .bar{position:absolute;left:333px;top:360px;width:1235px;height:86px;background:color-mix(in srgb,var(--accent) 12%,var(--card));box-shadow:0 8px 18px rgba(60,30,10,.14)}
.wp-step .pt{position:absolute;left:40px;top:0;height:86px;line-height:86px;font:400 44px/86px var(--sans);color:var(--ink);white-space:pre}
.wp-step .pt .k{display:inline-block;white-space:pre;background:color-mix(in srgb,var(--accent) 62%,var(--card));line-height:62px}
.wp-step .pt .k{position:relative}
.wp-step .cur{position:absolute;left:-8px;top:5px;width:17px;height:52px}
.wp-step .cur0{left:32px;top:17px}
.wp-step .cur::before{content:"";position:absolute;left:7px;top:0;width:3px;height:52px;background:var(--ink)}
.wp-step .cur::after{content:"";position:absolute;left:0;top:0;width:17px;height:52px;border-top:3px solid var(--ink);border-bottom:3px solid var(--ink);box-sizing:border-box;clip-path:polygon(0 0,100% 0,100% 6px,0 6px,0 calc(100% - 6px),100% calc(100% - 6px),100% 100%,0 100%)}
.wp-step .ic{position:absolute;right:26px;top:28px;color:var(--muted)}`,
    build(g, d, h) {
      if (d.bg !== 'Footage') h.el('div', 'pg', g);
      const st = h.el('div', 'st', g);
      h.mrise(st, d.t, 60, 110); bl(h, st, 272);
      const lg = h.el('div', 'lg', g);
      if (d.logo) { const i = h.el('img', '', lg); i.src = d.logo; i.alt = '' }
      else lg.innerHTML = `<svg width="170" height="170" viewBox="-85 -85 170 170" aria-hidden="true"><g stroke="var(--accent)" stroke-width="15" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => {
        const a = i * Math.PI / 6 + .12, r1 = 14, r2 = i % 2 ? 66 : 78;
        return `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}"/>`;
      }).join('')}</g></svg>`;
      const ch = h.el('div', 'ch', g), ci = h.el('div', 'ci', ch, d.chip);
      if (!d.chip) ch.style.display = 'none';
      h.scaleIn(lg, 0, .92, 260); h.scaleIn(ch, 60, .92, 260);
      const bar = h.el('div', 'bar', g);
      bar.insertAdjacentHTML('beforeend', `<svg class="ic" width="62" height="30" viewBox="0 0 62 30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="9" height="16" rx="4.5" fill="currentColor"/><path d="M3 15a7.5 7.5 0 0 0 15 0M10.5 23v4"/><path d="M36 9V6h4M58 9V6h-4M36 21v3h4M58 21v3h-4"/><circle cx="47" cy="15" r="5"/></svg>`);
      h.fadeIn(bar, 0, 160);
      // prompt typed letter by letter; each letter carries the highlight, the I-beam steps to the end of the text
      // each letter holds its own I-beam at its right edge; only the newest one shows (no layout measuring)
      const pt = h.el('div', 'pt', bar), txt = String(d.p), cps = 11 * h.T.typeSpeed, t0 = 450;
      const at = i => t0 + i * 1000 / cps, tEnd = at(txt.length);
      const off = (e, t) => h.A(e, [{ visibility: 'visible' }, { visibility: 'hidden' }], 1, t, 'linear', 'forwards');
      let cur = h.el('div', 'cur cur0', bar);
      [...txt].forEach((c, i) => {
        const k = h.el('span', 'k', pt, c); h.show(k, at(i));
        off(cur, at(i)); cur = h.el('div', 'cur', k); cur.style.left = 'calc(100% - 8px)'; h.show(cur, at(i));
      });
      const END = tEnd + 1300;
      blink(h, cur, tEnd + 100, END - tEnd, 900);
      for (let t = t0; t < tEnd; t += 380) h.sfx('type', t);
      return END;
    }
  });
})();
