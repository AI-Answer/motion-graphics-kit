/* Camera grammar and demo showcase. */

WP.add({
  id: 'camera', name: 'Punch-in cut', group: 'frame', over: 'footage',
  use: 'How the camera moves in this style: shots hold still, and emphasis comes from a hard cut to a closer framing and back, every 4 to 8 seconds. Grain and a soft vignette sit on all footage. Set the strength under Camera, look and sound.',
  fields: [
    { k: 'in', label: 'Cut in at (ms)', def: '1500' },
    { k: 'out', label: 'Cut back at (ms, empty = stay close)', def: '4500' }
  ],
  build(g, d, h) {
    const f = g.parentElement.querySelector('.wp-foot');
    if (!f) return 6000;
    const p = h.T.punchIn, a = +d.in || 0, b = d.out === '' ? null : +d.out;
    f.style.transformOrigin = '50% 30%';
    const kf = [{ transform: 'scale(1)', offset: 0 }, { transform: `scale(${p})`, offset: a / 6000 }];
    if (b != null && b > a) kf.push({ transform: 'scale(1)', offset: Math.min(1, b / 6000) });
    kf.push({ transform: kf[kf.length - 1].transform, offset: 1 });
    h.A(f, kf.map(k => Object.assign(k, { easing: 'steps(1,start)' })), 6000, 0, 'linear');
    return 6000;
  }
});

WP.add({
  id: 'showcase', name: 'Demo showcase', group: 'frame', over: 'none',
  use: 'Shows a result you made (a render, a version, a screen) big on a light page with a short title above, and your face in a circle on the corner so you keep talking over it.',
  fields: [
    { k: 't', label: 'Title', def: 'Result title' },
    { k: 'media', label: 'Media URL (image or video; empty = stand-in)', def: '' },
    { k: 'face', label: 'Your face: show the circle', def: 'yes', options: ['yes', 'no'] }
  ],
  css: `.wp-showcase .pg{position:absolute;inset:0;background:#FCFCFC} /* app-like light page, a touch cooler than the style's paper */
.wp-showcase .t{position:absolute;left:0;width:1920px;text-align:center;font:400 38px/1 var(--serif);color:var(--ink);white-space:nowrap}
.wp-showcase .m{position:absolute;left:153px;top:108px;width:1613px;height:910px;border-radius:calc(var(--radius) * 1.5);overflow:hidden;background:linear-gradient(115deg,#f2a7c4 0 30%,#b7c3ee 30% 55%,#7d5bd0 55% 75%,#2f5fe0 75%)} /* stand-in collage colours */
.wp-showcase .m img,.wp-showcase .m video{width:100%;height:100%;object-fit:cover;display:block}
.wp-showcase .face{position:absolute;left:1520px;top:702px;width:320px;height:320px;border-radius:50%;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.wp-showcase .face .wp-foot{transform:scale(.48);transform-origin:0 0;left:-301px;top:-80px}`,
  build(g, d, h) {
    h.el('div', 'pg', g);
    const t = h.el('div', 't', g); h.type(t, d.t, 0, 40); h.base(t, 75);
    const m = h.el('div', 'm', g);
    if (d.media) { const v = /\.(mp4|webm|mov)(\?|$)/i.test(d.media); const e = h.el(v ? 'video' : 'img', '', m); e.src = d.media; if (v) { e.muted = true; e.loop = true; e.autoplay = true; e.playsInline = true } else e.alt = '' }
    h.scaleIn(m, 150, .96, 400); h.sfx('whoosh', 150);
    if (d.face === 'yes') {
      const f = h.el('div', 'face', g), ft = h.el('div', 'wp-foot wp-standin', f);
      h.scaleIn(f, 600, .6, 360); h.sfx('pop', 600);
    }
    return 4000;
  }
});
