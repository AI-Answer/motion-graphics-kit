/* Caption components that sit on the talking head: echo answer, annotation arrow, corner tag,
   subscribe pill and typed comment. Measured against the reference frames (1280x720 x 1.5). */

WP.add({
  id: 'echo', name: 'Echo answer', group: 'footage', over: 'footage',
  use: 'Answers a question you just asked in one or two words. The first word rises with ghost copies trailing it, then the rest of the phrase lands. Right side, beside you.',
  fields: [
    { k: 'word', label: 'First word', def: 'Answer' },
    { k: 'phrase', label: 'Full phrase', def: 'Answer here' }
  ],
  css: `.wp-echo .e{position:absolute;left:1266px;color:var(--onFootage);word-spacing:-.07em}
.wp-echo .m{display:inline-block;clip-path:inset(-40% -15% -16% -15%)}
.wp-echo .wd{display:inline-block;position:relative}
.wp-echo .gh{position:absolute;left:0;top:0;color:var(--accent)}
.wp-echo .mn{display:inline-block;position:relative;text-shadow:-2px 2px 0 var(--accent)}`,
  build(g, d, h) {
    const e = h.el('div', 'wp-kw e', g);
    const word = String(d.word).trim(), phrase = String(d.phrase).trim();
    const rest = phrase.toLowerCase().startsWith(word.toLowerCase()) ? phrase.slice(word.length).trim() : phrase;
    const parts = [word, ...rest.split(/\s+/)].filter(Boolean);
    const IN = [{ transform: 'translateY(125%)' }, { transform: 'translateY(-14%)', offset: .5 }, { transform: 'none' }];
    const OUT = [{ transform: 'none' }, { transform: 'translateY(-10%)', offset: .3 }, { transform: 'translateY(125%)' }];
    const tIn = i => 60 + i * 140;
    const hold = tIn(parts.length - 1) + 420 + 1700;
    parts.forEach((w, i) => {
      if (i) e.appendChild(document.createTextNode(' '));
      const wd = h.el('span', 'wd', h.el('span', 'm', e));
      const layers = [.3, .5, .85].map(o => { const x = h.el('span', 'gh', wd, w); x.style.opacity = o; return x }).reverse();
      layers.unshift(h.el('span', 'mn', wd, w));
      const tOut = hold + (parts.length - 1 - i) * 130;
      layers.forEach((x, j) => {
        h.A(x, IN, 420, tIn(i) + j * 45, 'ease-out');
        h.A(x, OUT, 330, tOut + j * 35, 'ease-in', 'forwards');
        if (j) h.A(x, [{ opacity: x.style.opacity }, { opacity: 0 }], 200, tIn(i) + j * 45 + 380, 'ease-out', 'forwards');
        if (j) h.A(x, [{ opacity: 0 }, { opacity: x.style.opacity }], 60, tOut, 'linear', 'forwards');
      });
      h.sfx('pop', tIn(i));
    });
    h.base(e, 763);
    return hold + parts.length * 130 + 400;
  }
});

WP.add({
  id: 'annotate', name: 'Annotation arrow', group: 'footage', over: 'footage',
  use: 'Labels a person or a thing in the shot with a short hand-drawn arrow. Set X and Y to put the label beside the target.',
  fields: [
    { k: 'label', label: 'Label (one line per row)', def: 'label\non three\nlines', multi: true },
    { k: 'dir', label: 'Arrow', def: 'points left', options: ['points left', 'points right'] },
    { k: 'x', label: 'Label left edge (px, 0 to 1920)', def: '662' },
    { k: 'y', label: 'First line baseline (px, 0 to 1080)', def: '338' }
  ],
  css: `.wp-annotate .a{position:absolute;left:0;top:0}
.wp-annotate .t{position:absolute;left:0;font:400 40px/42px var(--serif);color:var(--onFootage);white-space:nowrap;letter-spacing:-.01em}
.wp-annotate .ln{position:relative}
.wp-annotate .gh{position:absolute;left:0;top:0;color:var(--accent)}
.wp-annotate .mn{position:relative}
.wp-annotate svg{position:absolute;left:0;top:0;overflow:visible}
.wp-annotate path{fill:none;stroke:var(--onFootage);stroke-width:var(--stroke);stroke-linecap:round;stroke-linejoin:round}`,
  build(g, d, h) {
    const x = isFinite(+d.x) ? +d.x : 662, y = isFinite(+d.y) ? +d.y : 338;
    const a = h.el('div', 'a', g); a.style.transform = `translate(${x}px,${y}px)`;
    const t = h.el('div', 't', a);
    const lines = String(d.label).trim().split('\n').map(s => s.trim()).filter(Boolean);
    const right = /right/.test(d.dir);
    // arrow drawn in label space: starts above the first word, curls over and ends on the target side
    const sv = h.el('div', '', a);
    sv.innerHTML = `<svg width="1" height="1" aria-hidden="true"><g${right ? ' transform="translate(100 0) scale(-1 1)"' : ''}>
<path class="c" pathLength="1" d="M50 -53C46 -86 34 -110 6 -114C-12 -116 -28 -111 -41 -104"/>
<path class="hd" pathLength="1" d="M-30 -113L-41 -104L-31 -96"/></g></svg>`;
    const n = lines.length, out = 250 + n * 100 + 2600;
    lines.forEach((s, i) => {
      const ln = h.el('div', 'ln', t), gh = h.el('span', 'gh', ln, s), mn = h.el('span', 'mn', ln, s);
      const ti = i * 100, to = out + (n - 1 - i) * 100;
      h.A(mn, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], 220, ti, 'ease-out');
      h.A(gh, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: .9, transform: 'translateY(22px)', offset: .4 }, { opacity: 0, transform: 'none' }], 330, ti, 'ease-out');
      h.A(mn, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(26px)' }], 200, to, 'ease-in', 'forwards');
      h.A(gh, [{ opacity: 0, transform: 'none' }, { opacity: .9, transform: 'translateY(22px)', offset: .5 }, { opacity: 0, transform: 'translateY(40px)' }], 300, to, 'ease-in', 'forwards');
    });
    const bp = document.createElement('i'); bp.className = 'bp'; t.firstElementChild.prepend(bp); t.style.top = (6 - bp.offsetTop) + 'px';
    const c = h.$('.c', sv), hd = h.$('.hd', sv);
    h.draw(c, 100, 330); h.draw(hd, 400, 110);
    h.hide(c, out - 80, 120); h.hide(hd, out - 80, 120);
    h.sfx('pop', 0);
    return out + n * 100 + 400;
  }
});

WP.add({
  id: 'corner', name: 'Corner tag', group: 'footage', over: 'footage',
  use: 'A quiet chapter tag at the bottom left that stays while a screen recording or B-roll plays.',
  fields: [
    { k: 'text', label: 'Text', def: 'Chapter tag' }
  ],
  css: `.wp-corner .c{position:absolute;left:57px;font:var(--dS) var(--dW) calc(var(--headSize) * .875 * var(--dScale))/1 var(--display);font-stretch:var(--dX);text-transform:var(--dCase);color:var(--accent);white-space:nowrap;letter-spacing:-.04em}`,
  build(g, d, h) {
    const c = h.el('div', 'c', g, String(d.text).trim());
    h.base(c, 1030);
    h.fadeIn(c, 0, 150);
    return 5000;
  }
});

WP.add({
  id: 'subscribe', name: 'Subscribe pill', group: 'footage', over: 'footage',
  use: 'Asks for the subscribe while you say it: your channel handle and a button, a cursor clicks it, then it likes the video and rings the bell.',
  fields: [
    { k: 'handle', label: 'Channel handle', def: 'your.channel' },
    { k: 'btn', label: 'Button text', def: 'Subscribe' },
    { k: 'likes', label: 'Like count', def: '0' },
    { k: 'avatar', label: 'Avatar image URL (empty = initial letter)', def: '' }
  ],
  /* the pill mocks a video site's own UI: white button, dark pills. The filled state uses the style accent. */
  css: `.wp-subscribe .row{position:absolute;left:0;top:846px;width:1920px;height:95px;display:flex;align-items:center;justify-content:center}
.wp-subscribe .id{display:flex;align-items:center}
.wp-subscribe .av{width:90px;height:90px;border-radius:50%;margin-right:33px;flex:none;display:grid;place-items:center;font:500 46px/1 var(--serif);color:var(--ink);text-transform:uppercase;
  background:linear-gradient(145deg,#e9dccb,#b9a892) center/cover /* neutral stand-in photo */}
.wp-subscribe .hn{font:500 38px/1 var(--sans);color:var(--onFootage);white-space:nowrap;letter-spacing:-.02em;margin-right:57px}
.wp-subscribe .bw{position:relative;height:95px;flex:none;display:flex}
.wp-subscribe .btn,.wp-subscribe .lk{position:relative;height:95px;border-radius:48px;overflow:hidden;flex:none}
.wp-subscribe .btn{width:225px}
.wp-subscribe .bg{position:absolute;inset:0}
.wp-subscribe .b1{background:var(--onFootage)}.wp-subscribe .b2{background:var(--accentFill)}
.wp-subscribe .b3,.wp-subscribe .lk{background:color-mix(in srgb,var(--dark) 74%,transparent)}
.wp-subscribe .l1,.wp-subscribe .l2{position:absolute;top:0;height:95px;display:flex;align-items:center;font:500 32px/1 var(--sans);white-space:nowrap;letter-spacing:-.01em}
.wp-subscribe .l1{left:0;width:225px;justify-content:center;color:var(--ink)}
.wp-subscribe .l2{left:88px;color:var(--onFootage)}
.wp-subscribe svg{position:absolute;overflow:visible;fill:none;stroke:var(--onFootage);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.wp-subscribe .bell{left:28px;top:21px;width:52px;height:52px;transform-origin:50% 12%}
.wp-subscribe .chev{right:22px;top:27px;width:44px;height:44px}
.wp-subscribe .lk{width:183px;margin-left:25px}
.wp-subscribe .thumb{left:24px;top:19px;width:54px;height:54px;stroke-width:1.6;fill:var(--onFootage)}
.wp-subscribe .ct{position:absolute;left:84px;top:0;height:95px;display:flex;align-items:center;font:500 35px/1 var(--sans);color:var(--onFootage);white-space:nowrap}
.wp-subscribe .cur{left:0;top:0;width:62px;height:62px;fill:var(--onFootage);stroke:var(--ink);stroke-width:2.2}`,
  build(g, d, h) {
    const row = h.el('div', 'row', g), id = h.el('div', 'id', row);
    const handle = String(d.handle).trim();
    const av = h.el('div', 'av', id);
    if (d.avatar) av.style.backgroundImage = `url("${d.avatar}")`; else av.textContent = (handle.match(/[a-z0-9]/i) || [''])[0];
    h.el('div', 'hn', id, handle);
    const bw = h.el('div', 'bw', row), btn = h.el('div', 'btn', bw);
    const b1 = h.el('div', 'bg b1', btn), b2 = h.el('div', 'bg b2', btn), b3 = h.el('div', 'bg b3', btn);
    const l1 = h.el('div', 'l1', btn, d.btn), l2 = h.el('div', 'l2', btn, d.btn);
    const ic = h.el('div', '', btn);
    ic.innerHTML = `<svg class="bell" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4.5L4 17h16l-2-3.500V9a6 6 0 0 0-6-6z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>
<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>`;
    const lk = h.el('div', 'lk', bw);
    lk.innerHTML = `<svg class="thumb" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.500h3.500V21H3z"/><path d="M8.500 21V10.500L13 3c1.700 0 2.800 1.200 2.800 2.800V9.500h4.400a2 2 0 0 1 2 2.400l-1.400 7.400a2 2 0 0 1-2 1.700z"/></svg>`;
    h.el('div', 'ct', lk, d.likes);
    const cw = h.el('div', '', bw);
    cw.innerHTML = `<svg class="cur" viewBox="0 0 48 48" aria-hidden="true"><path d="M16 5c0-3.300 5.500-3.300 5.500 0v14l9.500 1.800c3.200.6 5.200 3.300 4.700 6.300l-1.800 10.400c-.5 3-3 5-6 5h-8.400c-2.200 0-4.200-1.100-5.400-3L6.900 28.300c-1.700-2.700 1.700-5.500 4.300-3.400L16 28.800z"/></svg>`;
    const bell = h.$('.bell', ic), chev = h.$('.chev', ic), thumb = h.$('.thumb', lk), cur = h.$('.cur', cw);
    const W2 = Math.max(316, l2.offsetWidth + 86 + 82);
    // 1. handle, then the button
    h.fadeUp(id, 0, 30); h.fadeUp(bw, 500, 24); h.sfx('pop', 0); h.sfx('pop', 500);
    // 2. click: filled state with bell and arrow
    const C1 = 1500, C2 = 2350, C3 = 2750, C4 = 4100;
    const w = (from, to, at, dur = 220) => h.A(btn, [{ width: from + 'px' }, { width: to + 'px' }], dur, at, 'cubic-bezier(.3,1.3,.5,1)', 'forwards');
    w(225, W2, C1 + 40);
    h.A(b2, [{ opacity: 0 }, { opacity: 1 }], 120, C1 + 40, 'linear');
    h.A(l1, [{ opacity: 1 }, { opacity: 0 }], 80, C1 + 40, 'linear');
    h.A(b1, [{ opacity: 1 }, { opacity: 0 }], 80, C1 + 160, 'linear', 'forwards');
    [l2, bell, chev].forEach(x => h.A(x, [{ opacity: 0 }, { opacity: 1 }], 140, C1 + 80, 'linear'));
    h.sfx('click', C1);
    // 3. it settles to a dark bell pill and the like pill slides out
    w(W2, 162, C2, 260);
    h.A(b3, [{ opacity: 0 }, { opacity: 1 }], 200, C2, 'linear');
    h.A(b2, [{ opacity: 1 }, { opacity: 0 }], 200, C2, 'linear', 'forwards');
    h.A(l2, [{ opacity: 1 }, { opacity: 0 }], 100, C2, 'linear', 'forwards');
    h.A(lk, [{ width: '0px', marginLeft: '0px', opacity: 0 }, { width: '183px', marginLeft: '25px', opacity: 1 }], 260, C2 + 60, 'cubic-bezier(.3,1.3,.5,1)');
    h.A(thumb, [{ fillOpacity: 0 }, { fillOpacity: 0 }], C3, 0, 'linear', 'both');
    h.A(thumb, [{ fillOpacity: 0, transform: 'scale(1)' }, { fillOpacity: 1, transform: 'scale(1.25) rotate(-12deg)', offset: .5 }, { fillOpacity: 1, transform: 'none' }], 260, C3, 'ease-out', 'forwards');
    thumb.style.transformOrigin = '30% 80%';
    h.sfx('click', C3);
    // 4. bell rings
    h.A(bell, [0, 16, -14, 10, -7, 3, 0].map(r => ({ transform: `rotate(${r}deg)` })), 650, C4, 'ease-in-out');
    h.sfx('click', C4); h.sfx('ding', C4 + 40);
    // cursor: waits to the right, clicks the button, the like, then the bell. Positions are relative to the button's left edge.
    const P = (x, y, s = 1) => `translate(${x}px,${y}px) scale(${s})`;
    const path = [[250, 330, -40], [900, 395, -95], [C1 - 60, 150, 40], [C2 + 60, 150, 40], [C3 - 60, 226, 46], [C3 + 250, 226, 46], [C3 + 700, 330, -50], [C4 - 500, 330, -50], [C4 - 60, 40, 46], [C4 + 900, 40, 46], [C4 + 1400, 150, 190]];
    for (let i = 1; i < path.length; i++) {
      const [t0, x0, y0] = path[i - 1], [t1, x1, y1] = path[i];
      h.A(cur, [{ transform: P(x0, y0) }, { transform: P(x1, y1) }], t1 - t0, t0, 'cubic-bezier(.4,0,.2,1)', i === 1 ? 'both' : 'forwards');
    }
    [C1, C3, C4].forEach(t => h.A(cur, [{ scale: 1 }, { scale: .82 }, { scale: 1 }], 160, t - 60, 'ease-in-out', 'none'));
    cur.style.transformOrigin = '18px 4px';
    h.fadeIn(cur, 250, 200); h.hide(cur, C4 + 1100, 300);
    return C4 + 2000;
  }
});

WP.add({
  id: 'comment', name: 'Typed comment', group: 'footage', over: 'footage',
  use: 'Asks for a comment: an outlined pill types what a viewer would write, then turns into a comment button.',
  fields: [
    { k: 'text', label: 'Comment', def: 'What a viewer would write' },
    { k: 'btn', label: 'Button text', def: 'Comment' }
  ],
  css: `.wp-comment .row{position:absolute;left:0;top:810px;width:1920px;height:118px;display:flex;align-items:center;justify-content:center}
.wp-comment .p{position:relative;min-width:118px;height:118px;padding:0 71px;box-sizing:border-box;border-radius:59px;box-shadow:inset 0 0 0 5px var(--onFootage);display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}
.wp-comment .fl{position:absolute;inset:0;background:var(--onFootage);opacity:0}
.wp-comment .tx{position:relative;font:400 39px/1.2 var(--sans);color:var(--onFootage);white-space:pre;flex:none}
.wp-comment .cr{position:relative;width:3px;height:42px;background:var(--onFootage);flex:none}
.wp-comment .b{position:absolute;left:0;right:0;top:1px;margin:0 auto;min-width:330px;width:max-content;height:116px;padding:0 80px;box-sizing:border-box;border-radius:58px;background:var(--accentFill);display:flex;align-items:center;justify-content:center;font:700 36px/1 var(--sans);color:var(--onFootage);white-space:nowrap;letter-spacing:-.01em}`,
  build(g, d, h) {
    const row = h.el('div', 'row', g), p = h.el('div', 'p', row);
    const tx = h.el('div', 'tx', p), cr = h.el('div', 'cr', p), fl = h.el('div', 'fl', p);
    const b = h.el('div', 'b', row, d.btn);
    const chars = [...String(d.text).trim().replace(/\s+/g, ' ')];
    const T0 = 250, step = Math.min(1000 / (20 * h.T.typeSpeed), (h.T.typeMax || 1e9) / Math.max(1, [...String(d.text).trim()].length)), tEnd = T0 + chars.length * step, M = tEnd + 800;
    // each letter takes its room only when it is typed, so the pill grows with the text
    chars.forEach((c, i) => h.A(h.el('span', 'ch', tx, c), [{ fontSize: '0px' }, { fontSize: '39px' }], 1, T0 + (i + 1) * step, 'steps(1,end)'));
    h.A(p, [{ padding: '0 57px' }, { padding: '0 71px' }], step * 2, T0 + step, 'linear');
    h.A(p, [{ opacity: 0, transform: 'scale(.12)' }, { opacity: 1, transform: 'scale(1.06)', offset: .7 }, { opacity: 1, transform: 'none' }], 300, 0, 'ease-out');
    h.A(cr, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .5 }, { opacity: 0 }], 400, tEnd, 'linear', 'none').effect.updateTiming({ iterations: 2 });
    h.sfx('whoosh', 0); h.sfx('type', T0);
    // it flashes and becomes the button
    h.A(fl, [{ opacity: 0 }, { opacity: .45 }], 110, M - 110, 'ease-in', 'forwards');
    h.A(p, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scaleX(.7)' }], 110, M, 'ease-in', 'forwards');
    h.A(b, [{ opacity: 0, transform: 'scaleX(1.5)' }, { opacity: 1, transform: 'scaleX(1.08)', offset: .4 }, { opacity: 1, transform: 'none' }], 280, M, 'ease-out');
    h.sfx('pop', M);
    return M + 2000;
  }
});
