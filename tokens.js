/* The decided warm paper style. The style board writes changes to the browser only;
   paste the board's "Copy style" output here to make them the default for every graphic. */
window.WP_TOKENS = {
  // colour
  accent: '#D97757',      // keywords, numbers, dashed lines, highlights
  accentFill: '#D26E50',  // solid accent boxes and pills
  ink: '#161614',         // text on paper
  onFootage: '#FFFFFF',   // text over footage
  paper: '#FFFFFF',       // full-screen page
  cream: '#FAF8F5',       // textured page (digits, contour)
  card: '#FEFEFB',        // cards on the page
  rule: '#E3E3E1',        // thin lines and card borders
  ruleStrong: '#D4D4D1',  // stronger card borders
  muted: '#6B6B68',       // labels and secondary text
  strike: '#AA0000',      // hand-drawn crosses
  dark: '#1A1918',        // dark frames (viewfinder, screen surround)
  // type
  type: 'archivo',        // type preset (kit.js TYPE): archivo, clash, montserrat, panchang, serif
  display: 'Archivo',     // headline font: keywords, names, titles, big numbers
  displayWeight: 800,
  displayItalic: 0,       // 1 = italic headlines
  displayWidth: 125,      // % width, for fonts with a width axis (Archivo: 62 to 125)
  displayCaps: 1,         // 1 = headlines in capitals
  displayTrack: 0,        // letter spacing, em
  displayScale: 0.8,      // headline sizes are multiplied by this (wide capitals need less size)
  serif: 'Archivo',       // second text font: labels and quotes on cards
  sans: 'Archivo',        // text font: lines, tags, labels
  mono: 'JetBrains Mono',
  keywordSize: 137,       // keyword and number size, px at 1920x1080
  lineSize: 40,           // caption line size
  headSize: 88,           // page headline size
  radius: 16,             // card corner radius
  stroke: 3,              // line width
  // motion
  speed: 1,               // whole-style playback speed
  typeSpeed: 1,           // multiplier on every type-on speed
  typeMax: 700,           // ms: no line takes longer than this to type on, however long it is
  wordGap: 40,            // ms between popped words (one frame: both words land almost together)
  overshoot: 10,          // px a popped word overshoots
  rise: 20,               // px cards fade up from
  fadeDur: 250,           // ms for a card to fade up
  drift: 2,               // % a full-screen card slowly scales up while it holds, so it never freezes (0 = off)
  // scenes: a world behind the graphics and a camera that moves through it
  world: '#17110F',       // scene backdrop base colour
  worldGlow: '#7E3626',   // soft glow drifting in the backdrop
  dust: 0.5,              // drifting dust in the backdrop (0 = off)
  dof: 12,                // px of blur for a layer 500 depth units out of focus (depth of field)
  blur: 1,                // multiplier on every blur in the kit (0 = nothing is ever blurred)
  camDur: 750,            // ms for a camera move between two stops
  // camera and look (footage only)
  pushIn: 1,              // slow push-in scale over pushDur (1 = off; the reference holds every shot still)
  pushDur: 8,             // seconds
  punchIn: 1.25,          // scale of a hard cut to a closer framing
  vignette: 0.25,         // 0 to 1
  grain: 0.06,            // 0 to 1
  // sound
  sound: 0.6              // volume of the stand-in sound cues on the board (0 = off)
};
