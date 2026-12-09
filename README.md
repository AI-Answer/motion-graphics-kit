# Warm paper style kit

A motion-graphics and editing style for talking-head YouTube videos. It was rebuilt from [this reference video](https://www.youtube.com/watch?v=AsvN_feasyY) and made reusable. You do not edit fixed text. You give a component your words, and it builds the graphic in this style.

## Open the board

1. Run this command in this folder:
   ```bash
   python3 -m http.server 4520
   ```
2. Open http://localhost:4520 in Chrome.
3. Change the dials and the text fields. Every graphic updates at once.

To see graphics on your own clip, synced to what you say, use the sequence preview (next section).

## See graphics on your clip (sequence preview)

The sequence preview plays your clip with the graphics on top. Each graphic starts on a word you say, its moments land on words, and it exits after a word. Real sound effects play. A side panel lists each graphic, why it was chosen, and the words it lands on.

1. Transcribe your clip on this computer. It needs ffmpeg and whisper.cpp (`brew install whisper-cpp`) with a model file (set `WHISPER_MODEL`). Nothing leaves your computer.
   ```bash
   node transcribe.mjs my-clip.mp4
   ```
   This writes `my-clip.words.json`: every word with its start and end in ms.
2. Write `my-clip.sequence.json` next to the clip. An agent writes it from the words and the rules in this README.
   ```json
   {
     "video": "my-clip.mp4",
     "words": "my-clip.words.json",
     "beats": [{
       "from": "<first word>", "to": "<last word>",
       "why": "<one line: what is said and why this graphic shows it>",
       "beat": { "type": "reveal", "name": "<name>", "logo": "<path>" },
       "sync": { "name": "<word>", "compare": "<word>", "result": "<word>" }
     }]
   }
   ```
   - `from`: the graphic starts 120 ms before this word.
   - `to`: the graphic exits 200 ms after this word ends. Leave it out to let the graphic run its own length.
   - `sync`: each moment of the graphic lands on a word. The moments of each scene are in its `moments` list in `components/scenes.js`.
   - A word is its text (the first match at or after `from`, case and punctuation ignored), `#12` (word number 12, from 0) or `@4210` (ms into the clip).
3. Start the preview:
   ```bash
   node preview.mjs my-clip.sequence.json
   ```
4. Open http://localhost:4530. Space plays and pauses. Click a graphic, a word or the track to jump there.
5. Edit the sequence file and reload the page to see the change. Words that are not found show as a warning at the top. The preview never guesses a time.

### Real logos and people, by name

Do not look for files. Write what to show, and the kit fetches it:

| Write | You get | From |
|---|---|---|
| `@logo:Anthropic` | the brand's mark | lobe-icons (AI brands), then simple-icons (3,000+ brands), then the logo on Wikidata |
| `@logo:Higgsfield (higgsfield.ai)` | the same, and when no library has the brand, the app icon from its own site | the brand's site |
| `@photo:Jack Ma` | a photo of the person, cut out with a white outline ready, head and shoulders | Wikimedia Commons (licensed photos), cut out on this computer with macOS Vision |
| `@image:Alibaba Group` | the main photo of a thing or place, as is | Wikimedia Commons |

- Use a Wikidata id when a name is ambiguous: `@photo:Q1137062`.
- Files are fetched once into `library/` with `library/index.json` (source, licence, credit line). Every later video reuses them.
- `node assets.mjs my-clip.sequence.json` fetches everything a sequence names and writes `my-clip.credits.txt`. Paste it into the video description: CC BY photos require the credit.
- The preview and the export resolve names by themselves. When nothing is found, the preview shows a warning and the graphic shows the first letter instead.
- Cutouts need macOS 14 or later. On other systems, give a PNG path.

### Editor rules: what to show for what is said (for the agent)

Write the sequence like an editor who listened to the whole clip, not like a tool that tags every noun.

1. Read the whole transcript first. Mark what the clip is about: the people, companies and products it names, the numbers, the comparisons and the one sentence that is the point.
2. Show what is named, when it is named. The graphic's main moment lands on the word (`sync`).
3. Pick the graphic by what is said:

   | What is said | Graphic |
   |---|---|
   | A person the next few seconds are about | `person`, `@photo:Full Name`, their company as `@logo:` in the tag |
   | A company, product or model being introduced | `reveal`, `@logo:Name`, the line is what it is in the speaker's words |
   | A number against another number | `reveal` with compare rows, the result lands on the word that states the difference |
   | Several items in a row | `orbit` or `float` |
   | Two options side by side | `split` |
   | The sentence that is the point of the section | `focus` |
   | A dry joke about a person | `person` with mode `deadpan`; the note is the speaker's own words |

4. Not every name. A name said once in passing gets nothing. A name the next 5 seconds are about gets a graphic.
5. Leave the speaker clean. At most one graphic every 6 to 10 seconds, and at least 2 seconds of clean footage between two graphics.
6. Words on screen come from the transcript, shortened. Never invent a line, a number or a role. Leave a field empty when the speaker did not say it and it is not a plain fact about the person (for example their company).
7. Every beat has a `why`: what is said, and why this graphic shows it.
8. Names, not paths: `@logo:`, `@photo:`. When a lookup fails, use the parent brand (`@logo:ByteDance` for Seedance) or leave the logo empty.

To export one graphic of the sequence, copy its `beat` and add `"footage"` (your clip), `"footStart"` (the graphic's start in ms), `"sync"` and `"out"` as ms from that start. Then run `export.mjs`.

## Files

| File | What it is |
|---|---|
| `index.html` | The style board. Every dial (colour, type, motion, camera, sound) restyles every graphic live. Every graphic has its own text fields. "Copy style" exports the tokens. |
| `tokens.js` | The decided style. Paste the board's "Copy style" output here to make it the default. |
| `kit.js` | The runtime: tokens to CSS variables, animation helpers, backgrounds, footage layer, sound cues, `render`, `seek`. |
| `kit.css` | Shared stage rules and text roles. |
| `scene.js` | The scene runtime: the world behind the graphics, a camera with depth of field, footage treatments, your cutout, and visual pieces (glass tiles, cutouts, windows, bars, rings). |
| `components/*.js` | One `WP.add({...})` per graphic. `scenes.js` holds the five scenes with a camera. `core.js` holds the first seven captions and cards. `captions.js`, `cards.js` and `frames.js` hold the rest. `camera.js` holds the camera grammar and the demo showcase. |
| `render.html` | Renders one beat full size at 1920x1080 from JSON in the address. |
| `export.mjs` | Exports one beat as a ProRes `.mov` for your editor, with the sound effects mixed in, plus a `.cues.json` with the sound-effect times. Graphics over footage export with alpha. |
| `sfx/` | The real sound effects (Pixabay Content License, see `sfx/CREDITS.md`). `SOUNDS` in `kit.js` maps each cue kind to a file and a level. |
| `transcribe.mjs` | Turns your clip into word times (`.words.json`) on this computer, with whisper.cpp. |
| `sequence.html`, `seqlib.js`, `preview.mjs` | The sequence preview: your clip plus graphics placed on your words, with sound and the reason for each graphic. |

## Export a graphic for your edit

1. Write the beat with your own words, for example `{"type":"keyword","k":"<your keyword>","s":"<the rest of your sentence>"}`. Copy it from the board with "Copy beat".
2. Run this command in this folder. It needs Google Chrome and ffmpeg. The last number is the frame rate. Leave it out to use your footage's frame rate (or 30 when there is no footage).
   ```bash
   node export.mjs beat.json keyword.mov 30
   ```
3. Put `keyword.mov` on the track above your footage. Captions are transparent (ProRes 4444). Cards are opaque (ProRes 422 HQ).
4. The sound effects are already in the `.mov` (one audio track). To place your own sounds instead, mute that track and use the times in `keyword.cues.json` (ms from the start of the graphic).

To use a style you changed on the board, paste "Copy style" into `tokens.js` first, or add `"tokens": {...}` to the beat.

**Scenes with your footage.** A scene needs your clip. Add these fields to the beat:
- `"footage": "/absolute/path/clip.mp4"`: the stretch of your video that the scene sits on. Cut it to the scene's length first.
- `"matte": "/absolute/path/cutout.png"` (a PNG with alpha for a still shot; a `.webm` with alpha for a moving one, which is not tested yet): you, cut out of that same clip. It is needed only for graphics behind you. Export it from CapCut (Remove background), Premiere or DaVinci (Magic Mask). The kit does not make cutouts.

`export.mjs` serves local paths to the page by itself and seeks the video frame by frame. Scenes export opaque (ProRes 422 HQ), because they contain your footage. Put the `.mov` in place of that stretch of your clip.

## Make a new graphic (for agents)

1. Pick the component that fits what is said (see the catalog below). Use the component's `use` line as the rule for when to pick it.
2. Write a beat: `{"type": "<id>", "<field>": "<value>", ...}`. Leave out fields to keep their defaults. Use only words from the script. Do not invent claims or numbers.
3. Open `render.html#<url-encoded beat JSON>`. Options:
   - `?t=<ms>` freezes the graphic at that time, for frame capture.
   - `?clear=1` drops the stand-in footage and makes the page transparent, for overlay export.
   - `?saved=1` uses the style saved in the board, not `tokens.js`.
   - A beat can carry `"tokens": {...}` to override the style for that beat only.
4. After the page loads, `window.WP_END` is the length in ms, and `window.WP_CUES` lists the sound cues (`[{kind, at}]`) for the edit.
5. To capture frames, use headless Chrome at 1920x1080 with `?t=` stepped at the frame rate. Every animation is a Web Animation that `WP.seek` can freeze, so frames are deterministic.

To add a new component, copy one in `components/core.js`. Rules:
- Read the look only from CSS variables.
- Create every animation at build time with a delay. Do not use timers.
- Make every word the viewer reads a field.
- Return the end time in ms.

## Per-graphic overrides

Every dial on the board is global. To change one graphic only, open "This graphic only" on its card. Every dial is there: for example blur 0 for this graphic, or another accent colour. The card shows how many dials you changed. "Clear" goes back to the global style.

In a beat, the same thing is `"tokens": {"blur": 0, "accent": "#2F6FEB"}`. It changes this beat only.

The `blur` dial (0 to 2) scales every blur in the kit: depth of field, motion blur, footage blur and the blur in the entrances. 0 turns all blur off.

## Scenes (for agents)

Scenes are the visual layer of the kit: a world, a camera that moves through it, your footage treated as one layer of it, and real assets. Use a scene when you name a product, compare things, count through a list, or make one point land. Use a caption when a word is enough.

**Depth model** (`scene.js`)
- A scene is a stack of layers. `S.layer(z)` makes a full-stage layer at depth z. 0 is your footage. Negative z is nearer the camera, positive z is further away.
- Lay out each layer in stage pixels as it looks at rest. The camera then moves: x and y pan, z moves forward, `focus` picks the depth that is sharp.
- Near layers move more than far ones (parallax). Layers away from the focus blur: `dof` px per 500 depth units past a ±150 sharp zone, times `blur`. `maxBlur` caps one layer, for example the world, so dust stays visible.
- Camera moves use `cubic-bezier(.6,0,.15,1)`: the camera leaves at once and lands softly. A symmetric slow start reads as a dead pause. A sideways move longer than 300 px gets motion blur in the middle. After the last move the camera keeps creeping forward, so the frame never freezes.

```js
const S = h.scene(g);
const W = S.layer(1500, '', { maxBlur: 2 }); h.world(W, { dur: end });
const P = S.layer(0), G = S.layer(-150);
const p = h.plate(P, G);                           // your footage on P, your cutout on G
h.veil(p, { region: 'right', edge: 40, blur: 26, darken: .45, at: 120 });
const t = h.tile(G, { x: 1500, y: 330, size: 220, name: 'Product' }); h.flyIn(t, 300);
S.start({ focus: 0 }).move(2500, { ...S.aim(-60, 2300), focus: -60 });
return S.run(end);
```

**Helpers** (all on `h`)

| Helper | What it does |
|---|---|
| `world(layer, {dur, seed})` | Dark base in `world`, drifting glows in `worldGlow` and the accent, dust (`dust`). Wider than the frame, so the camera can pan. |
| `scene(parent)` | Returns `S`: `layer(z, cls, {maxBlur})`, `aim(z, px, py)` (camera x/y that centres a point of layer z), `start(state)`, `move(at, state, dur, ease)`, `run(end)`. |
| `plate(back, front)` | Your footage (or the stand-in) on `back`, your cutout on `front`. Returns `{has, cut, parts}`; `has` is false when there is no cutout. |
| `veil(plate, {region, edge, blur, darken, at, dur, out})` | Blurs and darkens part of the footage. `region`: full, left, right, top, bottom. `edge`: % of the frame from that side. |
| `toCard(plate, {x, y, w, h, at, dur, r})` | Shrinks the footage into a framed card with a glow border. |
| `push(plate, at, to, dur)` | Slow push into the footage. |
| `tile(layer, {x, y, size, img, name, num, fit})` | A glass logo tile centred on x, y. A square app icon with opaque corners fills the tile. A logo mark (transparent or wide) sits inside it on dark glass. `fit: 'cover'` or `'contain'` forces one. No image: the first letter of the name. `num` adds a number badge. |
| `cutout(layer, {x, y, h, img, flip})` | A person or object cutout (PNG with alpha). |
| `win(layer, {x, y, w, h, img})` | A screenshot in a glass window. No image: a plain window. |
| `bars(layer, rows, {x, y, w, at})` | Bars that grow, the largest value fills w. Rows: `{name, value, img, label, hi}`. Returns the end time. |
| `ring(layer, {x, y, r, frac, at, dur})` | A progress ring. |
| `flyIn(el, at, {from, dx, dy, blur, dur})` | The default entrance for scene pieces: from small, low and blurred to sharp. |
| `float(el, at, amp, dur)` | A slow idle float, so pieces never freeze. |
| `rows(text, n)` | Parses lines of `a \| b \| c` into arrays of n fields. |

**Timing for scenes.** Measured frame by frame on Austin Marchese's videos at 25 fps, and on this kit's renders.
- An entrance takes 6 to 9 frames (240–360 ms). A tile slides in from the side or rises a little. It does not zoom up from small.
- Explanation text appears word by word (`h.wordsIn`, 90 ms per word), not letter by letter.
- The whole first reveal (tile, name, line, badge) is in place within about 0.7 s.
- Never leave the frame empty. When the camera travels to the next stop, that stop starts building at 40 % of the move.
- Something always moves: the camera creeps, tiles float, the world drifts. A hold is never a freeze.
- A scene ends 1.2–1.4 s after its last element lands. The editor trims the rest.
- Export at your footage's frame rate. `export.mjs` reads it from the `footage` file when you give no fps. A 23.976 fps clip exported at 25 fps repeats a frame every second, and that reads as stutter.

**Exits and sync** (every scene)
- Every scene exits by itself. The camera returns to the start in 450 ms, graphics shrink to 96 % and fade in 220 ms, the blur clears, a card grows back to full frame, and a soft `swish` plays. Austin's exits take about 5 frames.
- `beat.out` (ms): the exit starts here. Without it, the exit starts when the scene ends. `beat.exit: false` turns the exit off.
- `beat.sync` (`{moment: ms}`): when each moment lands, in ms from the beat start. The sequence preview fills it from your words. Each scene lists its moments in `moments`, for example reveal has `name`, `line`, `badge`, `compare` and `result`.
- In a component, `h.at('result', def)` returns the synced time of a moment, or `def` when the beat has none. Schedule from it, and keep the scene's own minimum gaps, so a fast speaker never makes elements overlap.
- `beat.footStart` (ms): the footage starts this far into the clip, so a scene shows the same moment as your clip.

**Rules for scenes**
- Assets come from the user or from official sources: logos, screenshots, cutouts. Never generate or redraw them. With no logo, the tile shows the first letter. See "Get real assets" below.
- One accent per scene, as in captions: the name, the winning bar, or the current item.
- Graphics that sit behind you go on a layer behind the cutout (`front` of `plate` is in front of them). Without a cutout, put graphics beside you, not on you.
- Keep text 40 px or more inside the frame. The camera creep scales the layers by a few %.
- Scene tokens: `world`, `worldGlow`, `dust`, `dof`, `blur`, `camDur`.

## Get real assets

Logos, icons, photos and cutouts go in any image field as a local path or a URL. In compare rows and item lists, a path in the image column also works. Where to get them:

| Need | Source | Notes |
|---|---|---|
| Brand logo | The `media-use` skill (from Samin12/skills): `npx hyperframes media-use resolve --type logo --entity <brand> --intent "<brand> logo" --project .` | Free. Tries svgl, then simple-icons, then the GitHub org avatar, then the site favicon. Official marks only, never redrawn. |
| AI model logo (Kling, Hailuo, Runway, Sora, Qwen, Gemini, Claude…) | [lobehub/lobe-icons](https://github.com/lobehub/lobe-icons), `packages/static-svg/icons/<name>-color.svg` | About 1,000 AI brands. On 2026-12-09 it had no Higgsfield, Seedance or Veo. For those, use the company's press kit or site. |
| Logo or app icon not in those | The company's press or brand page | Save the PNG or SVG next to the beat. |
| Icon or stock photo | `media-use resolve --type icon` / `--type image` | Needs the HeyGen CLI signed in (free path). |
| Cutout of you or a person | `npx hyperframes remove-background clip.mp4 -o you.webm` (or `photo.jpg -o person.png`) | Runs on your Mac (u2net). The first run downloads the tool and its model. CapCut, Premiere or DaVinci work too. |

## Structure of a graphic (for agents)

The kit holds the style, not content. The field defaults are slot names ("Keyword", "Option A"). The words always come from the video's own script. Never copy text from the reference video.

**Stage and layers**
- Every graphic is built on a 1920x1080 stage (`.wp-stage`). All positions are stage pixels.
- Layers, back to front: footage (`.wp-cam` > `.wp-foot`), vignette (`.wp-vig`), grain (`.wp-grain`), graphic layer (`.wp-g`). A full-screen card paints its own page with `h.bg(g, 'paper' | 'globe' | 'digits' | 'contour')`.
- Graphics over footage leave the footage free in the middle. Captions sit in the lower left beside the speaker, or right of the speaker. Chapter tags sit in the bottom left.

**Text roles** (in `kit.css`). Use a role class. Do not set fonts by hand.

| Class | Role | Look |
|---|---|---|
| `.wp-kw` | The one word or number the viewer must remember | Italic serif, accent colour, `--keywordSize` |
| `.wp-line` | The rest of the sentence, under the keyword | Sans 500, `--lineSize`, `--onFootage` |
| `.wp-head` | Headline on a page | Serif 400, `--headSize`, `--ink` |
| `.wp-kick` | Small label above a headline | Mono, uppercase, tracked, accent |
| `.wp-card` | A box on a page | `--card` fill, `--ruleStrong` border, `--radius` |

- One accent element per graphic: the keyword, the number, the winning value or the active node. Everything else is ink, white or muted.
- Place text by its baseline with `h.base(el, y)`, so lines line up across graphics.
- Serif carries meaning; sans carries explanation; mono carries labels and data.

**Motion grammar** (in `kit.js` and `tokens.js`)
- One curve pair for everything: entrances use expo out `cubic-bezier(.16,1,.3,1)`, exits use `cubic-bezier(.7,0,.84,0)`. The helpers map `'ease-out'` and `'ease-in'` to these. Never use linear motion for an entrance.
- Entrances are short: 170–320 ms per element. A keyword pops (`h.pop`) or rises out of a mask (`h.mrise`). Cards fade up `rise` px over `fadeDur`.
- Staggers are tight: `wordGap` (40 ms) between words, about 100 ms between rows. Several words land almost together, not one by one.
- Type-on (`h.type`) is for the explanation line, never for the keyword. A line never takes longer than `typeMax` (700 ms) to type, however long it is.
- Order inside a graphic: the accent element lands first, then the explanation follows. The viewer reads the important word before the rest.
- Nothing freezes. A full-screen card scales up by `drift` % over its whole length. Video in a media slot keeps playing.
- Exits are faster than entrances (110–250 ms), or a hard cut.
- Each visible event gets a sound cue (`h.sfx`). See the table under "Editing grammar".

## Editing grammar

Sources: a Gemini watch of the full video with audio, in five 2.5-minute pieces, and my own frame measurements. Each claim says which.

**Camera on the speaker**
- Shots hold still. Emphasis comes from a hard cut to a closer framing and back, about every 4 to 8 seconds in talking sections. Source: Gemini, all five pieces.
- Three framings: wide (full body on the sofa), medium (chest up) and close (face). Source: frames.
- Measured: no slow push-in inside the shots checked at 186–195 s and 451–457 s. Between 189 s and 190 s there is a hard cut of about 1.1×. Gemini said "slow push-ins" for 2 of 5 pieces, but the measurement does not show them. So `pushIn` is 1 (off) by default, and the dial stays for your own taste.
- Use the `camera` component and the `punchIn` token.

**Look**
- Warm, saturated grade with orange practicals, a shallow depth of field, and light film grain throughout. Source: Gemini, all five pieces.
- A soft corner vignette. Source: Gemini, 3 of 5 pieces; not measured.
- Tokens: `grain` 0.06, `vignette` 0.25.

**Music**
- A lo-fi hip-hop or electronic bed runs under the whole video and ducks clearly under speech.
- It switches to upbeat electronic or synth music for showcase reels and montages, then returns to the lo-fi bed.
- It swells at the intro and at section changes.
- Source: Gemini. The music was not identified.

**Sound effects, mapped to graphic events.** The components already place these cues.

| Event | Sound |
|---|---|
| Caption, number, bubble or row appears | soft pop |
| Chapter title card, paper card, texture cut | paper rustle or rip, whoosh on the first cut |
| Transition into a reel or B-roll burst | whoosh |
| UI click, subscribe click | mouse click |
| Subscribe bell, notification, "Round two" card | ding or bell |
| Prompt typing | keyboard typing |
| Punchline word ("that changes everything") | bass thud |
| Red X marks | glitch or static |

The board, the preview and the export play real files from `sfx/`. `SOUNDS` in `kit.js` sets the file and level of each kind:

| Kind | File | Level |
|---|---|---|
| `pop` | pop.mp3 | 0.45 |
| `whoosh` | whoosh-short.mp3 | 0.55 |
| `swish` (exits) | whoosh-short.mp3 | 0.28 |
| `click` | click.mp3 | 0.6 |
| `ding` | notification.mp3 | 0.4 |
| `type` | typing.mp3 | 0.35 |
| `thud` | impact-bass-1.mp3 | 0.7 |
| `glitch` | glitch-1.mp3 | 0.35 |
| `sparkle`, `riser`, `chime` | sparkle.mp3, riser.mp3, chime.mp3 | 0.4 |

`paper` has no file yet and plays a synthesized stand-in. The same kind twice within 120 ms plays once.

The public repository does not include the mp3 files, because the Pixabay licence does not allow distributing them on their own. Copy them into `sfx/` from the `media-use` skill (`audio/assets/sfx/`) or download them from Pixabay with the names in the table. Without the files, the kit plays synthesized stand-ins and the export has a silent track.

Rules for sound:
- A sound marks an event the viewer must notice: a name lands, the camera travels, a result lands. It does not mark every element.
- One sound per event. Do not stack a pop on a whoosh at the same time.
- The punchline (the result) gets the `thud`. Use it once per graphic at most.

**Screen recordings and demos**
- Full-screen UI recordings, 2 to 7 seconds each.
- The camera zooms toward the control being used, the control gets a glow ring, and a cursor clicks it (`screen`).
- A finished result is shown big on a light page with a small title, and the speaker in a circle on the corner (`showcase`).
- Phone conversations use a phone mock (`phone`).
- Source: frames and Gemini.

**Chapters and pacing**
- A big question opens a chapter with a full-screen title card. The title types on while the background hard-cuts through textures every half second. Source: frames at 672–678 s (`title`, question style).
- A named section ("The hurdle") opens on one held background. The name lands, then the promise line types. Source: frames at 85–90 s (`title`, keyword style).
- Her backgrounds are photographs. The built textures are print craft (grain, halftone, torn paper, riso ink) and do not imitate photos. For a photographic look, put your own images in the `bgs` field.
- In explanation sections, a graphic or text change comes every 3 to 5 seconds.
- B-roll inserts last 2 to 5 seconds.
- The intro is a fast paper-collage montage with cuts of about 0.5 s. That intro collage is a separate look and is not in this kit.
- Source: Gemini and frames.

## Fonts

Headlines (keywords, names, titles, big numbers) use the **headline font**. Lines, tags and labels use the **text font**. A **type preset** sets both, with the headline weight, width, capitals and size. Pick one under Type on the board, or set `type` and the `display…` tokens in `tokens.js`. One graphic can use its own preset under "This graphic only".

| Preset | Headline | Text font |
|---|---|---|
| `archivo` (default) | Archivo Expanded, 800, capitals | Archivo |
| `clash` | Clash Display, 700, capitals | General Sans |
| `montserrat` | Montserrat, 800, capitals | Montserrat |
| `panchang` | Panchang, 800, capitals | Satoshi |
| `serif` | Newsreader italic (the first look) | DM Sans |

- All are free for commercial use, video included. Archivo and Montserrat load from Google Fonts. Clash Display, General Sans, Panchang and Satoshi load from Fontshare (ITF Free Font License).
- Capitals need less size and a wider gap between words: `displayScale` sets the size, and the gap widens by itself.
- To add a font, add it to `FONT_URL` in `kit.js` (Google Fonts name, or `fs:<fontshare-slug>@<weights>`), then add a preset to `TYPE`.

## Catalog

<!-- catalog: from the use and fields of components/*.js -->

### Scenes with a camera

| id | Name | When to use | Fields |
|---|---|---|---|
| `reveal` | Product reveal | Introduces a product, tool or model. Part of your footage blurs, its logo flies in as a glass tile with the name and what it is. With two or more compare rows, the camera then travels to bars that show the difference. Rows: name \| value \| logo URL \| label on the bar. | `name`, `line`, `logo`, `badge`, `badgeLogo`, `side` (right/left), `edge`, `rows`, `result` |
| `orbit` | Item orbit | Counts through a list. Numbered glass tiles sit on a dashed arc; the arc turns to bring the current item forward while the others fall out of focus. One beat per item; "Comes from" is the item before. | `items`, `active`, `from`, `line`, `word` |
| `focus` | Blur and focus | Pushes the frame back so one point can land: part or all of the background blurs and darkens, the point builds over it, and you can shrink into a framed card in the corner. | `text`, `region`, `amount`, `darken`, `you`, `img` |
| `split` | You and cards | Explains two or three things beside you: your footage shrinks into a framed card on the left, a title bar and tagged cards build on the right. | `title`, `cards` |
| `float` | Things around you | Shows who or what you are naming: logos as glass tiles or people as cutouts float in beside you, in front of you or behind you (behind needs your cutout). | `items`, `labels`, `punch` |

### On your footage

| id | Name | When to use | Fields |
|---|---|---|---|
| `keyword` | Keyword caption | Names the idea you are saying in one or two words, with the rest of the sentence as a quiet line under it. Lower left, beside you. | `k`, `s` |
| `stat` | Stat caption | Lands one number from what you say, with a short word above and the meaning below. | `a`, `n`, `b` |
| `echo` | Echo answer | Answers a question you just asked in one or two words. The first word rises with ghost copies trailing it, then the rest of the phrase lands. Right side, beside you. | `word`, `phrase` |
| `annotate` | Annotation arrow | Labels a person or a thing in the shot with a short hand-drawn arrow. Set X and Y to put the label beside the target. | `label`, `dir` (points left/points right), `x`, `y` |
| `corner` | Corner tag | A quiet chapter tag at the bottom left that stays while a screen recording or B-roll plays. | `text` |
| `subscribe` | Subscribe pill | Asks for the subscribe while you say it: your channel handle and a button, a cursor clicks it, then it likes the video and rings the bell. | `handle`, `btn`, `likes`, `avatar` |
| `comment` | Typed comment | Asks for a comment: an outlined pill types what a viewer would write, then turns into a comment button. | `text`, `btn` |

### Full-screen cards

| id | Name | When to use | Fields |
|---|---|---|---|
| `title` | Chapter title card | Opens a chapter full screen. The title types on while the background hard-cuts through textures every half second, and the text colour changes with each one. Question style for a big question (backgrounds cut). Keyword style for a two-word name with a promise line, on one held background. | `t`, `s`, `mode` (question/keyword), `bgs`, `cut` |
| `flow` | Flow diagram | A process from input to output on a paper page, one node per spoken step. In each box the first line is the title, the second the label. | `h`, `in`, `en`, `b1`, `b2`, `out` |
| `table` | Comparison table | Two options compared row by row; each row appears when you reach it. One row per line: label / first / second. Add [11%] after a value for a bar, and *stars* to mark a value red. | `k`, `h`, `ca`, `cb`, `rows` |
| `strike` | Strike-out card | Crosses out two things people think they need, with a hand-drawn red X stamped over each. | `h`, `i1`, `i2` |
| `vs` | VS split screen | Puts two sides head to head: one half each, a thin line between them, and a big VS. dropping into the middle. | `l`, `r`, `w` |
| `compare` | Side-by-side compare | Shows the same thing made two ways, side by side, with a value under each; the winner gets an accent border. | `la`, `lb`, `va`, `vb`, `win` (left/right/none), `ma`, `mb`, `page` (digits/contour) |
| `media` | Inset media card | Puts one clip or photo on the textured page: a stack of paper prints that pops in, or one large rounded card. | `m`, `style` (stack/rounded), `page` (digits/contour/paper) |
| `phone` | Phone chat | A text conversation on a phone, one bubble at a time, with a typing indicator before each reply. Lines starting with "me:" are yours. | `n`, `msgs` |

### Screens, camera and frames

| id | Name | When to use | Fields |
|---|---|---|---|
| `screen` | Screen focus | Points at the one button that matters in a screen recording: the shot zooms in on it, a glowing ring marks it and a hand clicks it. Paste a screenshot and give the button position in %, or leave it empty for a stand-in dialog. Dialog text: first line is the address line, the rest are paragraphs. | `img`, `text`, `btn`, `btn2`, `fx`, `fy`, `zoom` |
| `viewfinder` | Camera viewfinder | Frames a picture as if through a camera: corner brackets, a blinking REC dot and a running timecode. A word before the picture, then the picture rises in with a second word. On the dark page it shows your image (or a flat sun-over-hills stand-in); over footage it frames you. | `w1`, `w2`, `rec`, `tc`, `spec`, `img`, `bg` (Dark page/Footage) |
| `hud` | Colour HUD | A loud motion-reel beat on a full colour field: thin corner marks, tiny mono labels, a progress line, a glowing shape that morphs while dots orbit it, and you in a tilted inset card. Labels: one per line, top left, top right, bottom left, bottom right; a timecode in a label counts up. | `c`, `labels`, `img` |
| `step` | Step header | Opens a numbered step of a demo: "Step #1" in large italic, a logo chip and a label chip (for example the model you use), and a prompt bar that types the prompt. On a cream page, or over light top-down footage. | `t`, `chip`, `p`, `logo`, `bg` (Cream page/Footage) |
| `camera` | Punch-in cut | How the camera moves in this style: shots hold still, and emphasis comes from a hard cut to a closer framing and back, every 4 to 8 seconds. Grain and a soft vignette sit on all footage. Set the strength under Camera, look and sound. | `in`, `out` |
| `showcase` | Demo showcase | Shows a result you made (a render, a version, a screen) big on a light page with a short title above, and your face in a circle on the corner so you keep talking over it. | `t`, `media`, `face` (yes/no) |
