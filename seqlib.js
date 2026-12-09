/* Sequence: your clip, its words, and the graphics placed on what you say. Used by sequence.html
   (preview) and export.mjs (one file per graphic). Works in the browser and in Node.

   A sequence file (JSON):
   {
     "video": "my-clip.mp4",                 // your footage, a path next to this file or absolute
     "words": "my-clip.words.json",          // from: node transcribe.mjs my-clip.mp4
     "beats": [{
       "from": "HappyWan",                   // the graphic starts on this word ...
       "to": "2.5",                          // ... and exits after this word (leave out: it runs its own length)
       "why": "names a new model and its price, so a reveal with a compare",
       "beat": { "type": "reveal", "name": "HappyWan", ... },
       "sync": { "name": "HappyWan", "result": "cheaper" }   // each moment of the graphic lands on a word
     }]
   }
   A word reference is the word's text (the first match at or after the beat start, case and punctuation
   ignored), "#12" (word number 12, counted from 0) or "@4210" (ms into the clip). */
(function (root) {
  const LEAD = 120;   // a graphic starts this many ms before its first word, so it is in place as you say it
  const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}.]/gu, '').replace(/\.$/, '');
  const find = (words, ref, after = 0) => {
    if (ref == null || ref === '') return null;
    if (typeof ref === 'number') return { start: ref, end: ref };
    const r = String(ref).trim();
    if (/^@\d+$/.test(r)) { const t = +r.slice(1); return { start: t, end: t } }
    if (/^#\d+$/.test(r)) { const w = words[+r.slice(1)]; return w ? { start: w.start, end: w.end } : null }
    const want = norm(r).split(/\s+/)[0];
    const w = words.find(x => x.start >= after - 50 && norm(x.w).startsWith(want)) || words.find(x => norm(x.w).startsWith(want));
    return w ? { start: w.start, end: w.end } : null;
  };
  // resolve every beat to absolute times; problems are listed, never guessed around
  const resolve = (seq, words) => {
    const out = [], problems = [];
    (seq.beats || []).forEach((b, i) => {
      const f = find(words, b.from);
      if (!f) { problems.push(`beat ${i + 1}: start word "${b.from}" not found`); return }
      const start = Math.max(0, f.start - LEAD);
      const t = b.to != null ? find(words, b.to, f.start) : null;
      if (b.to != null && !t) problems.push(`beat ${i + 1}: end word "${b.to}" not found`);
      const sync = {}, anchors = {};
      for (const [k, v] of Object.entries(b.sync || {})) {
        const w = find(words, v, f.start);
        if (w) { sync[k] = w.start - start; anchors[k] = w.start } else problems.push(`beat ${i + 1}: sync "${k}" word "${v}" not found`);
      }
      const beat = Object.assign({}, b.beat, { sync, footStart: start });
      if (t) beat.out = t.end + 200 - start;
      out.push({ i, start, end: t ? t.end + 200 + 450 : null, why: b.why || '', beat, anchors, from: f.start });
    });
    return { beats: out, problems };
  };
  root.WPSEQ = { resolve, find, norm, LEAD };
})(typeof window !== 'undefined' ? window : globalThis);
