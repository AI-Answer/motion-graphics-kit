/* The first six warm paper graphics, measured against the reference frames. */

WP.add({
  id: 'keyword', name: 'Keyword caption', group: 'footage', over: 'footage',
  use: 'Names the idea you are saying in one or two words, with the rest of the sentence as a quiet line under it. Lower left, beside you.',
  fields: [
    { k: 'k', label: 'Keyword', def: 'Keyword' },
    { k: 's', label: 'Line', def: 'the rest of the sentence, quieter', multi: true }
  ],
  css: `.wp-keyword .k{position:absolute;left:119px}
.wp-keyword .s{position:absolute;left:119px;width:500px;line-height:48px}`,
  build(g, d, h) {
    const k = h.el('div', 'wp-kw k', g), s = h.el('div', 'wp-line s', g);
    // both words land within a frame or two; the line starts typing once the keyword has landed
    h.sfx('pop', 80); const landed = h.pop(k, d.k, 80); h.base(k, 599);
    const end = h.type(s, d.s, landed - 80, 17); h.base(s, 661);
    return end + 1500;
  }
});

WP.add({
  id: 'stat', name: 'Stat caption', group: 'footage', over: 'footage',
  use: 'Lands one number from what you say, with a short word above and the meaning below.',
  fields: [
    { k: 'a', label: 'Above', def: 'word above' },
    { k: 'n', label: 'Number', def: '00%' },
    { k: 'b', label: 'Below', def: 'what the number means' }
  ],
  css: `.wp-stat .a,.wp-stat .b{position:absolute;left:222px;line-height:48px;white-space:nowrap}
.wp-stat .n{position:absolute;left:220px;font-size:calc(var(--keywordSize) * .94)}`,
  build(g, d, h) {
    const a = h.el('div', 'wp-line a', g), n = h.el('div', 'wp-kw n', g), b = h.el('div', 'wp-line b', g);
    // the word above types while the number rises out of its baseline mask, fast; the line below follows
    h.type(a, d.a, 0, 25); h.base(a, 609);
    h.sfx('pop', 40); h.mrise(n, d.n, 40, 0, 180); h.base(n, 727);
    const end = h.type(b, d.b, 200, 17); h.base(b, 785);
    return end + 1500;
  }
});

WP.add({
  id: 'title', name: 'Chapter title card', group: 'card', over: 'none',
  use: 'Opens a chapter full screen. The title types on while the background hard-cuts through textures every half second, and the text colour changes with each one. Question style for a big question (backgrounds cut). Keyword style for a two-word name with a promise line, on one held background.',
  fields: [
    { k: 't', label: 'Title', def: 'Chapter question\non two lines?', multi: true },
    { k: 's', label: 'Line under (keyword style only)', def: 'Promise line' },
    { k: 'mode', label: 'Style', def: 'question', options: ['question', 'keyword'] },
    { k: 'bgs', label: 'Your backgrounds: one per line, "image URL | text colour" (empty = built textures)', def: '', multi: true },
    { k: 'cut', label: 'Background cut every (ms)', def: '550' }
  ],
  css: `.wp-title .bgi{position:absolute;inset:0;background-size:cover;background-position:center;visibility:hidden}
.wp-title .bgi canvas{position:absolute;inset:0;width:1920px;height:1080px}
.wp-title .q{position:absolute;left:0;width:1920px;text-align:center;font:var(--dS) var(--dW) calc(var(--headSize) * 1.21 * var(--dScale))/1.13 var(--display);font-stretch:var(--dX);text-transform:var(--dCase);letter-spacing:var(--dTrack);word-spacing:var(--dWord)}
.wp-title .t{position:absolute;left:0;width:1924px;text-align:center}
.wp-title .s{position:absolute;left:0;width:1924px;text-align:center;line-height:48px;white-space:nowrap}`,
  build(g, d, h) {
    // built textures: [paint(canvas ctx), text colour]. Colours belong to each texture, not to the style.
    const R = h.rng(4), N = h.noise2(8);
    // Built textures use print craft (grain, halftone, torn paper, riso ink), not imitations of photos.
    // For photographic backgrounds, put your own images in the field above.
    const grain = (x, a = 22) => { const im = x.getImageData(0, 0, 1920, 1080), p = im.data; for (let i = 0; i < p.length; i += 4) { const v = (R() - .5) * a; p[i] += v; p[i + 1] += v; p[i + 2] += v } x.putImageData(im, 0, 0) };
    const tear = (y0, amp, seed) => { const pts = []; for (let X = 0; X <= 1920; X += 6) pts.push([X, y0 + (N(X / 144, seed) - .5) * amp + (R() - .5) * 5]); return pts };
    const below = (x, pts) => { x.beginPath(); x.moveTo(0, 1080); pts.forEach(([X, Y]) => x.lineTo(X, Y)); x.lineTo(1920, 1080); x.closePath() };
    const fibre = (x, pts) => { x.save(); x.strokeStyle = 'rgba(255,253,248,.95)'; x.lineWidth = 5; x.beginPath(); pts.forEach(([X, Y], i) => x[i ? 'lineTo' : 'moveTo'](X, Y - 2)); x.stroke(); x.restore() };
    const TEX = [
      // dusk horizon
      [x => { const gr = x.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#2c4a66'); gr.addColorStop(.3, '#6f93a8'); gr.addColorStop(.47, '#e7a35a'); gr.addColorStop(.55, '#e2531c'); gr.addColorStop(.6, '#1d1411'); gr.addColorStop(1, '#0d0a09'); x.fillStyle = gr; x.fillRect(0, 0, 1920, 1080); grain(x, 26) }, '#7B1D4C'],
      // halftone sun rising on dark
      [x => {
        x.fillStyle = '#13100e'; x.fillRect(0, 0, 1920, 1080);
        const cx = 960, cy = 1580, rad = 1000;
        for (let gy = 0, row = 0; gy < 1100; gy += 15, row++) for (let gx = (row % 2) * 7.5; gx < 1930; gx += 15) {
          const dd = Math.hypot(gx - cx, gy - cy);
          if (dd < rad) {
            const t = Math.min(1, (rad - dd) / 280), r = 6.6 * (.28 + .72 * t) * (.9 + N(gx / 70, gy / 70) * .2);
            x.fillStyle = t < .5 ? '#F2B15A' : '#D9682B'; x.beginPath(); x.arc(gx, gy, r, 0, 6.29); x.fill();
          } else if (dd < rad + 70 && R() < .5) { x.fillStyle = `rgba(240,214,170,${.5 - (dd - rad) / 150})`; x.beginPath(); x.arc(gx, gy, 1.6, 0, 6.29); x.fill() }
        }
        grain(x, 20);
      }, '#E08A4F'],
      // riso ink under a torn page (the hold texture)
      [x => {
        x.fillStyle = '#F3EADF'; x.fillRect(0, 0, 1920, 1080);
        const pts = tear(600, 190, 1);
        x.save(); below(x, pts); x.clip();
        x.fillStyle = '#1F6E7B'; x.fillRect(0, 0, 1920, 1080);
        // second ink: pink halftone, printed a few px off register
        for (let gy = 520, row = 0; gy < 1080; gy += 13, row++) for (let gx = (row % 2) * 6.5; gx < 1930; gx += 13) {
          const v = N(gx / 300, gy / 220 + 4); if (v < .58) continue;
          x.fillStyle = '#EC8FAE'; x.beginPath(); x.arc(gx + 5, gy + 4, 5.6 * Math.min(1, (v - .58) * 4), 0, 6.29); x.fill();
        }
        for (let i = 0; i < 70000; i++) { const X = R() * 1920, Y = 480 + R() * 600; if (R() < N(X / 120, Y / 120 + 9) * .55) { x.fillStyle = 'rgba(243,234,223,.55)'; x.fillRect(X, Y, 2, 2) } }
        x.restore();
        x.save(); x.strokeStyle = '#174C57'; x.lineWidth = 3; x.beginPath(); pts.forEach(([X, Y], i) => x[i ? 'lineTo' : 'moveTo'](X, Y + 2)); x.stroke(); x.restore();
        fibre(x, pts); grain(x, 18);
      }, '#1C6A7A'],
      // print stripes under a torn page
      [x => { x.fillStyle = '#F1EEE7'; x.fillRect(0, 0, 1920, 1080); const pts = tear(620, 150, 3); x.save(); below(x, pts); x.clip(); x.fillStyle = '#161614'; for (let X = 0; X < 1920; X += 26) x.fillRect(X, 0, 12, 1080); x.restore(); fibre(x, pts); grain(x, 18) }, '#161614'],
      // pink paper with leaf shadows
      [x => { x.fillStyle = '#C79AB4'; x.fillRect(0, 0, 1920, 1080); x.fillStyle = '#F2B9D6'; x.beginPath(); x.moveTo(0, 900); for (let X = 0; X <= 1920; X += 12) x.lineTo(X, 880 - X * .03 + (N(X / 50, 2) - .5) * 14); x.lineTo(1920, 1080); x.lineTo(0, 1080); x.fill(); x.filter = 'blur(10px)'; x.fillStyle = 'rgba(70,40,70,.55)'; for (let i = 0; i < 26; i++) { x.save(); x.translate(R() * 1920, R() * 1080); x.rotate(R() * 6.3); x.beginPath(); x.ellipse(0, 0, 70, 30, 0, 0, 6.3); x.fill(); x.restore() } x.filter = 'none'; grain(x, 20) }, '#1D2160']
    ];
    let list = String(d.bgs || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [u, c] = l.split('|').map(x => x.trim()); return { url: u, color: c || '' } });
    const layers = list.length ? list.map(b => { const e = h.el('div', 'bgi', g); e.style.backgroundImage = `url("${b.url}")`; return [e, b.color || getComputedStyle(document.documentElement).getPropertyValue('--accent')] })
      : TEX.filter((_, i) => d.mode !== 'keyword' || i === 1).map(([paint, col]) => { const e = h.el('div', 'bgi', g); paint(h.canvas(e).getContext('2d')); return [e, col] });
    if (d.mode === 'keyword') layers.splice(1);
    const cut = Math.max(150, +d.cut || 550), total = d.mode === 'keyword' ? cut : 3000; let n = Math.ceil(total / cut);
    // hold the last texture after the cycle
    // the cycle ends on the ink-bleed page for built textures, on your first image otherwise
    const hold = list.length || d.mode === 'keyword' ? 0 : 2;
    while ((n - 1) % layers.length !== hold) n++;
    const [last, lastCol] = layers[(n - 1) % layers.length];
    for (let i = 0; i < n; i++) { const [e] = layers[i % layers.length]; h.A(e, [{ visibility: 'visible' }, { visibility: 'visible' }], cut, i * cut, 'linear', 'none') }
    h.A(last, [{ visibility: 'visible' }, { visibility: 'visible' }], 2000, n * cut, 'linear', 'forwards');
    const colorTrack = el => { const kf = []; for (let i = 0; i < n; i++) kf.push({ color: layers[i % layers.length][1], offset: i / n, easing: 'steps(1,end)' }); kf.push({ color: lastCol, offset: 1 }); h.A(el, kf, n * cut, 0, 'linear', 'both') };
    for (let i = 0; i < n; i++) h.sfx(i === 0 ? 'whoosh' : 'paper', i * cut);
    let end;
    if (d.mode === 'keyword') {
      const t = h.el('div', 'wp-kw t', g), s = h.el('div', 'wp-line s', g);
      h.pop(t, d.t, 120); h.base(t, 319); colorTrack(t);
      end = h.type(s, d.s, 600, 28); h.base(s, 387);
    } else {
      const q = h.el('div', 'q', g);
      end = h.type(q, d.t, 150, 26); h.base(q, 296); colorTrack(q);
    }
    return Math.max(end, n * cut) + 1500;
  }
});

WP.add({
  id: 'flow', name: 'Flow diagram', group: 'card', over: 'none',
  use: 'A process from input to output on a paper page, one node per spoken step. In each box the first line is the title, the second the label.',
  fields: [
    { k: 'h', label: 'Headline', def: 'Headline of the flow.' },
    { k: 'in', label: 'Input', def: 'Input\nwhat goes in', multi: true },
    { k: 'en', label: 'Engine', def: 'Engine\nwhat does the work', multi: true },
    { k: 'b1', label: 'Option 1', def: 'Option 1\npart · part · part', multi: true },
    { k: 'b2', label: 'Option 2', def: 'Option 2\npart · part · part', multi: true },
    { k: 'out', label: 'Output', def: 'Output\nwhat comes out', multi: true }
  ],
  css: `.wp-flow .n{position:absolute;border-radius:var(--radius);background:var(--card);border:2px solid var(--ruleStrong)}
.wp-flow .in{left:124px;top:479px;width:302px;height:172px}
.wp-flow .en{left:567px;top:462px;width:306px;height:206px;background:var(--accentFill);border:0;border-radius:calc(var(--radius) + 1px)}
.wp-flow .b1,.wp-flow .b2{left:1006px;width:448px;height:187px;border-color:var(--rule)}.wp-flow .b1{top:341px}.wp-flow .b2{top:601px}
.wp-flow .out{left:1561px;top:471px;width:248px;height:188px;border-color:#7F7F7C}
.wp-flow .t{position:absolute;left:0;right:0;text-align:center;font:400 50px/1 var(--serif);color:var(--ink);white-space:nowrap;letter-spacing:-.01em}
.wp-flow .s{position:absolute;left:0;right:0;text-align:center;font:400 26px/1 var(--sans);color:var(--muted);white-space:nowrap}
.wp-flow .en .t{font-size:60px;line-height:50px;white-space:normal;left:10px;right:10px}
.wp-flow .en .s{font:400 20px/1 var(--mono);letter-spacing:.04em;color:var(--ink);opacity:.8}
.wp-flow .b1 .t,.wp-flow .b2 .t{left:32px;text-align:left;font-size:44px}
.wp-flow .b1 .s,.wp-flow .b2 .s{left:32px;text-align:left;font-size:24px}
.wp-flow .out .t{font-size:62px}.wp-flow .out .s{font-size:27px}
.wp-flow .deco{position:absolute;left:0;top:0;overflow:visible}`,
  build(g, d, h) {
    h.bg(g, 'globe', { x: 950, y: 575, r: 350 });
    const hd = h.el('div', 'wp-head', g); h.type(hd, d.h, 0, 40); h.base(hd, 203);
    const svg = h.el('div', '', g);
    svg.innerHTML = `<svg class="wp-svg" viewBox="0 0 1920 1080" aria-hidden="true"><defs>
<mask id="fdm1" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><path class="m1" d="M426 565H567" stroke="#fff" stroke-width="12" fill="none" pathLength="1"/></mask>
<mask id="fdm2" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><g stroke="#fff" stroke-width="12" fill="none"><path class="m2" d="M873 565C945 565 935 434 1006 434" pathLength="1"/><path class="m2" d="M873 565C945 565 935 694 1006 694" pathLength="1"/></g></mask></defs>
<path mask="url(#fdm1)" d="M426 565H567" stroke="var(--accent)" stroke-width="var(--stroke)" stroke-dasharray="14 8" fill="none"/>
<g mask="url(#fdm2)" stroke="var(--accent)" stroke-width="var(--stroke)" stroke-dasharray="14 8" fill="none"><path d="M873 565C945 565 935 434 1006 434"/><path d="M873 565C945 565 935 694 1006 694"/></g>
<g stroke="#5A5A5A" stroke-width="var(--stroke)" fill="none"><path class="sol" pathLength="1" d="M1454 434C1515 434 1500 565 1561 565"/><path class="sol" pathLength="1" d="M1454 694C1515 694 1500 565 1561 565"/></g></svg>`;
    const deco1 = `<svg class="deco" width="448" height="187" aria-hidden="true"><line x1="40" y1="140" x2="414" y2="140" stroke="#C5C9B4" stroke-width="2"/><g stroke-width="10" stroke-linecap="round"><line x1="40" y1="140" x2="114" y2="140" stroke="#C5C9B4"/><line x1="133" y1="140" x2="205" y2="140" stroke="var(--accentFill)"/><line x1="224" y1="140" x2="296" y2="140" stroke="#C5C9B4"/><line x1="314" y1="140" x2="386" y2="140" stroke="#C5C9B4"/></g></svg>`;
    const deco2 = `<svg class="deco" width="448" height="187" aria-hidden="true"><line x1="33" y1="140" x2="98" y2="140" stroke="var(--accentFill)" stroke-width="5"/><polyline points="120,144 165,135 210,145 255,135 300,145 345,135 390,145 414,141" fill="none" stroke="#C5C9B4" stroke-width="3" stroke-linejoin="round"/></svg>`;
    const node = (cls, text, at, ty, sy, deco) => {
      const n = h.el('div', 'n ' + cls, g); if (deco) n.innerHTML = deco;
      const [t = '', ...r] = String(text).split('\n');
      h.fadeUp(n, at); h.sfx('pop', at);
      const te = h.el('div', 't', n), se = h.el('div', 's', n);
      h.type(te, t, at + 150, 40); h.base(te, ty);
      h.type(se, r.join(' '), at + 150, 40); h.base(se, sy);
    };
    node('in', d.in, 250, 81, 118);
    h.draw(h.$('.m1', svg), 1000, 400);
    node('en', d.en, 1700, 81, 167);
    h.$$('.m2', svg).forEach(p => h.draw(p, 3000, 800));
    node('b1', d.b1, 4000, 67, 105, deco1);
    node('b2', d.b2, 5000, 67, 105, deco2);
    h.$$('.sol', svg).forEach(p => h.draw(p, 6200, 800));
    node('out', d.out, 7200, 84, 129);
    return 9500;
  }
});

WP.add({
  id: 'table', name: 'Comparison table', group: 'card', over: 'none',
  use: 'Two options compared row by row; each row appears when you reach it. One row per line: label | first | second. Add [11%] after a value for a bar, and *stars* to mark a value red.',
  fields: [
    { k: 'k', label: 'Kicker', def: 'Kicker' },
    { k: 'h', label: 'Headline', def: 'Table headline.' },
    { k: 'ca', label: 'First column', def: 'Option A' },
    { k: 'cb', label: 'Second column', def: 'Option B' },
    { k: 'rows', label: 'Rows', multi: true, def: 'Row 1 | A value | B value\nRow 2 | A value | B value\nRow with bars | A value [20%] | B value [100%]\nRow 4 | A value | B value\nMarked row | A value | *B value marked*' }
  ],
  css: `.wp-table .k{position:absolute;left:0;width:1920px;text-align:center}
.wp-table .p{position:absolute;left:119px;top:324px;width:1682px;border-radius:calc(var(--radius) + 4px);background:var(--card);border:2px solid var(--ruleStrong)}
.wp-table .v{position:absolute;top:34px;bottom:22px;width:2px;background:var(--rule)}
.wp-table .pill,.wp-table .hb{position:absolute;top:19px;height:75px;display:flex;align-items:center;justify-content:center;font:400 54px/1 var(--serif);color:var(--ink);letter-spacing:-.01em;white-space:nowrap}
.wp-table .pill{left:586px;width:490px;border-radius:10px;background:var(--accentFill)}
.wp-table .hb{left:1099px;width:552px}
.wp-table .rows{position:absolute;left:31px;top:0;width:1620px}
.wp-table .r{position:absolute;left:0;width:1620px;height:105px}
.wp-table .r::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--rule)}
.wp-table .c{position:absolute;top:0;height:105px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.wp-table .cl{left:0;width:533px;align-items:flex-start;padding-left:14px;font:400 40px/1 var(--serif);color:var(--ink);white-space:nowrap}
.wp-table .ca{left:533px;width:535px}.wp-table .cb{left:1068px;width:552px}
.wp-table .x{font:400 30px/1 var(--sans);color:var(--ink);white-space:nowrap}
.wp-table .em{color:#B5463E}
.wp-table .bar{width:452px;height:8px;border-radius:4px;background:#CECFC8;margin-top:18px;overflow:hidden}
.wp-table .fill{height:100%;border-radius:4px;transform-origin:left;background:var(--accent)}.wp-table .cb .fill{background:#6D6D6B}`,
  build(g, d, h) {
    h.bg(g, 'globe', { x: 960, y: 300, r: 350 });
    const k = h.el('div', 'wp-kick k', g), hd = h.el('div', 'wp-head', g);
    h.type(k, d.k, 0, 40); h.base(k, 93); h.type(hd, d.h, 200, 40); h.base(hd, 212);
    const rows = String(d.rows).split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r.join(''));
    const P = h.el('div', 'p', g);
    h.el('div', 'v', P).style.left = '564px'; h.el('div', 'v', P).style.left = '1099px';
    const pill = h.el('div', 'pill', P), hb = h.el('div', 'hb', P), R = h.el('div', 'rows', P);
    P.style.height = (116 + rows.length * 105) + 'px';
    h.fadeUp(P, 700); h.sfx('paper', 700);
    h.type(h.el('span', '', pill), d.ca, 900, 40); h.type(h.el('span', '', hb), d.cb, 900, 40);
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#161614';
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#D97757';
    let end = 0;
    rows.forEach((r, i) => {
      const at = 1600 + i * 1300, row = h.el('div', 'r', R); row.style.top = (114 + i * 105) + 'px';
      h.fadeIn(row, at); h.sfx('pop', at);
      const lab = h.el('div', 'c cl', row); h.type(h.el('span', '', lab), r[0] || '', at, 40);
      ['ca', 'cb'].forEach((cl, j) => {
        let v = r[j + 1] || ''; const c = h.el('div', 'c ' + cl, row);
        const bar = v.match(/\[(\d+(?:\.\d+)?)%\]\s*$/); if (bar) v = v.replace(bar[0], '').trim();
        const em = /^\*.*\*$/.test(v); if (em) v = v.slice(1, -1);
        const x = h.el('span', 'x' + (em ? ' em' : ''), c);
        const e = h.type(x, v, at + 200, 24); end = Math.max(end, e);
        if (!em) h.A(x, [{ color: acc }, { color: ink }], 300, e + 1000, 'ease-out');
        if (bar) {
          const tr = h.el('div', 'bar', c), f = h.el('div', 'fill', tr);
          h.fadeIn(tr, at + 200);
          h.A(f, [{ transform: 'scaleX(0)' }, { transform: `scaleX(${Math.min(100, +bar[1]) / 100})` }], 600, at + 300, 'ease-in-out');
        }
      });
    });
    return end + 2000;
  }
});

WP.add({
  id: 'strike', name: 'Strike-out card', group: 'card', over: 'none',
  use: 'Crosses out two things people think they need, with a hand-drawn red X stamped over each.',
  fields: [
    { k: 'h', label: 'Headline', def: 'Headline over the crossed-out things.' },
    { k: 'i1', label: 'Thing 1', def: 'Thing 1' },
    { k: 'i2', label: 'Thing 2', def: 'Thing 2' }
  ],
  css: `.wp-strike .wp-head{font-size:calc(var(--headSize) * .93)}
.wp-strike .i{position:absolute;top:390px;width:350px;height:340px;border-radius:calc(var(--radius) * 2.25);background:var(--card);border:2px solid var(--ruleStrong);display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;font:400 56px/1.05 var(--serif);color:var(--ink);letter-spacing:-.01em}
.wp-strike .i1{left:375px}.wp-strike .i2{left:1160px}
.wp-strike .m{transform-box:fill-box;transform-origin:center}`,
  build(g, d, h) {
    h.bg(g, 'globe', { x: 1000, y: 580, r: 350 });
    const hd = h.el('div', 'wp-head', g); h.type(hd, d.h, 250, 40); h.base(hd, 209);
    const i1 = h.el('div', 'i i1', g, d.i1), i2 = h.el('div', 'i i2', g, d.i2);
    h.fadeUp(i1, 1500); h.fadeUp(i2, 2250); h.sfx('pop', 1500); h.sfx('pop', 2250); h.sfx('glitch', 3330);
    const x = h.el('div', '', g);
    x.innerHTML = `<svg class="wp-svg" viewBox="0 0 1920 1080" aria-hidden="true"><defs><filter id="crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="11"/></filter></defs>
<g class="m" filter="url(#crayon)" stroke="var(--strike)" stroke-width="46"><line x1="308" y1="278" x2="667" y2="812"/><line x1="750" y1="362" x2="217" y2="720"/></g>
<g class="m" filter="url(#crayon)" stroke="var(--strike)" stroke-width="46"><line x1="1110" y1="340" x2="1590" y2="760"/><line x1="1550" y1="320" x2="1130" y2="790"/></g></svg>`;
    h.$$('.m', x).forEach(m => { h.show(m, 3330); h.A(m, [{ transform: 'scale(1.25)', opacity: .25 }, { transform: 'none', opacity: 1 }], 170, 3330, 'ease-in') });
    return 5000;
  }
});
