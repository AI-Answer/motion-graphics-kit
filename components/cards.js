/* cards components: full-screen cards that paint their own page.
   vs (split screen), compare (two media cards), media (inset video or photo), phone (chat thread). */
(function () {
  // media box: <img> or <video> from a URL; empty URL = a neutral stand-in (.sb, styled per component)
  const media = (h, parent, url, cls) => {
    const b = h.el('div', 'md ' + (cls || ''), parent);
    const u = String(url || '').trim();
    if (!u) { b.classList.add('sb'); return b }
    if (/\.(mp4|webm|mov|m4v)([?#]|$)/i.test(u)) {
      const v = h.el('video', '', b); v.src = u; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.play().catch(() => {});
    } else { const i = h.el('img', '', b); i.src = u; i.alt = '' }
    return b;
  };
  /* stand-in photo gradients: not part of the style, only a placeholder until the user adds media */
  const SB = id => `.wp-${id} .md{overflow:hidden}
.wp-${id} .md img,.wp-${id} .md video{width:100%;height:100%;object-fit:cover;display:block}
.wp-${id} .sb{background:radial-gradient(38% 52% at 50% 64%,#8c7f76,#8c7f7600 70%),radial-gradient(16% 22% at 50% 36%,#b39a8a,#b39a8a00 72%),radial-gradient(30% 40% at 16% 26%,#c9b48f,#c9b48f00 70%),linear-gradient(160deg,#5b5350,#2f2b29)}
.wp-${id} .sb.b{background:radial-gradient(36% 50% at 50% 62%,#7d8a92,#7d8a9200 70%),radial-gradient(15% 21% at 50% 35%,#a9b2b6,#a9b2b600 72%),radial-gradient(34% 40% at 84% 22%,#9fb3c4,#9fb3c400 70%),linear-gradient(200deg,#3d4a55,#1f262c)}`;

  /* ---------- 1. VS split screen ---------- */
  WP.add({
    id: 'vs', name: 'VS split screen', group: 'card', over: 'none',
    use: 'Puts two sides head to head: one half each, a thin line between them, and a big VS. dropping into the middle.',
    fields: [
      { k: 'l', label: 'Left media URL (empty = stand-in)', def: '' },
      { k: 'r', label: 'Right media URL (empty = stand-in)', def: '' },
      { k: 'w', label: 'Middle word', def: 'VS.' }
    ],
    css: SB('vs') + `
.wp-vs .half{position:absolute;top:0;width:960px;height:1080px}
.wp-vs .hl{left:0}.wp-vs .hr{left:960px}
/* stand-ins for the two halves: light studio walls (placeholder, not the style) */
.wp-vs .half.sb{background:radial-gradient(42% 36% at 50% 52%,#d9cdbf,#d9cdbf00 70%),linear-gradient(#ece5dc,#e3d9cc 72%,#cbbba8 72.4%,#d8cab8)}
.wp-vs .half.sb.b{background:radial-gradient(38% 34% at 50% 48%,#d0d3d2,#d0d3d200 70%),linear-gradient(#e9e6e0,#e0dcd4 72%,#c4bcb0 72.4%,#d4cdc2)}
.wp-vs .dv{position:absolute;left:-2px;top:0;width:4px;height:1080px;background:var(--ink)}
.wp-vs .vw{position:absolute;left:0;width:1920px;text-align:center;font:var(--dS) var(--dW) calc(257px * var(--dScale))/1 var(--display);font-stretch:var(--dX);text-transform:var(--dCase);color:var(--ink);letter-spacing:var(--dTrack);white-space:nowrap}`,
    build(g, d, h) {
      const L = media(h, g, d.l, 'half hl');
      const R = media(h, g, d.r, 'half hr b');
      h.el('div', 'dv', R);
      // right half slides in from the right edge, carrying the divider, and pushes the left side into its half
      const ez = 'cubic-bezier(.2,.8,.3,1)';
      h.A(R, [{ transform: 'translateX(960px)' }, { transform: 'none' }], 450, 0, ez);
      h.A(L, [{ width: '1920px' }, { width: '960px' }], 450, 0, ez);
      h.sfx('whoosh', 0);
      const w = h.el('div', 'vw', g, d.w); h.base(w, 661);
      // the word falls in from above the frame and settles on the line
      h.A(w, [{ transform: 'translateY(-720px)' }, { transform: 'none' }], 600, 600, 'cubic-bezier(.5,1,.89,1)');
      h.sfx('ding', 1150);
      return 5500;
    }
  });

  /* ---------- 2. Compare: two media cards ---------- */
  WP.add({
    id: 'compare', name: 'Side-by-side compare', group: 'card', over: 'none',
    use: 'Shows the same thing made two ways, side by side, with a value under each; the winner gets an accent border.',
    fields: [
      { k: 'la', label: 'Left label', def: 'Left' },
      { k: 'lb', label: 'Right label', def: 'Right' },
      { k: 'va', label: 'Left value', def: 'Left value' },
      { k: 'vb', label: 'Right value', def: 'Right value' },
      { k: 'win', label: 'Winner', def: 'left', options: ['left', 'right', 'none'] },
      { k: 'ma', label: 'Left media URL (empty = stand-in)', def: '' },
      { k: 'mb', label: 'Right media URL (empty = stand-in)', def: '' },
      { k: 'page', label: 'Page', def: 'digits', options: ['digits', 'contour'] }
    ],
    css: SB('compare') + `
.wp-compare .c{position:absolute;top:292px;width:845px;height:472px;border-radius:12px;background:color-mix(in srgb,var(--ink) 4%,var(--cream));border:2px solid transparent}
.wp-compare .c.l{left:78px}.wp-compare .c.r{left:997px}
.wp-compare .c .md{position:absolute;left:112px;top:5px;width:617px;height:462px;border-radius:4px}
.wp-compare .lab{position:absolute;width:845px;text-align:center;font:500 61px/1 var(--sans);color:var(--ink);white-space:nowrap;letter-spacing:-.01em}
.wp-compare .val{position:absolute;width:845px;text-align:center;font:400 53px/1 var(--sans);color:var(--accent);white-space:nowrap;letter-spacing:-.01em}
.wp-compare .l{left:78px}.wp-compare .r{left:997px}
.wp-compare.pc .c{top:297px;width:832px;height:469px;border-radius:4px;background:none;border:0;outline:3px solid transparent;outline-offset:3px}
.wp-compare.pc .c .md{left:0;top:0;width:100%;height:100%;border-radius:4px}
.wp-compare.pc .c.l,.wp-compare.pc .lab.l,.wp-compare.pc .val.l{left:84px}.wp-compare.pc .c.r,.wp-compare.pc .lab.r,.wp-compare.pc .val.r{left:1003px}
.wp-compare.pc .lab{width:832px;font:400 50px/1 var(--serif);letter-spacing:-.01em}
.wp-compare.pc .val{width:832px;font:italic 500 60px/1 var(--serif)}`,
    build(g, d, h) {
      const pc = d.page === 'contour';
      g.parentNode.classList.toggle('pc', pc);
      h.bg(g, pc ? 'contour' : 'digits', pc ? { seed: 5 } : { bands: [[200, 110], [430, 40], [930, 150]] });
      h.sfx('paper', 0);
      const card = {};
      ['l', 'r'].forEach((s, i) => {
        const c = card[s] = h.el('div', 'c ' + s, g);
        media(h, c, i ? d.mb : d.ma, i ? 'b' : '');
        const lab = h.el('div', 'lab ' + s, g, i ? d.lb : d.la); h.base(lab, pc ? 264 : 251);
      });
      // winner: accent border lands first (as in the reference), then the values one by one
      const w = card[d.win === 'right' ? 'r' : 'l'];
      if (d.win !== 'none') {
        const prop = pc ? 'outlineColor' : 'borderColor';
        h.A(w, [{ [prop]: 'transparent' }, { [prop]: 'var(--accent)' }], 120, 400, 'linear');
        h.sfx('click', 400);
      }
      [[d.va, 'l', 1300], [d.vb, 'r', 1900]].forEach(([v, s, at]) => {
        if (!String(v).trim()) return;
        const e = h.el('div', 'val ' + s, g, v); h.base(e, 871);
        h.fadeIn(e, at, 200); h.sfx('pop', at);
      });
      return 5500;
    }
  });

  /* ---------- 3. Media: inset video or photo card ---------- */
  WP.add({
    id: 'media', name: 'Inset media card', group: 'card', over: 'none',
    use: 'Puts one clip or photo on the textured page: a stack of paper prints that pops in, or one large rounded card.',
    fields: [
      { k: 'm', label: 'Media URL, image or video (empty = stand-in)', def: '' },
      { k: 'style', label: 'Style', def: 'stack', options: ['stack', 'rounded'] },
      { k: 'page', label: 'Page', def: 'contour', options: ['digits', 'contour', 'paper'] }
    ],
    css: SB('media') + `
.wp-media .st{position:absolute;left:518px;top:207px;width:885px;height:665px;transform-origin:50% 50%}
.wp-media .st .md{position:absolute;left:0;top:0;width:885px;height:665px;border-radius:2px}
/* the prints behind are washed-out copies of the same picture */
.wp-media .st .bk{opacity:.42;filter:saturate(.5) brightness(1.15)}
.wp-media .st .b1{left:-55px;top:-32px}.wp-media .st .b2{left:39px;top:34px;filter:saturate(.4) brightness(.95)}
.wp-media .rd{position:absolute;left:220px;top:125px;width:1480px;height:830px;border-radius:calc(var(--radius) * 2.1)}`,
    build(g, d, h) {
      h.bg(g, d.page || 'contour');
      if (d.style === 'rounded') {
        media(h, g, d.m, 'rd b');
        return 5500;
      }
      const st = h.el('div', 'st', g);
      const b1 = media(h, st, d.m, 'bk b1'), b2 = media(h, st, d.m, 'bk b2');
      media(h, st, d.m, 'main');
      h.A(st, [{ transform: 'scale(0)' }, { transform: 'scale(.6)', offset: .2 }, { transform: 'scale(.94)', offset: .6 }, { transform: 'none' }], 500, 0, 'linear');
      h.sfx('paper', 0);
      // the prints behind drift a few px while the card holds
      h.A(b1, [{ transform: 'none' }, { transform: 'translate(-5px,3px)' }], 3300, 500, 'ease-in-out');
      h.A(b2, [{ transform: 'none' }, { transform: 'translate(6px,-4px)' }], 3300, 500, 'ease-in-out');
      return 3800;
    }
  });

  /* ---------- 4. Phone chat thread ---------- */
  WP.add({
    id: 'phone', name: 'Phone chat', group: 'card', over: 'none',
    use: 'A text conversation on a phone, one bubble at a time, with a typing indicator before each reply. Lines starting with "me:" are yours.',
    fields: [
      { k: 'n', label: 'Contact name', def: 'Contact' },
      { k: 'msgs', label: 'Messages (one per line, "me:" = sent)', multi: true, def: 'me: sent message\nreply\nme: sent message\nreply\nme: a longer sent message that wraps onto a second line\nreply' }
    ],
    css: `/* Phone UI colours (black device, white screen, blue and grey bubbles, system greys) belong to the
   mocked messaging app, not to the warm paper style, so they are hard-coded here. Type uses the style's sans. */
.wp-phone .pg{position:absolute;inset:0;background:color-mix(in srgb,var(--ink) 5%,var(--paper))}
.wp-phone .ph{position:absolute;left:729px;top:54px;width:462px;height:972px;border-radius:92px;background:#000;box-shadow:inset 0 0 0 6px #cdcdd1}
.wp-phone .sc{position:absolute;left:12px;top:12px;width:438px;height:948px;border-radius:80px;background:#fff;overflow:hidden;font-family:var(--sans);color:#000}
.wp-phone .tm{position:absolute;left:46px;top:30px;width:60px;text-align:center;font:600 18px/1 var(--sans)}
.wp-phone .isl{position:absolute;left:153px;top:12px;width:132px;height:39px;border-radius:20px;background:#000}
.wp-phone .ic{position:absolute;left:354px;top:16px}
.wp-phone .bk{position:absolute;left:24px;top:77px;width:44px;height:44px;border-radius:50%;background:#f0eff2}
.wp-phone .av{position:absolute;left:189px;top:72px;width:60px;height:60px;border-radius:50%;background:linear-gradient(#c6c8cc,#a9acb2);color:#fff;font:500 31px/60px var(--sans);text-align:center}
.wp-phone .nm{position:absolute;left:0;width:438px;text-align:center;font:600 16px/1 var(--sans)}
.wp-phone .nm span{display:inline-block;padding:3px 30px 3px 22px;border-radius:12px;background:#f4f4f6;position:relative}
.wp-phone .nm span::after{content:'\\203A';position:absolute;right:10px;top:1px;font-weight:400;color:#8e8e93}
.wp-phone .ts{position:absolute;left:0;width:438px;text-align:center;font:400 13px/1 var(--sans);color:#8e8e93}
.wp-phone .ls{position:absolute;left:0;top:234px;width:438px;height:624px;overflow:hidden}
.wp-phone .li{position:absolute;left:0;top:0;width:438px}
.wp-phone .bb{position:relative;clear:both;box-sizing:border-box;max-width:238px;margin:11px 0 0;padding:11px 14px;border-radius:24px;font:400 19px/24px var(--sans);letter-spacing:-.01em}
.wp-phone .bb:first-child{margin-top:0}
.wp-phone .bb.me{float:right;margin-right:20px;background:#2aa0ff;color:#fff;transform-origin:100% 100%}
.wp-phone .bb.th{float:left;margin-left:20px;background:#e9e8ed;color:#000;transform-origin:0 100%}
.wp-phone .bb.same{margin-top:4px}
.wp-phone .ty{position:absolute;left:20px;width:76px;height:46px;border-radius:23px;background:#e9e8ed;transform-origin:0 100%}
.wp-phone .ty i{position:absolute;top:19px;width:9px;height:9px;border-radius:50%;background:#8e8e93}
.wp-phone .ib{position:absolute;left:0;top:867px;width:438px;height:46px}
.wp-phone .pl{position:absolute;left:19px;top:2px;width:42px;height:42px;border-radius:50%;background:#f0eff2}
.wp-phone .fd{position:absolute;left:76px;top:0;width:341px;height:44px;border-radius:23px;border:1.5px solid #e4e4e8;font:400 19px/44px var(--sans);color:#9a9a9f;padding-left:18px;box-sizing:border-box}
.wp-phone .hm{position:absolute;left:144px;top:927px;width:149px;height:6px;border-radius:3px;background:#000}`,
    build(g, d, h) {
      h.el('div', 'pg', g);
      const ph = h.el('div', 'ph', g), sc = h.el('div', 'sc', ph);
      h.el('div', 'tm', sc, '9:41'); h.el('div', 'isl', sc);
      const ic = h.el('div', 'ic', sc);
      ic.innerHTML = '<svg width="56" height="24" viewBox="0 0 56 24" aria-hidden="true"><g fill="#000"><rect x="0" y="13" width="4" height="6" rx="1"/><rect x="6" y="10" width="4" height="9" rx="1"/><rect x="12" y="7" width="4" height="12" rx="1"/><rect x="18" y="4" width="4" height="15" rx="1"/><rect x="29" y="6" width="22" height="12" rx="3.5" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.5"/><rect x="31" y="8" width="16" height="8" rx="2"/><rect x="52.5" y="10" width="2" height="4" rx="1" fill-opacity=".4"/></g></svg>';
      const bk = h.el('div', 'bk', sc);
      bk.innerHTML = '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M25 13l-9 9 9 9" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const name = String(d.n || '').trim();
      h.el('div', 'av', sc, (name[0] || '?').toUpperCase());
      const nm = h.el('div', 'nm', sc); nm.innerHTML = '<i class="bp"></i>'; h.el('span', '', nm, name); h.base(nm, 156);
      const ts = h.el('div', 'ts', sc, 'Today 9:41 AM'); h.base(ts, 210);
      const ib = h.el('div', 'ib', sc);
      const pl = h.el('div', 'pl', ib);
      pl.innerHTML = '<svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true"><path d="M21 13v16M13 21h16" stroke="#555" stroke-width="2.4" stroke-linecap="round"/></svg>';
      h.el('div', 'fd', ib, 'Message');
      h.el('div', 'hm', sc);

      // thread
      const ls = h.el('div', 'ls', sc), li = h.el('div', 'li', ls);
      const msgs = String(d.msgs).split('\n').map(s => s.trim()).filter(Boolean)
        .map(s => /^me:/i.test(s) ? { me: true, t: s.replace(/^me:\s*/i, '') } : { me: false, t: s });
      const bs = msgs.map((m, i) => {
        const b = h.el('div', 'bb ' + (m.me ? 'me' : 'th'), li, m.t);
        if (i && msgs[i - 1].me === m.me) b.classList.add('same');
        h.el('div', '', li).style.clear = 'both';
        return b;
      });
      // the phone rises into place
      h.A(ph, [{ transform: 'translateY(36px)' }, { transform: 'none' }], 300, 0, 'cubic-bezier(.2,.8,.3,1)');
      h.sfx('whoosh', 0);
      let t = 400, shift = 0;
      const H = 624;
      bs.forEach((b, i) => {
        const m = msgs[i];
        if (!m.me) {
          // typing indicator in the slot the reply will take
          const ty = h.el('div', 'ty', li); ty.style.top = b.offsetTop + 'px';
          [0, 1, 2].forEach(k => {
            const dot = h.el('i', '', ty); dot.style.left = (17 + k * 14) + 'px';
            const a = h.A(dot, [{ opacity: .35 }, { opacity: 1, offset: .3 }, { opacity: .35, offset: .6 }, { opacity: .35 }], 600, t + k * 120, 'linear', 'none');
            a.effect.updateTiming({ iterations: 2 });
          });
          h.scaleIn(ty, t, .6, 220); h.sfx('pop', t);
          h.A(ty, [{ visibility: 'visible' }, { visibility: 'hidden' }], 2, t + 1100, 'linear', 'forwards');
          t += 1100;
        }
        // scroll the thread up when the next bubble would fall below the visible area
        const bottom = b.offsetTop + b.offsetHeight + 12;
        if (bottom - shift > H) {
          const ns = bottom - H;
          h.A(li, [{ transform: `translateY(${-shift}px)` }, { transform: `translateY(${-ns}px)` }], 250, t, 'ease-out', 'forwards');
          shift = ns;
        }
        h.show(b, t);
        h.A(b, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.03)', offset: .65 }, { opacity: 1, transform: 'none' }], 260, t, 'ease-out');
        h.sfx(m.me ? 'pop' : 'ding', t);
        t += m.me ? 700 : 800;
      });
      return t + 1200;
    }
  });
})();
