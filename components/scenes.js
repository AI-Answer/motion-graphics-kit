/* Scene graphics: built with scene.js. Each one is a small world with a camera, not text on a frame.
   They use your footage (board: "Your footage"; beat: "footage": "<file or URL>") and, when you add it,
   your cutout (board: "Your cutout"; beat: "matte": "<file or URL>"), so graphics can sit behind you.
   Images (logos, screenshots, people cutouts) are URLs or file paths in the fields. Without an image,
   a logo tile shows the first letter of the name. */

const SCN = {
  // fit one line of text into a width by shrinking its font
  fit(e, maxW) { const w = e.scrollWidth; if (w > maxW) e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * maxW / w).toFixed(1) + 'px' },
  // text with *marked* words in the accent colour
  marked(e, text) { e.innerHTML = ''; String(text).split(/(\*[^*]+\*)/).forEach(p => { if (!p) return; const m = /^\*(.+)\*$/.exec(p); const s = document.createElement('span'); s.textContent = m ? m[1] : p; if (m) s.className = 'acc'; e.appendChild(s) }) }
};

WP.add({
  id: 'reveal', name: 'Product reveal', group: 'scene', over: 'scene',
  moments: ['name', 'line', 'badge', 'compare', 'result'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Introduces a product, tool or model. Half of your footage blurs, its logo flies in as a glass tile with the name and what it is. With two or more compare rows, the camera then travels to bars that show the difference (for example "2× cheaper"). Rows: name | value | logo URL | label on the bar.',
  fields: [
    { k: 'name', label: 'Name', def: 'Product name' },
    { k: 'line', label: 'What it is', def: 'what it is, in a few words' },
    { k: 'logo', label: 'Logo URL (empty = first letter)', def: '' },
    { k: 'badge', label: 'Badge under it (empty = none)', def: 'where it is' },
    { k: 'badgeLogo', label: 'Badge logo URL', def: '' },
    { k: 'side', label: 'Graphic side (this side blurs)', def: 'right', options: ['right', 'left'] },
    { k: 'edge', label: 'Blur covers (% of the width, from that side)', def: '45' },
    { k: 'rows', label: 'Compare rows: name | value | logo URL | label (empty = no compare)', multi: true, def: 'Product name | 1 |  | value\nThe other one | 2 |  | value' },
    { k: 'result', label: 'The difference, over the bars', def: 'the difference' }
  ],
  css: `.wp-reveal .nm{position:absolute;left:0;text-align:center;white-space:nowrap}
.wp-reveal .ln{position:absolute;left:0;text-align:center}
.wp-reveal .bd{position:absolute;height:64px;padding:0 26px 0 14px;border-radius:32px;display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22);backdrop-filter:blur(calc(12px * var(--blur)));font:500 30px/1 var(--sans);color:#fff;white-space:nowrap}
.wp-reveal .bd .wp-tile{position:relative;left:0!important;top:0!important}
.wp-reveal .rs{position:absolute;width:1500px;text-align:center;white-space:nowrap}`,
  build(g, d, h) {
    // the graphic sits centred in the blurred part of the frame and fits its width
    const right = d.side !== 'left', edge = Math.min(70, Math.max(25, +d.edge || 45)), span = 1920 * edge / 100;
    const cx = right ? 1920 - span / 2 - 40 : span / 2 + 40, maxW = span - 220;
    const rows = h.rows(d.rows, 4).filter(r => r[0]).map((r, i) => ({ name: r[0], value: parseFloat(r[1]) || 0, img: r[2], label: r[3], hi: i === 0 }));
    const compare = rows.length >= 2;
    const S = h.scene(g);
    const W = S.layer(1500, '', { maxBlur: 2 }), P = S.layer(0), G = S.layer(-150), B = S.layer(-60), C = S.layer(0);
    h.world(W, { dur: 9000 });
    const p = h.plate(P, C);
    h.veil(p, { region: right ? 'right' : 'left', edge: +d.edge || 45, blur: 26, darken: .45, at: 60, dur: 380 });
    S.start({ focus: -60 }).move(0, { z: 60 }, 1600, WP.E);
    // logo tile flies in from depth, then the name rises, the line types, the badge lands
    const t = h.tile(G, { x: cx, y: 330, size: Math.min(230, span * .4), img: d.logo, name: d.name });
    // sync moments (ms from the beat start, a word lands on them): name, line, badge, compare, result
    const t0 = Math.max(0, h.at('name', 300) - 140);
    h.flyIn(t, t0); h.float(t, t0 + 340, 8, 4200); h.sfx('pop', t0 + 60);
    const nm = h.el('div', 'wp-kw nm', G); Object.assign(nm.style, { left: (cx - maxW / 2) + 'px', width: maxW + 'px' });
    const landed = h.mrise(nm, d.name, t0 + 140, undefined, 320); SCN.fit(nm, maxW); h.base(nm, 640);
    const ln = h.el('div', 'wp-line ln', G); Object.assign(ln.style, { left: (cx - maxW / 2) + 'px', width: maxW + 'px' });
    let end = h.wordsIn(ln, d.line, Math.max(landed - 120, h.at('line', 0) - 80)); h.base(ln, 712);
    if (String(d.badge).trim()) {
      const bd = h.el('div', 'bd', G);
      if (d.badgeLogo) h.tile(bd, { x: 0, y: 0, size: 44, img: d.badgeLogo, name: d.badge });
      bd.appendChild(document.createTextNode(String(d.badge).trim()));
      bd.style.top = '770px'; bd.style.left = '0px';
      bd.style.left = (cx - bd.offsetWidth / 2) + 'px';
      const bt = Math.max(end - 120, h.at('badge', 0) - 80); h.fadeUp(bd, bt, 18); end = bt + 270;
    }
    if (!compare) return S.run(end + 1400);
    // the camera travels to the bars, one frame to the side; the plate slides out, the world shows
    // the bars start building at 40 % of the camera move; with a 'compare' word they appear on it
    const off = right ? 2300 : -2300, at = Math.max(end + 300, h.at('compare', end + 600 + T_ARRIVE()) - T_ARRIVE());
    S.move(at, Object.assign(S.aim(-60, off), { focus: -60 }));
    h.sfx('whoosh', at);
    const rs = h.el('div', 'wp-kw rs', B); rs.style.left = (960 + off - 750) + 'px';
    const bEnd = h.bars(B, rows, { x: 960 + off - 780, y: 470, w: 1560, at: at + T_ARRIVE() });
    const rEnd = h.mrise(rs, d.result, Math.max(at + T_ARRIVE() + 300, h.at('result', bEnd - 100) - 150), undefined, 320); SCN.fit(rs, 1500); h.base(rs, 380);
    h.sfx('thud', Math.max(at + T_ARRIVE() + 300, h.at('result', bEnd - 100) - 150) + 120);
    return S.run(rEnd + 1400);
    // the bars start building while the camera is still landing, so the frame is never empty
    function T_ARRIVE() { return Math.round(h.T.camDur * .4) }
  }
});

WP.add({
  id: 'orbit', name: 'Item orbit', group: 'scene', over: 'scene',
  moments: ['item'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Counts through a list (tools, steps, rules). Numbered glass tiles sit on a dashed arc; the arc turns to bring the current item forward while the others fall out of focus, and its name and line appear beside it. Use one beat per item and set "Comes from" to the item before, so the arc turns from there. Items: name | logo URL.',
  fields: [
    { k: 'items', label: 'Items: name | logo URL', multi: true, def: 'Item 1 | \nItem 2 | \nItem 3 | \nItem 4 | ' },
    { k: 'active', label: 'Current item (number)', def: '2' },
    { k: 'from', label: 'Comes from item (number, empty = no turn)', def: '1' },
    { k: 'line', label: 'Line for the current item', def: 'what this one does' },
    { k: 'word', label: 'Big word behind (empty = none)', def: 'WORD' }
  ],
  css: `.wp-orbit .wd{position:absolute;left:-200px;top:300px;width:2400px;text-align:center;font:800 520px/1 var(--sans);letter-spacing:-.02em;color:transparent;-webkit-text-stroke:3px rgba(255,255,255,.16);white-space:nowrap}
.wp-orbit .arc{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:-160px 540px}
.wp-orbit svg{position:absolute;left:0;top:0;overflow:visible}
.wp-orbit circle{fill:none;stroke:rgba(255,255,255,.75);stroke-width:4;stroke-dasharray:14 14}
.wp-orbit .nm{position:absolute;left:880px;white-space:nowrap}
.wp-orbit .ln{position:absolute;left:884px;width:900px}`,
  build(g, d, h) {
    const items = h.rows(d.items, 2).filter(r => r[0]);
    const n = Math.max(1, items.length), act = Math.min(n, Math.max(1, parseInt(d.active) || 1));
    const from = parseInt(d.from), turn = from >= 1 && from <= n && from !== act;
    const S = h.scene(g);
    const W = S.layer(1500, '', { maxBlur: 2 }), Wd = S.layer(500), A = S.layer(0), I = S.layer(-80);
    h.world(W, { dur: 9000 });
    if (String(d.word).trim()) { const wd = h.el('div', 'wd', Wd, String(d.word).trim()); h.fadeIn(wd, 0, 600) }
    // arc: circle centred left of the frame; the current item sits at angle 0 (right of the centre)
    const CX = -160, CY = 540, R = 880, STEP = 17;
    const arc = h.el('div', 'arc', A);
    arc.innerHTML = `<svg width="1920" height="1080" aria-hidden="true"><circle cx="${CX}" cy="${CY}" r="${R}"/></svg>`;
    const ang = i => (i - 1) * STEP; // degrees, clockwise = down
    const dur = h.T.camDur;
    // sync moment 'item': the current item lands on that word
    const rot0 = -(turn ? ang(from) : ang(act)), rot1 = -ang(act), at = Math.max(0, h.at('item', 150 + (turn ? dur * .8 : 0)) - (turn ? dur * .8 : 0));
    h.A(arc, [{ transform: `rotate(${rot0}deg)` }, { transform: `rotate(${rot1}deg)` }], turn ? dur : 1, at, h.CAM_E);
    if (turn) h.sfx('whoosh', at);
    items.forEach((it, k) => {
      const i = k + 1, a = ang(i) * Math.PI / 180;
      const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
      const holder = h.el('div', '', arc); holder.style.cssText = `position:absolute;left:0;top:0;transform-origin:${x}px ${y}px`;
      const t = h.tile(holder, { x, y, size: 170, img: it[1], name: it[0], num: i });
      // tiles stay upright while the arc turns, and blur by distance from the current item
      h.A(holder, [{ transform: `rotate(${-rot0}deg)` }, { transform: `rotate(${-rot1}deg)` }], turn ? dur : 1, at, h.CAM_E);
      const d0 = Math.abs(i - (turn ? from : act)), d1 = Math.abs(i - act);
      const bl = x => Math.min(18, x * h.T.dof * .9 * (h.T.blur ?? 1)), op = x => x ? .55 : 1;
      h.A(t, [{ filter: `blur(${bl(d0)}px)`, opacity: op(d0) }, { filter: `blur(${bl(d1)}px)`, opacity: op(d1) }], turn ? dur : 1, at, h.CAM_E);
      if (i === act) h.A(t, [{ scale: 1 }, { scale: 1.18 }, { scale: 1.1 }], 500, at + (turn ? dur * .75 : 0), WP.E);
    });
    const land = at + (turn ? dur * .8 : 0);
    const nm = h.el('div', 'wp-kw nm', I);
    const e1 = h.mrise(nm, items[act - 1] ? items[act - 1][0] : '', land, undefined, 420); SCN.fit(nm, 980); h.base(nm, 560);
    h.sfx('pop', land);
    const ln = h.el('div', 'wp-line ln', I);
    const e2 = h.wordsIn(ln, d.line, e1 - 120); h.base(ln, 632);
    S.start({ focus: 0 });
    return S.run(e2 + 1400);
  }
});

WP.add({
  id: 'focus', name: 'Blur and focus', group: 'scene', over: 'scene',
  moments: ['text'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Pushes the frame back so one point can land: part or all of the background blurs and darkens, the point types on over it, and you can shrink into a framed card in the corner. Background: your footage, or a screenshot URL (for example the tool you are talking about).',
  fields: [
    { k: 'text', label: 'Point (use *word* for the accent)', multi: true, def: 'The point you are making, *one word* marked' },
    { k: 'region', label: 'Blur', def: 'full', options: ['full', 'left', 'right', 'top', 'bottom'] },
    { k: 'amount', label: 'Blur amount (px)', def: '28' },
    { k: 'darken', label: 'Darken (0 to 1)', def: '0.45' },
    { k: 'you', label: 'You', def: 'corner card', options: ['corner card', 'stay in the frame'] },
    { k: 'img', label: 'Background image URL (empty = your footage)', def: '' }
  ],
  css: `.wp-focus .tx{position:absolute;width:1100px;text-align:center;font:600 64px/1.18 var(--sans);color:#fff;letter-spacing:-.01em}
.wp-focus .tx .acc{color:var(--accent)}
.wp-focus .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}`,
  build(g, d, h) {
    const card = d.you === 'corner card';
    const S = h.scene(g);
    const P = S.layer(0), Y = S.layer(0), X = S.layer(-80), C = S.layer(0);
    // the background: a screenshot, or your footage
    let back;
    if (String(d.img).trim()) { back = { wrap: h.el('div', 'wp-plate', P), parts: [] }; const im = h.el('img', 'bgimg', back.wrap); im.src = d.img; im.alt = ''; back.veils = h.el('div', 'wp-veils', back.wrap); back.parts = [back.wrap] }
    else back = h.plate(P, card ? null : C);
    const reg = card && !String(d.img).trim() ? 'full' : d.region;
    h.veil(back, { region: reg, blur: +d.amount || 28, darken: +d.darken || 0, at: 60, dur: 380 });
    h.sfx('whoosh', 100);
    // you, sharp, in a framed card (a second copy of your footage that is not blurred)
    if (card) { const you = h.plate(Y, null); h.toCard(you, { x: 1500, y: 640, w: 330, h: 380, at: String(d.img).trim() ? 0 : 100, dur: String(d.img).trim() ? 1 : 450, fx: .5 }) }
    const pos = { full: [960, 540], left: [480, 540], right: [1440, 540], top: [960, 300], bottom: [960, 800] }[reg] || [960, 540];
    const tx = h.el('div', 'tx', X); SCN.marked(tx, d.text);
    tx.style.left = Math.min(1920 - 1140, Math.max(40, pos[0] - 550 - (card && reg === 'full' ? 150 : 0))) + 'px';
    tx.style.top = (pos[1] - tx.offsetHeight / 2) + 'px';
    const words = [...tx.querySelectorAll('span')];
    // words rise in one after another
    let t = Math.max(200, h.at('text', 300));   // sync moment 'text': the first word lands on it
    words.forEach(s => { const parts = s.textContent.split(/(\s+)/); s.textContent = ''; parts.forEach(w => { if (!w.trim()) { s.appendChild(document.createTextNode(w)); return } const x = h.el('span', 'w', s, w); h.A(x, [{ opacity: 0, transform: 'translateY(22px)', filter: `blur(${6 * (h.T.blur ?? 1)}px)` }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], 300, t); t += 70 }) });
    h.sfx('pop', Math.max(200, h.at('text', 300)));
    S.start({ focus: -40 }).move(0, { z: 40 }, 2400, WP.E);
    return S.run(t + 1400);
  }
});

WP.add({
  id: 'split', name: 'You and cards', group: 'scene', over: 'scene',
  moments: ['title', 'card1', 'card2', 'card3'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Explains two or three things side by side with you: your footage shrinks into a framed card on the left, a title bar and tagged cards build on the right. Cards: TAG | text, one per line.',
  fields: [
    { k: 'title', label: 'Title (use *word* for the accent)', def: 'Card title with *one word* marked' },
    { k: 'cards', label: 'Cards: TAG | text', multi: true, def: 'FIRST | what the first card says\nSECOND | what the second card says' }
  ],
  css: `.wp-split .tb{position:absolute;left:770px;top:150px;width:1040px;height:96px;border-radius:18px;display:flex;align-items:center;padding:0 36px;box-sizing:border-box;font:600 40px/1 var(--sans);color:#fff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2);backdrop-filter:blur(calc(14px * var(--blur)));white-space:nowrap}
.wp-split .tb .acc{color:var(--accent);margin:0 .25em}
.wp-split .cd{position:absolute;left:770px;width:1040px;border-radius:18px;padding:30px 36px 34px;box-sizing:border-box;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.16);backdrop-filter:blur(calc(14px * var(--blur)))}
.wp-split .tg{display:inline-block;padding:9px 16px;border-radius:9px;background:var(--accentFill);font:700 22px/1 var(--sans);letter-spacing:.06em;color:#fff;text-transform:uppercase}
.wp-split .cd p{margin:20px 0 0;font:italic 500 36px/1.35 var(--sans);color:rgba(255,255,255,.92)}`,
  build(g, d, h) {
    const S = h.scene(g);
    const W = S.layer(1200, '', { maxBlur: 2 }), P = S.layer(0), K = S.layer(-50);
    h.world(W, { dur: 10000 });
    const p = h.plate(P, null);
    h.toCard(p, { x: 110, y: 150, w: 600, h: 780, at: 80, dur: 500, fx: .5 });
    h.sfx('whoosh', 80);
    const tb = h.el('div', 'tb', K); SCN.marked(tb, d.title);
    h.A(tb, [{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }], 340, Math.max(250, h.at('title', 380)), WP.E); h.sfx('pop', Math.max(250, h.at('title', 380)));
    let y = 280, t = 650;
    h.rows(d.cards, 2).filter(r => r[0] || r[1]).slice(0, 3).forEach(([tag, text], ci) => {
      t = Math.max(t, h.at('card' + (ci + 1), 0) - 100);   // sync moments 'card1', 'card2', 'card3'
      const cd = h.el('div', 'cd', K); cd.style.top = y + 'px';
      h.el('span', 'tg', cd, tag); const pp = h.el('p', '', cd);
      y += cd.offsetHeight + 24;
      h.A(cd, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], 340, t, WP.E);
      h.sfx('pop', t);
      t = h.wordsIn(pp, text, t + 150) + 450;
    });
    S.start({ focus: 0 }).move(0, { z: 70 }, t + 1200, 'linear');
    return S.run(t + 1200);
  }
});

WP.add({
  id: 'float', name: 'Things around you', group: 'scene', over: 'scene',
  moments: ['item1', 'item2', 'item3', 'item4'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Shows who or what you are naming: logos as glass tiles or people as cutouts float in beside you, in front of you or behind you (behind needs your cutout). Ends on a punch-in if you want one. Items: name | image URL | tile or cutout | left or right | front or behind.',
  fields: [
    { k: 'items', label: 'Items: name | image URL | tile/cutout | left/right | front/behind', multi: true, def: 'Thing 1 |  | tile | left | front\nThing 2 |  | tile | right | front' },
    { k: 'labels', label: 'Show names under tiles', def: 'yes', options: ['yes', 'no'] },
    { k: 'punch', label: 'Punch in at the end', def: 'yes', options: ['yes', 'no'] }
  ],
  css: `.wp-float .lb{position:absolute;width:300px;text-align:center;font:600 30px/1.1 var(--sans);color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.6)}`,
  build(g, d, h) {
    const S = h.scene(g);
    const P = S.layer(0), Bk = S.layer(-20), C = S.layer(0), Fr = S.layer(-120);
    const p = h.plate(P, C);
    const items = h.rows(d.items, 5).filter(r => r[0]);
    const per = { left: 0, right: 0 };
    let t = 150;
    items.forEach(([name, img, kind, side, depth], ii) => {
      t = Math.max(t, h.at('item' + (ii + 1), 0) - 120);   // sync moments 'item1', 'item2'...
      const sd = /right/i.test(side) ? 'right' : 'left', k = per[sd]++;
      const behind = /behind/i.test(depth) && p.has, L = behind ? Bk : Fr;
      const x = behind ? (sd === 'left' ? 700 - k * 40 : 1220 + k * 40) : (sd === 'left' ? 330 + k * 60 : 1590 - k * 60), y = behind ? 420 + k * 260 : 330 + k * 330;
      let e;
      if (/cutout/i.test(kind) && img) { e = h.cutout(L, { img, name, x: x - 200, y: y - 140, h: 620 }) }
      else {
        e = h.tile(L, { x, y, size: 210, img, name });
        if (d.labels === 'yes') { const lb = h.el('div', 'lb', L, name); lb.style.left = (x - 150) + 'px'; lb.style.top = (y + 130) + 'px'; h.fadeUp(lb, t + 150, 14) }
      }
      h.flyIn(e, t, { dx: sd === 'left' ? -90 : 90, dy: 0 }); h.float(e, t + 400, 10, 3600 + k * 500);
      h.sfx('pop', t); t += 260;
    });
    const end = t + 1600;
    S.start({ focus: 0 });
    if (d.punch === 'yes') { S.move(end - 900, { z: 160 }, 260, 'cubic-bezier(.2,0,0,1)'); h.sfx('thud', end - 900) }
    return S.run(end);
  }
});

WP.add({
  id: 'person', name: 'Person cutout', group: 'scene', over: 'scene',
  moments: ['person', 'name', 'note'],   // beat.sync keys: when each lands, in ms from the beat start
  use: 'Shows a real person you mention (a founder, a CEO, a creator). One side of your footage blurs, the person rises in from the bottom edge as a cutout with a white sticker outline and a soft shadow, sways gently, and a name tag lands on the word you say the name on. Mode "deadpan" is for a joke told straight: the person tilts a little, nods once on the name, the tag lands a beat late, and an optional short note (your words) points at them. Photo: "@photo:Full Name" fetches and cuts out a licensed photo by itself.',
  fields: [
    { k: 'photo', label: 'Photo: @photo:Full Name, or a cutout PNG', def: '' },
    { k: 'name', label: 'Name', def: 'Full name' },
    { k: 'role', label: 'Who they are (empty = none)', def: 'role, company' },
    { k: 'logo', label: 'Company logo: @logo:Company, or a URL (empty = none)', def: '' },
    { k: 'side', label: 'Side (this side blurs)', def: 'right', options: ['right', 'left'] },
    { k: 'edge', label: 'Blur covers (% of the width, from that side)', def: '42' },
    { k: 'mode', label: 'Mode', def: 'normal', options: ['normal', 'deadpan'] },
    { k: 'note', label: 'Deadpan note (your words, empty = none)', def: '' }
  ],
  css: `.wp-person .pp{position:absolute;left:0;top:0}
.wp-person .ps{position:absolute;left:0;top:0;transform-origin:50% 100%}
.wp-person .pi{position:absolute;left:0;top:0;display:block;filter:drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff) drop-shadow(0 24px 36px rgba(0,0,0,.45))}
.wp-person .pi.nophoto{width:520px;height:640px;border-radius:260px 260px 0 0;background:linear-gradient(160deg,#3a322c,#1b1715);display:grid;place-items:center;font:600 220px/1 var(--serif);color:rgba(255,255,255,.5)}
.wp-person .tag{position:absolute;display:flex;align-items:center;gap:18px;padding:16px 30px 16px 18px;border-radius:24px;background:rgba(18,15,13,.62);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18),0 18px 40px rgba(0,0,0,.35);backdrop-filter:blur(calc(14px * var(--blur)));white-space:nowrap}
.wp-person .tag.nologo{padding-left:30px}
.wp-person .tag .wp-tile{position:relative;left:0!important;top:0!important;flex:none}
.wp-person .tag b{display:block;font:600 48px/1.1 var(--sans);color:#fff;letter-spacing:-.01em}
.wp-person .tag i{display:block;font:400 30px/1.25 var(--sans);font-style:normal;color:rgba(255,255,255,.68);margin-top:4px}
.wp-person .nt{position:absolute;font:italic 400 60px/1.1 var(--serif);color:#fff;text-shadow:0 2px 18px rgba(0,0,0,.5);max-width:420px}
.wp-person .ar{position:absolute;overflow:visible}
.wp-person .ar path{fill:none;stroke:#fff;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}`,
  build(g, d, h) {
    const right = d.side !== 'left', dead = d.mode === 'deadpan';
    const edge = Math.min(65, Math.max(28, +d.edge || 42)), span = 1920 * edge / 100;
    const cx = right ? 1920 - span / 2 : span / 2;
    const S = h.scene(g);
    const W = S.layer(1500, '', { maxBlur: 2 }), P = S.layer(0), F = S.layer(-140), C = S.layer(0);
    h.world(W, { dur: 9000 });
    const p = h.plate(P, C);
    h.veil(p, { region: right ? 'right' : 'left', edge, blur: 24, darken: .4, at: 40, dur: 380 });
    S.start({ focus: -140 }).move(0, { z: 50 }, 1800, WP.E);

    // size by the face (about 190 px, its top at 300 px), so every photo reads the same size whatever its crop.
    // A bust that ends above the frame's bottom edge fades out there instead of showing a hard cut.
    let fi = null; try { fi = d.photoFace ? JSON.parse(d.photoFace) : null } catch (e) { }
    let sc, w, ht, left, top, fade = 0;
    if (fi && fi.face && fi.face.h > 0) {
      const faceTop = 300;
      sc = 190 / fi.face.h;
      w = fi.w * sc; ht = fi.h * sc;
      left = cx - (fi.face.x + fi.face.w / 2) * sc; top = faceTop - fi.face.y * sc;
      if (top + ht < 1100) fade = Math.min(.4, 260 / ht);
    } else { ht = 760; w = null; left = cx - 280; top = 1080 + 20 - ht }
    const pp = h.el('div', 'pp', F), ps = h.el('div', 'ps', pp);
    const photo = String(d.photo || '').trim();
    let pi;
    if (photo) {
      pi = h.el('img', 'pi', ps); pi.src = photo; pi.alt = d.name;
      pi.style.height = ht + 'px'; if (w) pi.style.width = w + 'px';
      if (!w) pi.addEventListener('load', () => { const ww = pi.naturalWidth * ht / pi.naturalHeight; pp.style.left = (cx - ww / 2) + 'px'; ps.style.width = ww + 'px' }, { once: true });
    } else { pi = h.el('div', 'pi nophoto', ps, String(d.name || '?').trim().charAt(0).toUpperCase()); w = 520; ht = 640; left = cx - 260; top = 1080 - 620 }
    Object.assign(pp.style, { left: left + 'px', top: top + 'px' });
    Object.assign(ps.style, { width: (w || 600) + 'px', height: ht + 'px' });
    pi.style.transformOrigin = '50% 40%';
    if (fade) ps.style.webkitMaskImage = ps.style.maskImage = `linear-gradient(180deg,#000 ${(100 - fade * 100).toFixed(0)}%,transparent 100%)`;

    // the person rises in from below the frame and settles (no bounce)
    const t0 = Math.max(0, h.at('person', 200) - 120);
    h.A(pp, [{ transform: 'translateY(340px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], 520, t0, 'cubic-bezier(.2,.9,.25,1)');
    h.sfx('swish', t0);
    // idle sway about the bottom edge; deadpan rests at a slight tilt
    const rest = dead ? (right ? -2.2 : 2.2) : 0, amp = 1.1;
    h.A(ps, [{ rotate: rest + 'deg' }, { rotate: (rest + amp) + 'deg' }, { rotate: (rest - amp) + 'deg' }, { rotate: rest + 'deg' }], 3800, t0 + 300, 'ease-in-out', 'none').effect.updateTiming({ iterations: Infinity });

    // name tag: lands on the name; deadpan lands a beat late and the person nods once first
    const tName = Math.max(t0 + 380, h.at('name', t0 + 520) - 80);
    if (dead) h.A(pi, [{ rotate: '0deg' }, { rotate: (right ? 4 : -4) + 'deg', offset: .4 }, { rotate: '0deg' }], 420, tName, 'ease-in-out');
    const tg = h.el('div', 'tag', F), logo = String(d.logo || '').trim();
    if (logo) h.tile(tg, { x: 0, y: 0, size: 84, img: logo, name: d.role || d.name }); else tg.classList.add('nologo');
    const tx = h.el('div', '', tg); h.el('b', '', tx, String(d.name || '').trim());
    if (String(d.role || '').trim()) h.el('i', '', tx, String(d.role).trim());
    tg.style.top = (fi && fi.face ? Math.min(850, 300 + 190 * 1.45) : 820) + 'px'; tg.style.left = '0px';
    const tw = tg.offsetWidth || 420;
    tg.style.left = Math.min(1920 - tw - 50, Math.max(50, cx - tw / 2)) + 'px';
    const tTag = tName + (dead ? 320 : 0);
    h.A(tg, [{ opacity: 0, transform: 'translateY(26px) scale(.96)' }, { opacity: 1, transform: 'none' }], 300, tTag, WP.E);
    h.sfx('pop', tTag + 40);
    let end = tTag + 300;

    // deadpan note: your short line beside the head, with a hand-drawn arrow toward the face
    if (dead && String(d.note || '').trim()) {
      const faceY = fi && fi.face ? top + (fi.face.y + fi.face.h * .45) * sc : top + 200;
      const faceEdge = fi && fi.face ? left + (right ? fi.face.x : fi.face.x + fi.face.w) * sc : cx;
      const nt = h.el('div', 'nt', F, String(d.note).trim());
      const ny = Math.max(90, faceY - 150), nx = right ? faceEdge - 560 : faceEdge + 150;
      Object.assign(nt.style, { left: Math.max(40, nx) + 'px', top: ny + 'px', textAlign: right ? 'right' : 'left', width: '420px' });
      const ar = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ar.setAttribute('class', 'ar'); ar.setAttribute('width', '10'); ar.setAttribute('height', '10');
      const ax = right ? Math.max(40, nx) + 430 : Math.max(40, nx) - 20, ay = ny + 40, bx = faceEdge + (right ? -10 : 10), by = faceY + 10;
      ar.style.left = '0px'; ar.style.top = '0px';
      ar.innerHTML = `<path pathLength="1" d="M${ax} ${ay} Q ${(ax + bx) / 2 + (right ? 10 : -10)} ${ay + 60}, ${bx} ${by}"/><path pathLength="1" d="M${bx + (right ? -18 : 18)} ${by - 12} L ${bx} ${by} L ${bx + (right ? -22 : 22)} ${by + 10}"/>`;
      F.appendChild(ar);
      const tn = Math.max(tTag + 450, h.at('note', 0) - 80);
      end = h.wordsIn(nt, String(d.note).trim(), tn, 80);
      ar.querySelectorAll('path').forEach((pa, i) => h.A(pa, [{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], i ? 160 : 340, end - 100 + i * 300, WP.E));
      end += 500;
    }
    return S.run(end + 1500);
  }
});
