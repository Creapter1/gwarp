/* gw-songmaker.js - the ZapWarp Song maker (moved out of app.html on 11 Dec 2026; ZapWarp 2D and ZapWarp 3D both load it).
   Load order: window.GW_SONG_HOST (the app's side), gw-song-library.js, this file. The page gives it an element
   #gwSongArrangerMount to build into; gw-perf.js (or songmaker.html) loads the gw-song-*.js add-ons after it.
   GW_SONG_HOST members (each optional): audioCtx() studio() voice() notScratch() toast(msg) confirm(title, text, ok, cancel)
   addSound(name, audioBuffer, meta) wavUrl(audioBuffer) openSpark(stem, fail) onStop(fn) standalone - see app.html #gw-song-host. */
(() => {
  'use strict';
  /* ===================================================================
     G-Warp Song maker (arranger) — v15.7.1
     Parts × stems grid, energy curve, chord progressions in any key.
     Genre (28) sets tempo, groove, bass line and instruments; Mood (16) sets
     major/minor, chords, brightness and energy; Theme (12) sets the song's
     energy shape and fills. Every stem can layer up to 3 instruments.
     Schedules on any BaseAudioContext: the same code drives live playback
     and the offline "save to sprite" render.
     =================================================================== */
  /* Claude (11 Dec 2026, owner: "strip out the Song maker ... so the 3D app can use it"): the Song maker lives in this file (moved
     out of app.html, the code unchanged), its melodies and song data in gw-song-library.js. Everything it needs from the app around
     it comes through window.GW_SONG_HOST (app.html, ZapWarp 3D and songmaker.html each give one) - see the end of this file. */
  const HOST = window.GW_SONG_HOST || {};
  const LIB_URL = 'https://creapter1.github.io/zapwarp/songmaker/gw-song-library.js', LIB_KEY = 'gw-song-library'; // the newest library (website)
  const LIB = songLibrary(); // gw-song-library.js + a newer copy cached from LIB_URL
  const by = id => document.getElementById(id);
  const IS = () => HOST.studio?.(), VOICE = () => HOST.voice?.(), NSC = () => HOST.notScratch?.();
  const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const ROMAN = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 };
  const MAX_LAYERS = 3;
  const ENERGY = [
    { id: 'quiet', label: 'Quiet', emoji: 'fa-moon', color: '#5b6fd6', level: 0 },
    { id: 'mid', label: 'Mid', emoji: 'fa-face-smile', color: '#2bc0a5', level: 1 },
    { id: 'intense', label: 'Intense', emoji: 'fa-fire', color: '#ff8c1a', level: 2 },
    { id: 'extreme', label: 'Extreme', emoji: 'fa-bolt', color: '#ff4d8d', level: 3 },
    { id: 'outro', label: 'Outro', emoji: 'fa-hand', color: '#7d86a8', level: 0 }
  ];
  const EN = Object.fromEntries(ENERGY.map(e => [e.id, e]));
  const ORDER = ['quiet', 'mid', 'intense', 'extreme'];
  const STEMS = [
    { id: 'melody', label: 'Melody', color: '#d65cd6', help: 'The tune you hum' },
    { id: 'backing', label: 'Backing', color: '#9966ff', help: 'Chords that fill the space' },
    { id: 'bass', label: 'Bass', color: '#4c97ff', help: 'Low notes you feel' },
    { id: 'drums', label: 'Drums', color: '#ffab19', help: 'The beat' },
    { id: 'fills', label: 'Fills', color: '#2bc0a5', help: 'Swooshes and crashes between parts' }
  ];
  // 30 sounds across 5 stems
  const CATALOG = LIB.instruments; // the sounds of each row (gw-song-library.js)
  /* v15.20.0 (Claude): the MODERN sound (teen / adult), the default. Owner: “it sounds like a baby kid, not like
     adult or teenager music”. What made it sound young: bright toy timbres (music box, square plucks), melodies
     up high (C4–C6), plain three-note chords, white-noise hi-hats, a bouncy sing-song rhythm and stiff timing.
     Modern: chords with 7ths (m7, maj7, 7), melodies an octave lower and less bouncy, darker instruments
     (FM bell, dark pluck, warm keys, wide pad), 808s that slide between notes, metallic hi-hats with rolls,
     crisper snares and claps, loose human timing, and a warm, dusty top end for lo-fi / boom bap / R&B / jazz.
     “Playful” keeps the old sound. */
  /* Claude (10 Dec, owner: "every song sounds the same ... almost every song uses the warm / white pad"): more sounds, all built-in
     synths (SYNTH2 / drum2 below), so Surprise me and the instrument lists have real variety. Added at the end: old songs keep theirs. */
  const MODERN_SWAP = { 'Music Box': 'Bell Synth', 'Pluck Synth': 'Dark Pluck', 'Synth Pad': 'Wide Pad', 'Rhodes Keys': 'Warm Keys' };
  const modern = () => S.sound !== 'classic';
  const DUSTY = ['lofi', 'boombap', 'rnb', 'jazz', 'sexydrill'];
  const specOf = (stem, name) => (CATALOG[stem].find(x => x[0] === name) || (stem !== 'drums' && stem !== 'fills' && (IS()?.instruments || []).some(i => i.name === name) ? [name, 'studio:' + name] : null) || CATALOG[stem][0])[1]; // v15.54.0: any Instrument Playground voice (Create Melody)

  /* ---------- grooves: 16 steps per bar, [mid, intense, extreme] ---------- */
  const E8 = [0, 2, 4, 6, 8, 10, 12, 14], E16 = [...Array(16).keys()], OFF = [2, 6, 10, 14], FOUR = [0, 4, 8, 12];
  const PATTERNS = LIB.drumPatterns; // [mid, intense, extreme] steps per drum (gw-song-library.js)
  const BASSLINES = LIB.basslines; // [step, length, role]  roles: r root, 3 third, 5 fifth, 8 octave, 7 flat seven
  const RHYTHMS = LIB.rhythms; // melody: 16th steps across 2 bars and lengths
  const GENRES = LIB.genres.map(([id, label, family, bpm, swing, drums, bass, rhythm, layers]) => ({ id, label, family, bpm, swing, drums, bass, rhythm, layers }));
  const GENRE = Object.fromEntries(GENRES.map(g => [g.id, g]));
  const MOODS = LIB.moods.map(([id, label, emoji, mode, progs, bpmMul, rest, bias, bright]) => ({ id, label, emoji, mode, progs, bpmMul, rest, bias, bright }));
  const MOOD = Object.fromEntries(MOODS.map(m => [m.id, m]));
  const q = 'quiet', m = 'mid', i2 = 'intense', x = 'extreme', o = 'outro';
  const THEMES = LIB.themes.map(([id, label, emoji, shape, fills]) => ({ id, label, emoji, shape, fills }));
  const THEME = Object.fromEntries(THEMES.map(t => [t.id, t]));
  /* Claude (9 Dec, owner: "the theme will be essentially the best thing ever ... a scary game needs to sound very scary, a cinematic
     or an anime action super cool and high energy"): a theme used to change only the energy shape and the fills, so every theme
     sounded the same (measured: same speed, same beat, same loudness all through). Now a theme also steers the speed, the
     instruments, the beat, the bass, the pads, the tune and how quiet the calm parts are, and every mood has its own feel too.
     THEME_FEEL / MOOD_FEEL are keyed by id; an id they do not know plays neutral (the genre + mood alone).
       bpm: [speed x, slowest, fastest]          beat: the beat of Mid / Intense / Extreme parts (BEATS below)
       bass: how the bass plays (BASS_STYLE)      pad: 'hold' = chords held, 'low' = held an octave lower (a drone)
       mel: { oct: tune up/down (semitones), keep: +/- notes per part, rhythm: the tune's rhythm (RHYTHMS) }   lv: louder / softer rows
       br: brighter / darker sound   inst: instruments per row ('*' = the genre's own)   dyn: loudness of Quiet / Mid / Intense / Extreme parts
       minor: a major mood plays in minor (Happy I-V-vi-IV -> i-V-VI-iv)   mm: the home chord gets the dark minor-major 7th
       hits: sudden impacts with a dissonant high sting in calm parts */
  const NO_THEME = 'none'; // "No theme": the style comes from the genre + mood; the energy shape is random (from the seed)
  const THEME_FEEL = {
    horror: { bpm: [0.8, 60, 96], beat: ['off', 'pulse', 'half'], bass: 'pedal', pad: 'low', mel: { oct: 12, keep: -3, rhythm: 'sparse' }, lv: { melody: 1.35, backing: 1.5, bass: 0.6 }, br: 0.85, inst: { melody: ['Music Box'], backing: ['String Ensemble', 'Wide Pad'], bass: ['Sub Bass'] }, dyn: [0.42, 0.62, 0.85, 1], minor: 1, mm: 1, hits: 1 },
    cinematic: { bpm: [0.92, 72, 140], beat: ['off', 'toms', 'epic'], bass: 'swell', pad: 'hold', mel: { keep: -1, rhythm: 'epic' }, lv: { melody: 1.1, backing: 1.8, bass: 0.75 }, inst: { melody: ['Brass', '*'], backing: ['String Ensemble', 'Wide Pad'] }, dyn: [0.32, 0.55, 0.82, 1] },
    documentary: { bpm: [0.9, 72, 110], beat: ['soft', 'soft', 'light'], bass: 'long', pad: 'hold', mel: { keep: 0, rhythm: 'sparse' }, lv: { melody: 1.5, backing: 1.25, bass: 0.45 }, br: 0.9, inst: { melody: ['Grand Piano'], backing: ['Warm Keys', 'String Ensemble'], bass: ['Sub Bass'] }, dyn: [0.6, 0.75, 0.9, 0.95] },
    anime: { bpm: [1.1, 132, 180], beat: ['full', 'drive', 'drive'], bass: 'drive', mel: { oct: 7, keep: 3, rhythm: 'fast' }, lv: { melody: 1.3, backing: 1.2, bass: 0.8 }, br: 1.1, inst: { melody: ['Lead Synth', 'Electric Guitar'], backing: ['String Ensemble', '*'] }, dyn: [0.7, 0.85, 1, 1] },
    gaming: { bpm: [1.05, 118, 160], beat: ['full', 'bounce', 'bounce'], bass: 'hop', mel: { oct: 12, keep: 3, rhythm: 'bouncy' }, lv: { melody: 1.3, bass: 0.8 }, br: 1.15, inst: { melody: ['Lead Synth'], backing: ['Arpeggiator', '*'], bass: ['Slap Bass'] }, dyn: [0.75, 0.88, 1, 1] },
    vlog: { bpm: [1, 84, 118], beat: ['light', 'laid', 'full'], mel: { keep: 0 }, lv: { melody: 1.3 }, inst: { backing: ['Warm Keys', '*'], drums: ['*', 'Shaker'] }, dyn: [0.72, 0.86, 1, 1] },
    corporate: { bpm: [1, 98, 124], beat: ['light', 'clean', 'clean'], mel: { keep: 1, rhythm: 'bouncy' }, lv: { melody: 1.3, bass: 0.85 }, br: 1.05, inst: { melody: ['Grand Piano', '*'], backing: ['Acoustic Guitar', 'Wide Pad'], drums: ['*', 'Hand Claps'] }, dyn: [0.68, 0.84, 0.95, 1] },
    tech: { bpm: [1, 110, 140], beat: ['pulse16', 'pulse16', 'full'], bass: 'pulse', mel: { keep: 1 }, lv: { melody: 1.3, bass: 0.85 }, br: 1.05, inst: { melody: ['Lead Synth', '*'], backing: ['Arpeggiator', '*'], bass: ['Synth Bass'] }, dyn: [0.7, 0.85, 1, 1] },
    travel: { bpm: [1, 96, 126], beat: ['light', 'open', 'open'], mel: { keep: 1 }, lv: { melody: 1.3 }, br: 1.2, inst: { melody: ['Flute', '*'], backing: ['Acoustic Guitar', '*'], drums: ['*', 'Shaker'] }, dyn: [0.7, 0.85, 1, 1] },
    sports: { bpm: [1.08, 118, 160], beat: ['full', 'punch', 'punch'], bass: 'drive', mel: { keep: 2 }, lv: { melody: 1.4, bass: 0.8 }, br: 1.1, inst: { melody: ['Electric Guitar', '*'], drums: ['*', 'Hand Claps'] }, dyn: [0.78, 0.9, 1, 1] },
    ads: { bpm: [1.04, 100, 132], beat: ['light', 'catchy', 'catchy'], mel: { keep: 2, rhythm: 'bouncy' }, lv: { melody: 1.3 }, br: 1.15, inst: { melody: ['*', 'Pluck Synth'], drums: ['*', 'Hand Claps'] }, dyn: [0.78, 0.9, 1, 1] },
    fashion: { bpm: [1, 100, 128], beat: ['light', 'groove', 'groove'], mel: { keep: -1, rhythm: 'syncopated' }, lv: { melody: 1.3 }, inst: { melody: ['Vocal Chops', '*'], drums: ['*', 'Hand Claps'] }, dyn: [0.72, 0.88, 1, 1] }
  };
  /* beat: -2 = no steady beat (calm parts silent, a heartbeat, then half-time hits), -1 = thinner (hats on the beat only),
     1 = busier (16th hats), 2 = frantic (16th hats, more kicks, ghost snares); half: half-time (snare on beat 3 only) */
  const MOOD_FEEL = {
    happy: {}, chill: { beat: -1, keep: -1 }, hype: { beat: 1, keep: 1 }, dreamy: { beat: -1, keep: -1 }, elegant: { beat: -1 },
    epic: { beat: 1, keep: 1, toms: 1 }, dark: { beat: -1, mm: 1 }, busy: { beat: 1, keep: 4, bass: 'pulse', rhythm: 'fast' }, angry: { beat: 1, keep: 1, bass: 'drive' },
    restless: { beat: 1, keep: 2, bass: 'pulse' }, mysterious: { beat: -1, keep: -1 }, heavy: { beat: -1, half: 1, keep: -2, oct: -5, rhythm: 'epic' },
    suspense: { beat: -2, bass: 'pulse', mm: 1 }, fear: { beat: -2, keep: 0, oct: 7, bass: 'pedal', mm: 1, rhythm: 'sparse' }, scary: { beat: -2, keep: 0, oct: 7, bass: 'pedal', mm: 1, rhythm: 'sparse' },
    horror: { beat: -2, keep: 0, oct: 7, bass: 'pedal', mm: 1, rhythm: 'sparse' }
  };
  const TF = () => THEME_FEEL[S.theme] || {};
  const MF = () => { const ids = tagsOf('moods', S.mood, MOOD), fs = ids.map(id => MOOD_FEEL[id] || {}), b = fs[0]; if (fs.length < 2) return b; // blended moods: the numbers are averaged
    const av = k => Math.round(avg(fs.map(f => f[k] || 0))); return { ...b, beat: av('beat'), keep: av('keep'), oct: av('oct') }; };
  const melOct = () => Math.max(-12, Math.min(12, ((TF().mel || {}).oct || 0) + (MF().oct || 0))); // eerie high (scary), bright high (gaming), low (heavy)
  const tuneRhythm = () => (TF().mel || {}).rhythm || MF().rhythm || (modern() && G().rhythm === 'bouncy' ? 'syncopated' : G().rhythm); // the theme's, else the mood's, else the genre's
  const PART_DYN = [0.72, 0.86, 1, 1]; // Quiet / Mid / Intense / Extreme parts: the calm parts are quieter, so a song builds
  let PVOL = 1, PVOL_OWN = false; // the loudness of the part being scheduled (set by schedulePartBase, read by playSpec / drum)
  const partVol = p => { if (PVOL_OWN) return 1; const e = S.energy[p]; return (TF().dyn || PART_DYN)[e === 'outro' ? 0 : Math.max(0, ORDER.indexOf(e))] ?? 1; };
  /* Claude (9 Dec, melody check): a chord always fits the song's major / minor. A mood's chords played in the other scale (a library
     melody in the other mode, the Mode box, a horror theme on a major mood) are translated (chill's VII in C major was B major). */
  const fitRn = rn => (S.mode === 'minor' ? { I: 'i', ii: 'iio', iii: 'III', IV: 'iv', vi: 'VI', vii: 'VII', viio: 'VII' } : { i: 'I', iio: 'ii', III: 'iii', iv: 'IV', v: 'V', VI: 'vi', VII: 'V' })[rn] || rn;
  /* ... and over a major V in minor the tune's 7th rises (Bb -> B in C minor, harmonic minor), so it does not rub against the chord */
  const leading = (m, c) => (S.mode === 'minor' && c && !c.minor && !c.dim && c.pc === (S.root + 7) % 12 && ((m - S.root) % 12 + 12) % 12 === 10 ? m + 1 : m);
  const themeName = () => (THEME[S.theme] ? T().label : 'No theme');
  function themeInst(o) { const ti = TF().inst || {}; // the theme's instruments ('*' = the genre's own), up to 3 per row
    Object.keys(ti).forEach(st => { const own = o[st] || []; o[st] = [...new Set(ti[st].flatMap(n => (n === '*' ? own : [n])))].slice(0, st === 'melody' ? 2 : MAX_LAYERS); }); return o; } // a tune of at most 2 voices stays clear
  function noThemeFills() { const r = rng(((S.seed >>> 0) ^ 0xf1115) >>> 0), all = CATALOG.fills.map(x => x[0]), a = all[Math.floor(r() * all.length)], b = all[Math.floor(r() * all.length)]; return r() < 0.5 || a === b ? [a] : [a, b]; }
  function noThemeShape() { // No theme: a random energy shape from the seed (start calm or mid, build up, a dip, the top near the end)
    const r = rng(((S.seed >>> 0) ^ 0x6e07a) >>> 0); let k = r() < 0.6 ? 0 : 1; const lv = [k];
    for (let i = 1; i < 7; i++) { k = Math.max(0, Math.min(3, k + [-1, 0, 1, 1, 1][Math.floor(r() * 5)])); lv.push(k); }
    lv[5 + Math.floor(r() * 2)] = 3; if (Math.max(...lv.slice(1, 4)) < 2) lv[3] = 2;
    return [...lv.map(v => ORDER[v]), 'outro'];
  }
  /* the beat of one part: the genre's groove, changed by the theme (style per energy) and by the mood (thinner / busier / half-time) */
  const UNI = (a, b) => [...new Set([...(a || []), ...b])].sort((x, y) => x - y);
  const BEATS = {
    full: {}, // the genre's own beat
    off: { own: () => ({}) }, // no beat at all
    pulse: { own: () => ({ kick: [0, 3] }), vel: 0.8 }, // a heartbeat
    half: { own: P => ({ kick: [0], [P.clap && !P.snare ? 'clap' : 'snare']: [8], hat: [0, 4, 8, 12] }), vel: 0.9 }, // slow, heavy hits
    toms: { own: () => ({ kick: [0, 8], tom3: [0, 3, 6, 10, 14], tom2: [8, 11], tom1: [12, 13] }), vel: 0.78 }, // a low drum ostinato (builds)
    soft: { own: () => ({ kick: [0], rim: [12], shaker: E8 }), vel: 0.5 }, // light percussion
    epic: { add: { tom3: [0, 6, 10], tom2: [3, 14] } }, // the genre's beat + big drums
    light: { lvl: -1, thin: 1, vel: 0.82 }, // one step calmer, hats on the beat
    laid: { thin: 1, vel: 0.9 }, // relaxed
    drive: { lvl: 1, add: { kick: FOUR, hat: E8 } }, // driving: a kick on every beat
    bounce: { add: { hat: E8 }, bb: 1 }, // playful: a snare on 2 and 4
    clean: { lvl: -1, bb: 1, no16: 1 }, // clean: no rolls of 16ths
    pulse16: { add: { hat: E16 }, no16: 0 }, // pulsing 16ths
    open: { add: { shaker: E16 } }, // airy
    punch: { add: { kick: [0, 8], clap: [4, 12] } }, // punchy
    catchy: { add: { clap: [4, 12], ohat: OFF } }, // catchy claps
    groove: { add: { ohat: OFF, clap: [4, 12] } } // a stylish groove
  };
  function beatOf(pat, li) {
    const mf = MF(), mb = mf.beat || 0; let st = (TF().beat || [])[li] || 'full';
    if (mb <= -2 && !BEATS[st]?.own) st = ['off', 'pulse', 'half'][li]; // scary moods: no steady beat
    const B = BEATS[st] || BEATS.full, P = {}; Object.entries(pat).forEach(([k, a]) => { P[k] = a[Math.max(0, Math.min(2, li + (B.lvl || 0)))] || []; });
    let o = B.own ? B.own(pat) : { ...P };
    if (!B.own) {
      if (B.add) Object.entries(B.add).forEach(([k, a]) => { o[k] = UNI(o[k], a); });
      if (B.bb) { const k = o.snare ? 'snare' : o.clap ? 'clap' : 'snare'; o[k] = UNI(o[k], [4, 12]); }
      if (B.no16 && o.hat) o.hat = o.hat.filter(x => x % 2 === 0);
      if (mf.toms && li === 2) { o.tom3 = UNI(o.tom3, [0, 6, 10]); o.tom2 = UNI(o.tom2, [3, 14]); }
      if (B.thin || mb === -1) { if (o.hat) o.hat = o.hat.filter(x => x % 4 === 0); delete o.ohat; if (o.kick && o.kick.length > 2) o.kick = o.kick.filter(x => x % 8 === 0); delete o.shaker; }
      if (mf.half) { ['snare', 'clap', 'rim'].forEach(k => { if (o[k]?.length) o[k] = [8]; }); if (o.kick) o.kick = [0, ...o.kick.filter(x => x === 10)]; if (o.hat) o.hat = o.hat.filter(x => x % 4 === 0); }
      if (mb >= 1 && li >= 1 && o.hat && o.hat.length <= 8) o.hat = UNI(o.hat, E8.map(x => x + 1).filter(x => mb >= 2 || x % 4 === 3));
      if (mb >= 2) { o.kick = UNI(o.kick, [6, 10]); const k = o.snare ? 'snare' : o.clap ? 'clap' : null; if (k && li >= 1) o[k] = UNI(o[k], [7, 15]); }
    }
    return { pat: Object.fromEntries(Object.entries(o).map(([k, a]) => [k, [a, a, a]])), vel: B.vel || 1, extras: !B.own, thin: !!(B.thin || mb === -1) };
  }
  const BASS_STYLE = { // [step, length, role, loudness]; null = the genre's own bass line. k = the key's root (a pedal under every chord)
    pedal: lv => (lv >= 3 ? E8.map(x => [x, 1.6, 'k', 0.7]) : [[0, 16, 'k', 0.55]]),
    swell: lv => (lv <= 1 ? [[0, 16, 'r']] : lv === 2 ? E8.map(x => [x, 1.4, 'r']) : null),
    long: lv => (lv === 0 ? [[0, 16, 'r']] : [[0, 8, 'r'], [8, 8, '5']]),
    drive: lv => (lv >= 2 ? E8.map(x => [x, 1.2, x === 6 || x === 14 ? '8' : 'r', 0.8]) : null),
    hop: lv => (lv >= 2 ? E8.map(x => [x, 1.5, x % 4 === 2 ? '8' : 'r']) : null), // 2D platformer: root / octave hops (calm parts keep long notes)
    pulse: lv => (lv >= 1 ? E8.map(x => [x, 1, 'r', 0.75]) : null)
  };
  /* ---------- Claude (10 Dec, owner: "Surprise Me should surprise me ... random melody, random backing, random bass, random drums"):
     GROOVES. S.groove = { backing, bass, drums } (each optional) plays the song's backing / bass / drums in that pattern instead of
     the genre's own. Surprise me picks them (with the sounds) from pools that suit the genre and the mood; the Pattern box in a
     row's instrument list changes them; picking a genre, theme or Sound brings back the style's own. A song without S.groove
     (every song saved before, Generate, a style you pick) plays exactly as before. Section changes (other genres) keep their own. */
  const BK_GROOVE = { held: 'Held chords', halves: 'Half notes', stabs: 'Stabs', offbeat: 'Off-beat stabs', pump: 'Pumping 8ths', syncop: 'Syncopated chords', strum: 'Strum', skank: 'Reggae skank', comp: 'Jazz comping', gated: 'Trance gate', arp: 'Arpeggio', broken: 'Broken chords' };
  const BK_HITS = { halves: [[0, 7.5], [8, 7.5]], stabs: [[0, 1.8], [6, 1.8], [8, 1.8], [14, 1.8]], offbeat: [[2, 1.4], [6, 1.4], [10, 1.4], [14, 1.4]], pump: E8.map(s => [s, 1.5]), syncop: [[0, 2.5], [3, 2.5], [6, 3.5], [10, 2.5], [13, 2.5]], strum: [[0, 2.6], [3, 2.6], [6, 1.8], [8, 2.6], [11, 2.6], [14, 1.8]], skank: [[4, 1.2], [12, 1.2]], comp: [[3, 1.8], [6, 1.4], [11, 2.4]], gated: E16.map(s => [s, 0.7]) };
  const BS_GROOVE = { sparse: 'Long notes', bouncy: 'Bouncy', fast: 'Fast 8ths', eighths: 'Driving 8ths', gallop: 'Gallop', trap: 'Trap 808', drill808: '808 slides', sub: 'Sub hits', roll: 'Rolling', house: 'Off-beat', octave: 'Disco octaves', funk: 'Funk', syncop: 'Syncopated', walking: 'Walking', reggae: 'Reggae', afro: 'Afro', dembow: 'Dembow', boomchick: 'Boom-chick', epic: 'Epic', pedal: 'Pedal', pulse: 'Pulse', swell: 'Swell', long: 'Very long notes', drive: 'Drive', hop: 'Octave hops' };
  const DR_GROOVE = { pop: 'Pop', rock: 'Rock', shuffle: 'Shuffle', country: 'Country', funk: 'Funk', disco: 'Disco', citypop: 'City pop', house: 'House', electro: 'Electro', techno: 'Techno', tropical: 'Tropical house', garage: 'UK garage 2-step', jersey: 'Jersey club', dnb: 'Drum and bass', jungle: 'Jungle breakbeat', dnbhalf: 'Half-time drum and bass', electronica: 'Electronica', chip: 'Chiptune', trap: 'Trap', drill: 'Drill', drill2: 'UK drill triplets', phonk: 'Phonk', halftime: 'Half-time', lofi: 'Lo-fi', boombap: 'Boom bap', westcoast: 'West coast', worldhh: 'World hip hop', rnb: 'R&B', jazz: 'Jazz swing', bossa: 'Bossa', reggaeton: 'Reggaeton dembow', perreo: 'Perreo', dancehall: 'Dancehall', afro: 'Afrobeats', reggae: 'Reggae one drop', orchestral: 'Timpani', march: 'March' };
  const GROOVES = { backing: BK_GROOVE, bass: BS_GROOVE, drums: DR_GROOVE };
  const grooveOf = stem => { const v = S.groove && typeof S.groove === 'object' ? S.groove[stem] : null; return v && GROOVES[stem][v] ? v : null; };
  const grooveBass = (name, lv) => { const st = BASS_STYLE[name]; if (st) return st(lv); return lv >= 2 ? BASSLINES[name] || null : null; };
  /* the pools: per genre, the melody sounds | backing sounds | backing patterns | bass sounds | bass styles | kits | extra percussion | drum patterns */
  const VARY = {
    dnb: 'Pluck Synth,Lead Synth,Bell Synth,Vocal Chops,Grand Piano,Dark Pluck|Wide Pad,Synth Stabs,Piano Chords,Glass Bells,Choir Pad,String Ensemble|held,stabs,offbeat,arp,gated,halves|Reese Bass,Sub Bass,Synth Bass,Acid Bass|roll,sub,sparse,fast,trap|Breakbeat Kit,909 Kit,Rock Kit|Shaker,Tambourine,Hand Claps|dnb,jungle,dnbhalf',
    electro: 'Lead Synth,Pluck Synth,Vocal Chops,Bell Synth,Chip Lead|Synth Stabs,Wide Pad,Arpeggiator,Piano Chords,Brass Section,Glass Bells|stabs,offbeat,pump,arp,gated,held|Synth Bass,Acid Bass,FM Bass,Reese Bass|house,octave,bouncy,fast,pulse|909 Kit,Pop Kit,Breakbeat Kit|Hand Claps,Shaker,Tambourine|electro,house,disco,techno',
    house: 'Grand Piano,Vocal Chops,Pluck Synth,Lead Synth,Bell Synth|Piano Chords,Synth Stabs,Drawbar Organ,Warm Keys,Glass Bells,Wide Pad|offbeat,stabs,syncop,pump,held|Synth Bass,Sub Bass,FM Bass,Acid Bass|house,octave,syncop,bouncy|909 Kit,Pop Kit|Hand Claps,Shaker,Tambourine,Bongos|house,disco,garage,tropical',
    techhouse: 'Vocal Chops,Pluck Synth,Dark Pluck,Lead Synth|Synth Stabs,Drawbar Organ,Wide Pad,Arpeggiator,Glass Bells|offbeat,stabs,gated,syncop|Acid Bass,Synth Bass,Reese Bass|house,pulse,syncop,octave|909 Kit,Pop Kit|Shaker,Hand Claps,Bongos|techno,house,disco',
    techno: 'Pluck Synth,Lead Synth,Dark Pluck,Bell Synth,Chip Lead|Arpeggiator,Synth Stabs,Wide Pad,Choir Pad,Glass Bells|arp,gated,stabs,offbeat,held|Acid Bass,Sub Bass,Synth Bass,Reese Bass|pulse,fast,house,roll|909 Kit,Pop Kit,Breakbeat Kit|Hand Claps,Shaker|techno,electro,house',
    phonk: 'Pluck Synth,Dark Pluck,Bell Synth,Vocal Chops|Wide Pad,Choir Pad,Piano Chords,Glass Bells,Drawbar Organ|held,halves,stabs,arp|808 Bass,Sub Bass,Reese Bass|trap,drill808,sparse,sub|808 Kit|808 Hi-Hats,Hand Claps|phonk,trap,halftime',
    garage: 'Vocal Chops,Pluck Synth,Grand Piano,Bell Synth|Drawbar Organ,Synth Stabs,Warm Keys,Piano Chords,Wide Pad|syncop,stabs,offbeat,held|Sub Bass,Reese Bass,Synth Bass,FM Bass|syncop,sub,bouncy,roll|Pop Kit,909 Kit,Breakbeat Kit|Shaker,Hand Claps,Tambourine|garage,dnbhalf,house',
    jersey: 'Vocal Chops,Pluck Synth,Bell Synth,Lead Synth,Chip Lead|Synth Stabs,Wide Pad,Piano Chords,Glass Bells,Choir Pad|stabs,offbeat,held,syncop|808 Bass,Sub Bass,Synth Bass|bouncy,trap,syncop,sub|808 Kit,909 Kit,Breakbeat Kit|Hand Claps,808 Hi-Hats|jersey,perreo,trap',
    electronica: 'Pluck Synth,Bell Synth,Music Box,Flute,Chip Lead|Arpeggiator,Glass Bells,Wide Pad,Lo-fi Keys,Choir Pad,Chip Arp,Pizzicato|arp,broken,held,halves,gated|Sub Bass,Synth Bass,FM Bass,Reese Bass|sparse,sub,pulse,syncop|Lo-fi Kit,Pop Kit,909 Kit,Chip Kit|Shaker,Tambourine|electronica,halftime,bossa,lofi',
    tropical: 'Pluck Synth,Music Box,Flute,Vocal Chops,Bell Synth|Acoustic Guitar,Glass Bells,Piano Chords,Synth Stabs,Warm Keys|offbeat,strum,syncop,stabs,broken|Sub Bass,FM Bass,Synth Bass,Electric Bass|house,syncop,afro,bouncy|Pop Kit,909 Kit|Shaker,Bongos,Hand Claps,Tambourine|tropical,house,afro,perreo',
    trap: 'Music Box,Bell Synth,Dark Pluck,Grand Piano,Flute,Vocal Chops|Piano Chords,String Ensemble,Choir Pad,Glass Bells,Wide Pad,Pizzicato|held,halves,arp,broken,stabs|808 Bass,Sub Bass,Reese Bass|trap,drill808,sparse,sub|808 Kit|808 Hi-Hats,Hand Claps,Shaker|trap,halftime,phonk,drill',
    drill: 'Grand Piano,Bell Synth,Dark Pluck,Music Box,Flute|String Ensemble,Piano Chords,Choir Pad,Pizzicato,Glass Bells|held,halves,broken,stabs|808 Bass,Sub Bass|drill808,trap,sparse|808 Kit|808 Hi-Hats,Hand Claps|drill,drill2,halftime',
    sexydrill: 'Vocal Chops,Bell Synth,Grand Piano,Flute|Warm Keys,Lo-fi Keys,Piano Chords,Glass Bells,Choir Pad|held,halves,broken,syncop|808 Bass,Sub Bass|drill808,trap,sparse|808 Kit|Hand Claps,808 Hi-Hats|drill2,drill,rnb',
    lofi: 'Grand Piano,Flute,Bell Synth,Music Box,Electric Guitar|Lo-fi Keys,Warm Keys,Piano Chords,Acoustic Guitar,Glass Bells,Funk Guitar|held,comp,broken,halves,syncop|Sub Bass,Upright Bass,Electric Bass,FM Bass|sparse,walking,sub,syncop|Lo-fi Kit,Jazz Brushes|Shaker,Tambourine,Bongos|lofi,boombap,bossa,shuffle,jazz',
    boombap: 'Brass,Grand Piano,Flute,Electric Guitar,Vocal Chops|Warm Keys,Piano Chords,Lo-fi Keys,Brass Section,Drawbar Organ,String Ensemble|stabs,held,comp,syncop|Electric Bass,Upright Bass,FM Bass|sparse,walking,syncop,funk|Lo-fi Kit,Breakbeat Kit,Rock Kit|Shaker,Tambourine|boombap,lofi,shuffle',
    westcoast: 'Lead Synth,Pluck Synth,Vocal Chops,Bell Synth|Wide Pad,Synth Stabs,Warm Keys,Drawbar Organ,Brass Section|held,stabs,syncop,halves|Synth Bass,FM Bass,808 Bass|sparse,syncop,bouncy,funk|Pop Kit,808 Kit,909 Kit|Hand Claps,Shaker,Tambourine|westcoast,boombap,rnb',
    worldhh: 'Flute,Pluck Synth,Grand Piano,Bell Synth|Acoustic Guitar,Pizzicato,Glass Bells,Piano Chords,Warm Keys|strum,broken,syncop,held|Electric Bass,Upright Bass,FM Bass|afro,syncop,sparse|Lo-fi Kit,Pop Kit|Shaker,Bongos,Tambourine|worldhh,afro,boombap',
    afrobeats: 'Pluck Synth,Flute,Bell Synth,Vocal Chops,Grand Piano|Acoustic Guitar,Funk Guitar,Piano Chords,Glass Bells,Synth Stabs|syncop,strum,offbeat,broken|Sub Bass,FM Bass,Electric Bass,808 Bass|afro,syncop,dembow,sub|Pop Kit,909 Kit,Lo-fi Kit|Shaker,Bongos,Tambourine|afro,perreo,dancehall',
    dancehall: 'Lead Synth,Pluck Synth,Vocal Chops,Bell Synth|Drawbar Organ,Synth Stabs,Piano Chords,Glass Bells|skank,offbeat,stabs,syncop|Sub Bass,808 Bass,FM Bass|dembow,reggae,sub,syncop|808 Kit,909 Kit,Pop Kit|Shaker,Hand Claps,Bongos|dancehall,reggaeton,perreo',
    reggaeton: 'Pluck Synth,Vocal Chops,Bell Synth,Flute,Grand Piano|Piano Chords,Synth Stabs,Acoustic Guitar,Glass Bells,Wide Pad,Funk Guitar|syncop,stabs,offbeat,strum,held|808 Bass,Sub Bass,FM Bass|dembow,sub,syncop,trap|808 Kit,Pop Kit,909 Kit|Shaker,Bongos,Hand Claps,Tambourine|reggaeton,perreo,dancehall',
    rock: 'Electric Guitar,Lead Synth,Grand Piano,Brass|Acoustic Guitar,Funk Guitar,Piano Chords,Drawbar Organ,String Ensemble,Brass Section|strum,pump,stabs,held,halves|Electric Bass,Synth Bass,Slap Bass|bouncy,eighths,gallop,fast|Rock Kit,Pop Kit,Breakbeat Kit|Tambourine,Shaker,Hand Claps|rock,pop,shuffle,country',
    funk: 'Brass,Lead Synth,Electric Guitar,Vocal Chops|Warm Keys,Funk Guitar,Brass Section,Drawbar Organ,Synth Stabs,Piano Chords|syncop,stabs,comp,offbeat|Slap Bass,FM Bass,Electric Bass,Synth Bass|funk,octave,syncop,bouncy|Breakbeat Kit,Rock Kit,Pop Kit|Tambourine,Hand Claps,Bongos|funk,disco,citypop',
    citypop: 'Lead Synth,Grand Piano,Brass,Electric Guitar,Bell Synth|Warm Keys,Brass Section,Funk Guitar,Synth Stabs,Glass Bells,Piano Chords|syncop,stabs,comp,pump,held|Slap Bass,FM Bass,Electric Bass,Synth Bass|octave,syncop,funk,bouncy|Pop Kit,Rock Kit,Breakbeat Kit|Tambourine,Hand Claps,Shaker|citypop,disco,funk,pop',
    rnb: 'Vocal Chops,Grand Piano,Bell Synth,Flute|Warm Keys,Lo-fi Keys,Piano Chords,Glass Bells,Choir Pad|held,broken,syncop,halves|Sub Bass,808 Bass,FM Bass,Electric Bass|sparse,trap,syncop,sub|808 Kit,Lo-fi Kit,Jazz Brushes|Hand Claps,Shaker,808 Hi-Hats|rnb,halftime,trap',
    jazz: 'Brass,Grand Piano,Flute,Vocal Chops|Warm Keys,Piano Chords,Lo-fi Keys,Drawbar Organ,Brass Section|comp,held,broken,syncop|Upright Bass,Electric Bass,FM Bass|walking,sparse,syncop|Jazz Brushes,Lo-fi Kit|Shaker,Bongos|jazz,bossa,shuffle',
    country: 'Electric Guitar,Flute,Grand Piano,Brass|Acoustic Guitar,Piano Chords,Drawbar Organ,Funk Guitar,String Ensemble|strum,stabs,held,halves|Electric Bass,Upright Bass,Synth Bass|boomchick,walking,bouncy,eighths|Pop Kit,Rock Kit,Jazz Brushes|Tambourine,Shaker|country,shuffle,rock',
    orchestra: 'Brass,Flute,Grand Piano,Music Box,Bell Synth|String Ensemble,Choir Pad,Pizzicato,Brass Section,Piano Chords,Glass Bells|held,broken,halves,arp,stabs|Sub Bass,Upright Bass,Electric Bass|epic,sparse,swell,long|Pop Kit,Rock Kit|Tambourine|orchestral,march,halftime',
    reggae: 'Flute,Lead Synth,Brass,Bell Synth|Drawbar Organ,Funk Guitar,Piano Chords,Warm Keys|skank,offbeat,stabs|Electric Bass,Sub Bass,FM Bass|reggae,dembow,sparse|Pop Kit,Lo-fi Kit,Rock Kit|Shaker,Bongos,Tambourine|reggae,dancehall'
  };
  const VARY_KEYS = ['mel', 'bk', 'bkp', 'bs', 'bsp', 'kit', 'part', 'drp'];
  const varyOf = id => { const a = (VARY[id] || VARY.electro).split('|').map(x => x.split(',').filter(Boolean)); return Object.fromEntries(VARY_KEYS.map((k, i) => [k, a[i] || []])); };
  /* the mood keeps it musical: scary songs never get a funk guitar or a bouncy bass, calm songs no trance gate ... */
  const VARY_MOOD = {
    scary: { deny: { mel: ['Chip Lead', 'Vocal Chops', 'Lead Synth', 'Electric Guitar', 'Brass'], bk: ['Funk Guitar', 'Brass Section', 'Chip Arp', 'Drawbar Organ', 'Acoustic Guitar', 'Synth Stabs', 'Warm Keys'], bs: ['Slap Bass', 'FM Bass', 'Chip Bass', 'Electric Bass', 'Acid Bass'], part: ['Tambourine', 'Bongos', 'Hand Claps'] },
      only: { bkp: ['held', 'halves', 'arp', 'broken', 'gated'], bsp: ['sparse', 'sub', 'pedal', 'pulse', 'long', 'trap', 'drill808', 'roll', 'swell'] }, add: { bsp: ['pedal', 'pulse'], bk: ['Choir Pad', 'String Ensemble'] } },
    dark: { deny: { mel: ['Chip Lead'], bk: ['Chip Arp', 'Funk Guitar', 'Brass Section'], bkp: ['skank', 'comp', 'pump'], bs: ['Chip Bass'], bsp: ['boomchick', 'reggae', 'octave'] } },
    calm: { deny: { bk: ['Synth Stabs', 'Chip Arp'], bkp: ['gated', 'pump'], bsp: ['fast', 'gallop', 'eighths', 'roll', 'drive'] } },
    bright: {}
  };
  const moodClass = () => (S.theme === 'horror' || ['suspense', 'fear', 'scary', 'horror'].includes(S.mood) ? 'scary' : ['dark', 'mysterious', 'heavy', 'angry'].includes(S.mood) ? 'dark' : ['chill', 'dreamy', 'elegant'].includes(S.mood) ? 'calm' : 'bright');
  let lastVary = null;
  function rollVariety() {
    const v = varyOf(S.genre), M2 = VARY_MOOD[moodClass()] || {}, one = a => a[Math.floor(Math.random() * a.length)], sw = n => (modern() ? MODERN_SWAP[n] || n : n); // Modern: Music Box plays as Bell Synth ...
    const pool = k => { let a = v[k].filter(x => !((M2.deny || {})[k] || []).includes(x)); if ((M2.only || {})[k]) a = a.filter(x => M2.only[k].includes(x)); a = [...new Set([...a, ...((M2.add || {})[k] || [])])]; if (!a.length) a = v[k]; return k === 'mel' || k === 'bk' ? [...new Set(a.map(sw))] : a; };
    const fresh = (k, a) => { const b = a.filter(x => x !== (lastVary || {})[k]); return one(b.length ? b : a); }; // never the same pick twice in a row
    const chip = ['electro', 'techno', 'electronica', 'jersey'].includes(S.genre) && moodClass() !== 'scary' && Math.random() < (S.theme === 'gaming' ? 0.4 : 0.15);
    const o = chip ? { mel: 'Chip Lead', bk: 'Chip Arp', bkp: fresh('bkp', ['arp', 'stabs', 'offbeat', 'broken']), bs: 'Chip Bass', bsp: fresh('bsp', ['octave', 'bouncy', 'fast']), kit: 'Chip Kit', drp: 'chip' } // a whole chiptune set
      : Object.fromEntries(['mel', 'bk', 'bkp', 'bs', 'bsp', 'kit', 'drp'].map(k => [k, fresh(k, pool(k))]));
    const pads = pool('bk').filter(n => /Pad|String|Choir/.test(n) && n !== o.bk), parts = pool('part');
    const bk2 = !chip && o.bkp !== 'held' && pads.length && Math.random() < 0.3 ? [sw(one(pads))] : []; // sometimes a soft pad holds the chords under the pattern
    const part = !chip && parts.length && Math.random() < 0.55 ? [one(parts)] : [];
    const fills = CATALOG.fills.map(x => x[0]).sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.6 ? 1 : 2); // fills: anything
    S.inst = { ...S.inst, melody: [sw(o.mel)], backing: [...new Set([sw(o.bk), ...bk2])], bass: [o.bs], drums: [o.kit, ...part], fills };
    S.groove = { backing: o.bkp, bass: o.bsp, drums: o.drp }; lastVary = o; return o;
  }
  /* the backing in a groove: the lead sound plays the pattern, a pad layered under it holds the chords */
  function grooveBacking(ctx, b, name, chords, tp, lv, outro, bar, step, sw) {
    const low = TF().pad === 'low' ? 43 : 50;
    layerPlan(ctx, b, 'backing').forEach((Lr, li) => {
      const padLike = li > 0 && /Pad|strings|choir/.test(Lr.spec);
      chords.forEach((c, k) => {
        const tones = c.tones.map(pc => low + ((pc - low) % 12 + 12) % 12), t0 = tp + k * bar;
        const held = () => tones.forEach(n => playSpec(ctx, Lr.dest, 'backing', Lr.spec, n, t0, bar * (outro && k === 1 ? 1.6 : 0.98), (outro ? 0.45 : 0.55) * Lr.vel));
        if (padLike || name === 'held' || outro) return held();
        if (name === 'arp' || name === 'broken') {
          const arp = name === 'arp', seq = arp ? [0, 1, 2, 1, 0, 2, 1, 2] : [0, 2, 1, 3, 0, 2, 1, 3], div = arp && lv >= 2 ? 16 : 8;
          for (let i = 0; i < div; i++) playSpec(ctx, Lr.dest, 'backing', Lr.spec, tones[seq[i % 8] % tones.length] + (arp && i % 8 >= 4 ? 12 : 0), t0 + i * (bar / div), bar / div * (arp ? 0.9 : 1.6), (lv >= 2 ? 0.7 : 0.5) * (arp ? 1 : 0.85) * Lr.vel);
          return;
        }
        const hits = BK_HITS[name]; if (lv < 1 || !hits) return held();
        hits.forEach(([s, len]) => tones.forEach((n, j) => playSpec(ctx, Lr.dest, 'backing', Lr.spec, n, t0 + s * step + sw(s) + (name === 'strum' ? j * 0.011 : 0), len * step, 0.55 * Lr.vel * (name === 'gated' ? (s % 4 === 0 ? 0.95 : 0.6) : 1))));
      });
    });
  }
  /* the new synth voices: an attack, a decay toward a level, held to the end, then a release (order-safe automation) */
  const ENV2 = (g, t, peak, a, tau, sus, end, rel) => { const p = Math.max(0.0002, peak), e = Math.max(end, t + a + 0.01); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.setTargetAtTime(Math.max(0.0001, p * sus), t + a, tau); g.gain.setTargetAtTime(0.0001, e, rel); return e + rel * 7; };
  const SYNTH2 = {
    piano(ctx, g, f, t, end, vel, br) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200 * br, t); lp.frequency.exponentialRampToValueAtTime(1300 * br, t + 1.2); lp.connect(g);
      const stop = ENV2(g, t, vel * 0.2, 0.004, 0.8, 0.12, end, 0.12); [[1, 1], [2, 0.42], [3, 0.2], [4, 0.1]].forEach(([k, a]) => { const gg = ctx.createGain(); gg.gain.value = a; gg.connect(lp); osc(ctx, k === 1 ? 'triangle' : 'sine', f * k * (1 + 0.0006 * k * k), t, stop, gg); }); },
    organ(ctx, g, f, t, end, vel) { const stop = ENV2(g, t, vel * 0.06, 0.012, 0.3, 0.92, end, 0.05), trem = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(); trem.gain.value = 1; trem.connect(g);
      lfo.frequency.value = 5.6; dep.gain.value = 0.12; lfo.connect(dep); dep.connect(trem.gain); lfo.start(t); lfo.stop(stop);
      [[0.5, 0.6], [1, 1], [2, 0.7], [3, 0.35], [4, 0.25]].forEach(([k, a]) => { const gg = ctx.createGain(); gg.gain.value = a; gg.connect(trem); osc(ctx, 'sine', f * k, t, stop, gg); }); },
    stab(ctx, g, f, t, end, vel, br) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(5000 * br, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.18); lp.connect(g);
      const stop = ENV2(g, t, vel * 0.11, 0.003, 0.12, 0.25, end, 0.06); [-10, 0, 10].forEach(dt => osc(ctx, 'sawtooth', f, t, stop, lp, dt)); },
    brass(ctx, g, f, t, end, vel, br) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2600 * br, t + 0.07); lp.frequency.linearRampToValueAtTime(1700 * br, t + 0.3); lp.connect(g);
      const stop = ENV2(g, t, vel * 0.1, 0.04, 0.25, 0.75, end, 0.1); [-6, 6].forEach(dt => osc(ctx, 'sawtooth', f, t, stop, lp, dt)); },
    gtr(ctx, g, f, t, end, vel, br) { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 250; lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(3800 * br, t); lp.frequency.exponentialRampToValueAtTime(1100, t + 0.16); hp.connect(lp); lp.connect(g);
      const stop = ENV2(g, t, vel * 0.16, 0.002, 0.09, 0.18, end, 0.05); osc(ctx, 'sawtooth', f, t, stop, hp); osc(ctx, 'triangle', f * 2, t, stop, hp, 4); },
    glass(ctx, g, f, t, end, vel) { const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), F = f * 2; car.type = mod.type = 'sine'; // an octave up: bells sit above the chords
      car.frequency.setValueAtTime(F, t); mod.frequency.setValueAtTime(F * 4, t); mg.gain.setValueAtTime(F * 1.2, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, F * 0.05), t + 0.5);
      const stop = ENV2(g, t, vel * 0.11, 0.002, 0.5, 0.15, end, 0.4); mod.connect(mg); mg.connect(car.frequency); car.connect(g); car.start(t); mod.start(t); car.stop(stop); mod.stop(stop); },
    choir(ctx, g, f, t, end, vel, br) { const sum = ctx.createGain(); sum.connect(g); const stop = ENV2(g, t, vel * 0.5, 0.35, 0.4, 0.9, end, 0.5);
      [[650, 6, 1], [1080, 8, 0.55], [2650, 10, 0.2]].forEach(([fr, qq, amt]) => { const bp = ctx.createBiquadFilter(), gg = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = fr * Math.min(1.15, br); bp.Q.value = qq; gg.gain.value = amt; bp.connect(gg); gg.connect(sum); [-7, 7].forEach(dt => osc(ctx, 'sawtooth', f, t, stop, bp, dt)); }); },
    chip(ctx, g, f, t, end, vel) { const stop = ENV2(g, t, vel * 0.055, 0.002, 0.2, 0.7, end, 0.02); osc(ctx, 'square', f, t, stop, g); },
    lofikeys(ctx, g, f, t, end, vel, br) { const lp = ctx.createBiquadFilter(), car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), wow = ctx.createOscillator(), wd = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2000 * br; lp.connect(g);
      car.type = mod.type = 'sine'; car.frequency.setValueAtTime(f, t); mod.frequency.setValueAtTime(f, t); mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.12), t + 0.4);
      wow.frequency.value = 0.9; wd.gain.value = 9; wow.connect(wd); wd.connect(car.detune); wd.connect(mod.detune); mod.connect(mg); mg.connect(car.frequency); car.connect(lp);
      const stop = ENV2(g, t, vel * 0.22, 0.005, 0.7, 0.35, end, 0.25); [car, mod, wow].forEach(o => { o.start(t); o.stop(stop); }); },
    pizz(ctx, g, f, t, end, vel, br) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000 * br, t); lp.frequency.exponentialRampToValueAtTime(600, t + 0.25); lp.connect(g);
      const stop = ENV2(g, t, vel * 0.2, 0.003, 0.12, 0.0005, end, 0.08); osc(ctx, 'triangle', f, t, stop, lp); osc(ctx, 'sawtooth', f, t, stop, lp, 5); },
    reese(ctx, g, f, t, end, vel) { const lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), dep = ctx.createGain(), sg = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 1.5; lp.connect(g);
      lfo.frequency.value = 0.35; dep.gain.value = 260; lfo.connect(dep); dep.connect(lp.frequency); sg.gain.value = 0.7; sg.connect(g);
      const stop = ENV2(g, t, vel * 0.2, 0.01, 0.3, 0.9, end, 0.08); [-16, 16].forEach(dt => osc(ctx, 'sawtooth', f, t, stop, lp, dt)); osc(ctx, 'sine', f, t, stop, sg); lfo.start(t); lfo.stop(stop); },
    acid(ctx, g, f, t, end, vel) { const lp = ctx.createBiquadFilter(), sg = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 11; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(320, t + 0.2); lp.connect(g); sg.gain.value = 0.6; sg.connect(g);
      const stop = ENV2(g, t, vel * 0.2, 0.004, 0.2, 0.6, end, 0.05); osc(ctx, 'sawtooth', f, t, stop, lp); osc(ctx, 'sine', f, t, stop, sg); },
    upright(ctx, g, f, t, end, vel) { const lp = ctx.createBiquadFilter(), hg = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.3); lp.connect(g); hg.gain.value = 0.35; hg.connect(lp);
      const stop = ENV2(g, t, vel * 0.5, 0.008, 0.35, 0.3, end, 0.08); osc(ctx, 'sine', f, t, stop, lp); osc(ctx, 'triangle', f * 2, t, stop, hg); },
    fmbass(ctx, g, f, t, end, vel) { const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(); car.type = mod.type = 'sine'; car.frequency.setValueAtTime(f, t); mod.frequency.setValueAtTime(f, t);
      mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.6), t + 0.15); mod.connect(mg); mg.connect(car.frequency); car.connect(g);
      const stop = ENV2(g, t, vel * 0.42, 0.003, 0.22, 0.55, end, 0.06); car.start(t); mod.start(t); car.stop(stop); mod.stop(stop); },
    chipbass(ctx, g, f, t, end, vel) { const stop = ENV2(g, t, vel * 0.42, 0.002, 1, 0.95, end, 0.02); osc(ctx, 'triangle', f, t, stop, g); }
  };
  /* the new kits and percussion (an old kit or sound returns false: it plays exactly as before) */
  function drum2(kind, t, vel, kit, H) {
    const { tone, nz } = H;
    if (kind === 'bongo1' || kind === 'bongo2') { const f = kind === 'bongo1' ? 420 : 310; tone('sine', f * 1.15, f, 0.02, 0.16, vel * 0.42); nz(2000, 0, 0.012, vel * 0.12); return true; }
    if (kind === 'tamb') { nz(6500, 0, 0.11, vel * 0.16, t, 9000); nz(5000, 0, 0.03, vel * 0.12, t + 0.012, 7000); return true; }
    if (kit === '909') {
      if (kind === 'kick') { tone('sine', 180, 48, 0.1, 0.5, vel * 0.9); tone('triangle', 320, 90, 0.025, 0.05, vel * 0.4); nz(3000, 0, 0.01, vel * 0.3); return true; }
      if (kind === 'snare') { tone('triangle', 240, 180, 0.04, 0.1, vel * 0.3); nz(1500, 0, 0.2, vel * 0.45, t, 5000); return true; }
      if (kind === 'hat' || kind === 'ohat') { nz(8000, 0, kind === 'ohat' ? 0.35 : 0.06, vel * 0.2, t, 0, H.hatTo()); return true; }
    } else if (kit === 'jazz') { // brushes
      if (kind === 'snare') { nz(800, 0, 0.26, vel * 0.22, t, 3200); return true; }
      if (kind === 'kick') { tone('sine', 110, 55, 0.08, 0.3, vel * 0.55); return true; }
      if (kind === 'hat' || kind === 'ohat') { nz(6000, 9000, kind === 'ohat' ? 0.2 : 0.05, vel * 0.1, t, 0, H.hatTo()); return true; }
      if (kind === 'clap') { nz(700, 0, 0.2, vel * 0.18, t, 2500); return true; }
    } else if (kit === 'chip') {
      if (kind === 'kick') { tone('square', 200, 50, 0.07, 0.14, vel * 0.42); tone('sine', 140, 45, 0.08, 0.2, vel * 0.5); return true; }
      if (kind === 'snare' || kind === 'clap') { nz(0, 0, 0.12, vel * 0.5); tone('square', 230, 160, 0.05, 0.07, vel * 0.14); return true; }
      if (kind === 'hat' || kind === 'ohat') { nz(9000, 0, kind === 'ohat' ? 0.14 : 0.03, vel * 0.16, t, 0, H.hatTo()); return true; }
      if (kind.startsWith('tom')) { const f = { tom1: 330, tom2: 250, tom3: 190 }[kind] || 250; tone('square', f, f * 0.5, 0.1, 0.14, vel * 0.12); return true; }
    } else if (kit === 'rock') {
      if (kind === 'kick') { tone('sine', 150, 50, 0.09, 0.38, vel * 0.9); tone('triangle', 300, 100, 0.03, 0.06, vel * 0.5); nz(3500, 0, 0.012, vel * 0.4); return true; }
      if (kind === 'snare') { tone('triangle', 210, 175, 0.04, 0.16, vel * 0.42); nz(1200, 0, 0.3, vel * 0.55, t, 3000); return true; }
    }
    return false;
  }
  function setGroove(stem, v) { pushSong(); const g = { ...(S.groove && typeof S.groove === 'object' ? S.groove : {}) }; if (v && GROOVES[stem][v]) g[stem] = v; else delete g[stem]; S.groove = Object.keys(g).length ? g : null;
    try { refresh(); } catch (e) {} try { reschedLive(); } catch (e) {} setStatus(`${STEMS.find(s => s.id === stem).label} pattern: ${v && GROOVES[stem][v] ? GROOVES[stem][v] : 'the style\'s own'}.`); }
  const grooveInfo = () => ({ backing: grooveOf('backing'), bass: grooveOf('bass'), drums: grooveOf('drums') });
  const grooveSay = () => { const gi2 = grooveInfo(), L = st => layers(st)[0]; return `${L('backing')}${gi2.backing ? ' (' + BK_GROOVE[gi2.backing].toLowerCase() + ')' : ''}, ${L('bass')}${gi2.bass ? ' (' + BS_GROOVE[gi2.bass].toLowerCase() + ')' : ''}, ${layers('drums').join(' + ')}${gi2.drums ? ' (' + DR_GROOVE[gi2.drums] + ')' : ''}`; };
  const PATCH = {
    melody: { brightness: 8200, attack: 12, release: 240, echo: 0, volume: 80 },
    backing: { brightness: 5200, attack: 40, release: 520, echo: 0, volume: 62 },
    bass: { brightness: 2600, attack: 8, release: 160, echo: 0, volume: 88 }
  };
  const BUS = { melody: 0.9, backing: 0.62, bass: 0.88, drums: 0.92, fills: 0.6 };
  const SEND = { melody: 0.22, backing: 0.3, bass: 0, drums: 0.06, fills: 0.28 };

  /* ---------------- song state ---------------- */
  const S = { genre: 'electro', mood: 'happy', theme: 'gaming', space: 'stereo', root: 0, mode: 'major', modeOverride: false, bpm: 128, parts: 12, sel: new Set(), partMeta: [], seed: 1, prog: ['I', 'V', 'vi', 'IV'], prog2: null, energy: [], grid: {}, inst: {}, motifs: null, bright: 1, vol: 100, dyn: [], sound: 'modern', tune: 'mix', tempo: 'normal', lenSec: 45, shift: true, alt: null, genres: [], moods: [], themes: [] };
  /* v15.19.0 (Claude): like Soundraw's “dynamic” parts, a song longer than one minute gets TWISTS after the first
     minute: the familiar tune comes back, but every other pair of parts has a new tune, a twist in the chords, an
     extra beat layer and a livelier bass, so it doesn't just repeat. Click ✦ to turn a twist on or off. */
  const LENGTHS = [8, 12, 16, 24, 32, 48];
  /* v15.21.0 (Claude): like Soundraw, a song can be up to 5 minutes long (Length is now a time), and a song longer
     than one minute CHANGES STYLE IN THE MIDDLE: from there on it uses another style's sounds and groove from the
     same family (for example Trap → Drill or Lofi), while the key, the chords, the tunes and the speed stay the
     same, so it is the same song in a different style. (Soundraw's “dynamic tracks” swap to a different set of
     sounds at the midpoint.) Switch it off with “Style change”. */
  const LEN_SEC = [30, 45, 60, 90, 120, 180, 240, 300];
  const partsFor = sec => Math.max(4, Math.round(sec / (8 * 60 / S.bpm)));
  /* COMBINE (like Soundraw's tags): up to 3 genres, 3 moods and 3 themes. Extra genres each get a section of the song
     (Genre 1 → Genre 2 → Genre 3, same tune, chords and key); moods are blended (speed, calm/wild, chords); themes are
     blended (their energy shapes are averaged, their fills are shared). */
  const MAX_TAGS = 3;
  const TEMPOS = [60, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 124, 128, 130, 135, 140, 145, 150, 160, 170, 175, 180];
  const snapBpm = v => TEMPOS.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), TEMPOS[0]); // always a set tempo
  // three speeds, like Soundraw: Normal is the style's own tempo, Slow and Fast are the set tempos about 15 % either side
  function tempoFor(t) { const tb = TF().bpm, n = snapBpm((tb ? Math.max(tb[1], Math.min(tb[2], G().bpm * tb[0])) : G().bpm) * M().bpmMul), i = TEMPOS.indexOf(n); /* Claude (9 Dec): + the theme's speed */ if (t === 'slow') { const v = snapBpm(n * 0.85); return v < n ? v : TEMPOS[Math.max(0, i - 1)]; } if (t === 'fast') { const v = snapBpm(n * 1.15); return v > n ? v : TEMPOS[Math.min(TEMPOS.length - 1, i + 1)]; } return n; }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const tagsOf = (k, main, table) => [main, ...(S[k] || []).filter(id => id !== main && table[id])].slice(0, MAX_TAGS);
  function instOf(id) { const o = { ...JSON.parse(JSON.stringify(GENRE[id].layers)), fills: [...(S.inst.fills || [])] }; if (modern()) ['melody', 'backing'].forEach(st => { o[st] = [...new Set(o[st].map(n => MODERN_SWAP[n] || n))]; }); return themeInst(o); }
  function sectionsFor() {
    const n = S.parts, L = [{ from: 0, genre: S.genre, inst: null }], extra = tagsOf('genres', S.genre, GENRE).slice(1);
    /* 8 Nov (Claude, A5): style changes the USER places on the timeline (from mm:ss to mm:ss, any number, each on/off) */
    const U = (Array.isArray(S.styleSections) ? S.styleSections : []).filter(x => x && x.on !== false && GENRE[x.genre] && x.toSec > x.fromSec).sort((a, b) => a.fromSec - b.fromSec);
    if (U.length) { const ps = 8 * 60 / S.bpm, R = U.map(x => { const a = Math.max(0, Math.round(x.fromSec / ps / 2) * 2); return { a, b: Math.min(n, Math.max(a + 2, Math.round(x.toSec / ps / 2) * 2)), genre: x.genre }; }); /* phrases: start/end on even parts */
      /* 8 Nov (Claude, ChatGPT A5): overlapping ranges - at every part the range that started LAST wins; when it ends, the one still running underneath comes back */
      for (let p = 0; p < n; p++) { let g = S.genre; R.forEach(r => { if (r.a <= p && p < r.b) g = r.genre; }); const last = L[L.length - 1]; if (g !== last.genre) L.push({ from: p, genre: g }); }
      return L; }
    if (extra.length) extra.forEach((id, k) => L.push({ from: Math.max(2, Math.round((k + 1) * n / (extra.length + 1) / 2) * 2), genre: id }));
    else if (false && S.alt && GENRE[S.alt]) L.push({ from: Math.max(2, Math.round(n / 4) * 2), genre: S.alt });
    return L.filter((x, i, a) => i === 0 || (x.from < n && x.from > a[i - 1].from));
  }
  const sectionAt = p => { let c = null; const L = sectionsFor(); L.forEach((x, i) => { if (x.from <= p) c = { ...x, i }; }); return c; };
  const shiftAt = () => { const L = sectionsFor(); return L.length > 1 ? L[1].from : Infinity; };
  const altOn = p => p >= shiftAt();
  function twists() { const ps = 8 * 60 / S.bpm, first = Math.ceil(60 / ps - 1e-9); S.dyn = S.energy.map((e, p) => p >= first && e !== 'outro' && e !== 'quiet' && Math.floor((p - first) / 2) % 2 === 0); }
  function rng(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const level = e => EN[e]?.level ?? 0;
  const G = () => GENRE[S.genre];
  const M = () => { const ids = tagsOf('moods', S.mood, MOOD); if (ids.length < 2) return MOOD[S.mood]; const ms = ids.map(id => MOOD[id]), b = ms[0]; // v15.21.0: blended moods
    return { ...b, label: ms.map(x => x.label).join(' + '), bpmMul: avg(ms.map(x => x.bpmMul)), rest: avg(ms.map(x => x.rest)), bias: Math.round(avg(ms.map(x => x.bias))), bright: avg(ms.map(x => x.bright)), progs: [...b.progs, ...ms.slice(1).filter(x => x.mode === b.mode).flatMap(x => x.progs)] }; };
  const T = () => { if (!THEME[S.theme]) return { id: NO_THEME, label: '', emoji: 'fa-ban', shape: null, fills: noThemeFills() }; // Claude (9 Dec): No theme (or a theme this version does not know) = neutral, random fills from the seed
    const ids = tagsOf('themes', S.theme, THEME); if (ids.length < 2) return THEME[S.theme]; const ts = ids.map(id => THEME[id]), b = ts[0]; // blended themes
    const shape = b.shape.map((e, i) => (i === b.shape.length - 1 ? e : ORDER[Math.round(avg(ts.map(t => Math.max(0, ORDER.indexOf(t.shape[Math.min(i, t.shape.length - 2)])))))]));
    return { ...b, label: ts.map(x => x.label).join(' + '), shape, fills: [...new Set(ts.flatMap(x => x.fills))].slice(0, MAX_LAYERS) }; };
  const partSeconds = () => 8 * 60 / S.bpm; // 2 bars of 4 beats
  const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const layers = stem => (Array.isArray(S.inst[stem]) && S.inst[stem].length ? S.inst[stem] : [CATALOG[stem][0][0]]);

  function chordFor(rn) { rn = fitRn(rn);
    const dim = rn.endsWith('o'), base = dim ? rn.slice(0, -1) : rn;
    const deg = ROMAN[base.toLowerCase()], scale = SCALES[S.mode], pc = (S.root + scale[deg]) % 12, minor = dim || base === base.toLowerCase();
    const iv = dim ? [0, 3, 6] : [0, minor ? 3 : 4, 7];
    if (modern()) { const inKey = new Set(scale.map(v => (S.root + v) % 12)), sev = (!minor && !dim && inKey.has((pc + 11) % 12)) || (minor && !dim && pc === S.root % 12 && (TF().mm || MF().mm)) ? 11 : 10; iv.push(sev);
      return { pc, minor, dim, tones: iv.map(i => (pc + i) % 12), name: NOTES[pc] + (dim ? 'm7b5' : minor ? (sev === 11 ? 'm(maj7)' : 'm7') : sev === 11 ? 'maj7' : '7') }; }
    return { pc, minor, dim, tones: iv.map(i => (pc + i) % 12), name: NOTES[pc] + (dim ? 'dim' : minor ? 'm' : '') };
  }
  const progOf = p => (S.dyn?.[p] && S.prog2 ? S.prog2 : S.prog);
  const chordsOfPart = p => { const pr = progOf(p), q = gi(p); return [chordFor(pr[(q * 2) % 4]), chordFor(pr[(q * 2 + 1) % 4])]; };
  /* 8 Nov (Claude, A6): a part's music comes from its own number g (kept in partMeta), so a moved or duplicated part sounds the same */
  function gi(p) { const m = S.partMeta?.[p]; return m && Number.isInteger(m.g) ? m.g : p; }
  const keyName = () => NOTES[S.root] + ' ' + S.mode;

  function stemDefaults(e, nextE) {
    const lv = level(e), rise = nextE && level(nextE) > lv && e !== 'outro';
    if (e === 'quiet' || e === 'outro') return { melody: 0, backing: 1, bass: 1, drums: 0, fills: rise ? 1 : 0 };
    if (e === 'mid' || e === 'intense') return { melody: 1, backing: 1, bass: 1, drums: 1, fills: rise ? 1 : 0 };
    return { melody: 1, backing: 1, bass: 1, drums: 1, fills: 1 };
  }
  function applyColumn(p) { const d = stemDefaults(S.energy[p], S.energy[p + 1]); STEMS.forEach(st => { S.grid[st.id][p] = d[st.id]; }); }

  /* A4 - energy follows the real blocks (Buffy, 2026-11-06).
     Display only: this never writes S.grid or S.energy. Clicking the Energy row
     explains; it does not rewrite the column. S.energy stays the generation
     intent, so applyColumn() and stemDefaults() keep working for new songs. */
  const ENERGY_W = { melody: .35, bass: .25, drums: .30, fills: .10 };
  const ENERGY_ORDER = ['quiet', 'mid', 'intense', 'extreme'];
  const ENERGY_BANDS = [.75, 1.75, 2.75];
  function energyCellLevel(v) { const n = Math.max(0, Math.min(5, v | 0)); return n >= 2 ? n - 1 : n === 1 ? 2 : 0; }
  function energyScore(p) {
    const core = ['melody', 'bass', 'drums'];
    if (!core.some(k => (S.grid[k] || [])[p] | 0)) return -1;
    let s = 0;
    for (const k in ENERGY_W) s += ENERGY_W[k] * energyCellLevel((S.grid[k] || [])[p] | 0);
    return Math.round(s * 1e6) / 1e6;
  }
  function realEnergy(p) {
    const s = energyScore(p);
    return s < 0 ? -1 : s < ENERGY_BANDS[0] ? 0 : s < ENERGY_BANDS[1] ? 1 : s < ENERGY_BANDS[2] ? 2 : 3;
  }
  function makeMotifClassic(r, base) { // the original tune maker (unchanged)
    const rh = tuneRhythm(); // modern: no sing-song bounce (Claude 9 Dec: the theme's or the mood's rhythm first)
    const tpl = RHYTHMS[rh] || RHYTHMS.bouncy, rest = M().rest + (modern() ? 0.08 : 0);
    const out = []; let deg = Math.floor(r() * 3);
    tpl.forEach(([step, len], idx) => {
      if (idx > 0 && r() < rest) return; // mood decides how much the tune breathes
      const strong = step % 4 === 0;
      if (strong) deg = Math.floor(r() * 3) + (r() < 0.25 ? 3 : 0);
      else deg += r() < 0.5 ? 1 : -1;
      out.push({ step, len, chord: strong, idx: deg + base, dir: r() < 0.5 ? 1 : -1 });
    });
    return out;
  }
  /* v15.53.0 (Claude, merged A+B on owner's request): the FRESH tunes (from Gemini's music lab - ai-team/archive/gemini/LAB-music.txt) sit next to the
     original (classic) tunes. Tune: Mix (default: old + new in every song) / Classic (only the old tunes) / Fresh (only the new). Fresh tunes:
     every genre, mood and theme changes the TUNE, not just the sound. Before, the 12 themes made 1 melody, the 16 moods ~6, the 28 genres 7 (measured by Gemini).
     - mood: its own scale (mode), how far the tune jumps, which way it leans, short or long notes
     - theme: the shape of the tune over 2 bars (arch, climb, hook, pedal, question-and-answer, falling ...)
     - genre: its own rhythm (the genre's template, changed in a fixed way for that genre)
     - the style is mixed into the random seed, so changing it gives a new tune; the same choice always gives the same tune */
  const MOOD_TUNE = { // scale steps from the root, jump chance, biggest jump (scale steps), lean (+ up / - down), note length (gate)
    happy: [[0, 2, 4, 5, 7, 9, 11], 0.30, 4, 0.15, 0.85], chill: [[0, 2, 3, 5, 7, 9, 10], 0.18, 3, -0.05, 1.0], hype: [[0, 2, 3, 5, 7, 8, 10], 0.38, 5, 0.1, 0.6],
    dreamy: [[0, 2, 4, 6, 7, 9, 11], 0.26, 5, 0.1, 1.0], elegant: [[0, 2, 4, 5, 7, 9, 11], 0.22, 3, 0, 0.95], epic: [[0, 2, 3, 5, 7, 8, 11], 0.42, 5, 0.2, 0.95],
    dark: [[0, 1, 3, 5, 7, 8, 10], 0.25, 4, -0.15, 0.85], busy: [[0, 2, 3, 5, 7, 8, 10], 0.34, 3, 0.05, 0.55], angry: [[0, 1, 3, 5, 6, 8, 10], 0.4, 4, -0.1, 0.55],
    restless: [[0, 2, 3, 5, 7, 9, 10], 0.32, 4, 0.05, 0.65], mysterious: [[0, 1, 4, 5, 7, 8, 10], 0.28, 4, -0.05, 0.9], heavy: [[0, 2, 3, 5, 7, 8, 10], 0.15, 2, -0.2, 1.0],
    suspense: [[0, 2, 3, 5, 7, 8, 11], 0.2, 6, 0, 0.8], fear: [[0, 1, 3, 4, 6, 8, 10], 0.3, 6, -0.1, 0.7], scary: [[0, 1, 3, 4, 6, 7, 9, 10], 0.35, 6, -0.15, 0.75],
    horror: [[0, 1, 4, 5, 7, 8, 10], 0.36, 6, -0.2, 0.8] };
  const THEME_SHAPE = { // where the tune goes over 2 bars (8 slots, in scale steps from the start)
    gaming: [0, 4, 0, 4, 2, 5, 1, 0], vlog: [0, 1, 2, 4, 5, 4, 2, 0], cinematic: [0, 0, 1, 2, 3, 5, 6, 7], fashion: [2, 4, 2, 4, 1, 3, 1, 0],
    sports: [0, 2, 3, 5, 6, 7, 8, 7], corporate: [0, 1, 2, 3, 4, 3, 2, 1], ads: [4, 2, 4, 5, 4, 2, 1, 0], tech: [0, 0, 3, 0, 0, 4, 0, -1],
    travel: [0, 2, 4, 3, 5, 4, 2, 0], anime: [7, 6, 5, 4, 5, 3, 2, 0], documentary: [0, 0, 1, 2, 2, 3, 2, 1], horror: [0, 0, 1, 0, -1, 0, 1, -2] };
  const fnv = t => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const moodTune = () => { const t = MOOD_TUNE[S.mood] || MOOD_TUNE.happy; return TF().minor && (MOOD[S.mood] || MOOD.happy).mode === 'major' ? [MOOD_TUNE.suspense[0], ...t.slice(1)] : t; };
  function genreRhythm() { // the genre's template, changed the same way every time for that genre, so all 28 genres differ
    const rh = tuneRhythm(), base = (RHYTHMS[rh] || RHYTHMS.bouncy).map(x => [...x]);
    const r = rng(fnv('rhythm:' + S.genre)), out = [];
    base.forEach(([st, len], k) => {
      const roll = r();
      if (len >= 4 && roll < 0.35) { const a = len >> 1; out.push([st, a], [st + a, len - a]); } // split a long note
      else if (len === 2 && roll > 0.82 && k > 0 && st % 4 !== 0) out.push([st + 1, 1]); // push it off the beat
      else out.push([st, len]);
    });
    if (r() < 0.5 && !out.some(([st]) => st === 15)) out.push([15, 1]); // a pick-up into bar 2
    if (r() < 0.4 && !out.some(([st]) => st === 31)) out.push([31, 1]);
    return out.sort((a, b) => a[0] - b[0]).filter(([st, len], i, a) => !i || st >= a[i - 1][0] + 1);
  }
  function makeMotifFresh(r, base) {
    const tpl = genreRhythm(), rest = M().rest + (modern() ? 0.08 : 0), [sc, jump, maxJ, lean, gate] = moodTune(), shape = THEME_SHAPE[S.theme] || Object.values(THEME_SHAPE)[(S.seed >>> 0) % 12];
    const out = []; let deg = Math.floor(r() * 3), cur = shape[0] + base;
    tpl.forEach(([step, len], idx) => {
      if (idx > 0 && r() < rest) return; // mood decides how much the tune breathes
      const strong = step % 4 === 0, target = shape[Math.min(7, Math.floor(step / 4))] + base;
      if (strong) deg = Math.floor(r() * 3) + (r() < 0.25 ? 3 : 0);
      else deg += r() < 0.5 ? 1 : -1;
      // the line: head for the theme's shape, sometimes with a jump, leaning the mood's way
      const diff = target - cur; let mv;
      if (diff && r() < 0.6) mv = Math.sign(diff) * Math.min(Math.abs(diff), r() < jump ? 1 + Math.floor(r() * maxJ) : 1);
      else mv = r() < jump * 0.5 ? (r() < 0.5 + lean ? 1 : -1) * (2 + Math.floor(r() * (maxJ - 1))) : (r() < 0.5 + lean ? 1 : -1);
      cur = Math.max(-5, Math.min(12, cur + mv));
      out.push({ step, len, chord: strong, idx: deg + base, dir: r() < 0.5 ? 1 : -1, deg: cur, gate });
    });
    return out;
  }
  function shapeFor(n) { // stretch the theme's 8-part shape to 8 / 12 / 16 parts, keep the outro last
    const sh = T().shape || noThemeShape(), out = [];
    for (let p = 0; p < n - 1; p++) out.push(sh[Math.min(sh.length - 2, Math.floor(p * (sh.length - 1) / (n - 1)))]);
    out.push(sh[sh.length - 1]); return out;
  }
  function generate(newSeed) {
    if (newSeed) S.seed = (Math.random() * 1e9) >>> 0;
    const r = rng(S.seed), mood = M();
    S.mode = mood.mode; S.modeOverride = false; S.prog = mood.progs[Math.floor(r() * mood.progs.length)]; S.bright = mood.bright;
    if (TF().minor && S.mode === 'major') S.mode = 'minor'; // Claude (9 Dec): a horror theme plays a major mood in minor - Happy I-V-vi-IV sounds as i-V-VI-iv (fitRn)
    const curve = shapeFor(S.parts);
    for (let p = 0; p < curve.length - 1; p++) { // mood leans the curve calmer or wilder, then a little seeded variety
      if (curve[p] === 'outro') continue;
      let k = ORDER.indexOf(curve[p]);
      if (p > 0) k = Math.max(0, Math.min(3, k + mood.bias));
      const roll = r(); if (p > 0 && roll < 0.18) k = Math.max(0, Math.min(3, k + (roll < 0.09 ? 1 : -1)));
      curve[p] = ORDER[k];
    }
    S.energy = curve; S.grid = {}; STEMS.forEach(st => { S.grid[st.id] = new Array(S.parts).fill(0); });
    for (let p = 0; p < S.parts; p++) applyColumn(p);
    S.motifs = { A: makeMotifClassic(r, 0), B: makeMotifClassic(r, 1) };
    // twists (v15.19.0): two more tunes and a second chord pattern, drawn after the first ones so old songs stay the same
    S.motifs.C = makeMotifClassic(r, 2); S.motifs.D = makeMotifClassic(r, 1);
    { const rm = rng((S.seed ^ fnv(S.genre + '|' + S.mood + '|' + S.theme)) >>> 0); // v15.53.0: the fresh tunes, their own seed (the classic ones stay the same)
      S.motifs.nA = makeMotifFresh(rm, 0); S.motifs.nB = makeMotifFresh(rm, 1); S.motifs.nC = makeMotifFresh(rm, 2); S.motifs.nD = makeMotifFresh(rm, 1); }
    const others = mood.progs.filter(pg => pg.join() !== S.prog.join()); S.prog2 = others.length ? others[Math.floor(r() * others.length)] : [S.prog[2], S.prog[3], S.prog[0], S.prog[1]];
    if (!THEME[S.theme]) S.inst.fills = [...T().fills]; // No theme: every new song gets its own random fills
    if (TF().hits) { const rh = rng(((S.seed >>> 0) ^ 0x51d3) >>> 0); for (let p = 1; p < S.parts - 1; p++) if (!S.grid.fills[p] && level(S.energy[p]) <= 1 && rh() < 0.45) S.grid.fills[p] = 1; } // sudden hits
    twists();
    const fam = GENRES.filter(x => x.family === G().family && x.id !== S.genre && x.id !== 'orchestra'), alt = fam.length ? fam[Math.floor(r() * fam.length)] : null;
    S.alt = alt ? alt.id : null;
  }
  function applyGenre(opts = {}) { const g = G(); S.groove = null; /* Claude (10 Dec): a new style plays its own patterns */ S.inst = { ...JSON.parse(JSON.stringify(g.layers)), fills: [...T().fills] }; if (opts.setTempo) S.bpm = tempoFor(S.tempo || 'normal');
    if (modern()) ['melody', 'backing'].forEach(st => { S.inst[st] = [...new Set(S.inst[st].map(n => MODERN_SWAP[n] || n))]; }); themeInst(S.inst); }
  function resizeParts(n) {
    n = Math.max(4, Math.min(48, Math.round(Number(n) || S.parts)));
    const prev = S.parts; S.parts = n;
    STEMS.forEach(st => { const a = S.grid[st.id] || (S.grid[st.id] = []); while (a.length < n) a.push(0); });
    while (S.energy.length < n) S.energy.push(S.energy[prev - 1] || 'mid');
    if (Array.isArray(S.dyn)) while (S.dyn.length < n) S.dyn.push(false);
  }
  let dragEat = false;
  function movePart(from, to) {
    ensurePartMeta(); const sel = partSelection(), block = phraseCols(sel.includes(from) ? sel : [from]), n = S.parts, gap = to > from ? Math.min(n, to - (to % PH) + PH) : to - (to % PH);
    const before = block.filter(i => i < gap).length, at = Math.max(0, Math.min(n - block.length, gap - before)), rest = [...Array(n).keys()].filter(i => !block.includes(i));
    const order = [...rest.slice(0, at), ...block, ...rest.slice(at)]; if (order.every((v, i) => v === i)) return;
    pushSong(); Object.keys(S.grid).forEach(k => { const a = S.grid[k]; S.grid[k] = order.map(i => a[i]); });
    ['energy', 'dyn', 'partMeta'].forEach(k => { const a = S[k]; if (Array.isArray(a)) S[k] = order.map(i => a[i]); });
    try { const V = VOICE(), on = V?.on?.(); if (on) { const snap = V.snapshot(); snap.on = [...on].map(i => order.indexOf(i)).filter(i => i >= 0); V.restore(snap); } } catch (e) {}
    S.sel = new Set(block.map((_, k) => at + k)); renderGrid(); try { window.GW_SONG_LIVE?.resched?.(); } catch (e) {}
    setStatus(block.length > 1 ? `Moved ${block.length} parts to ${at + 1}–${at + block.length}. (Undo brings them back.)` : `Moved part ${from + 1} to ${at + 1}. (Undo brings it back.)`);
  }
  function ensurePartMeta() { S.partMeta = Array.isArray(S.partMeta) ? S.partMeta : []; while (S.partMeta.length < S.parts) S.partMeta.push({ slot: S.partMeta.length % 4, g: S.partMeta.length }); S.partMeta.forEach((m, i) => { if (m && !Number.isInteger(m.g)) m.g = i; }); }
  function partSelection() { ensurePartMeta(); return [...(S.sel instanceof Set ? S.sel : [])].filter(p => Number.isInteger(p) && p >= 0 && p < S.parts).sort((a, b) => a - b); }
  function togglePartSelection(p, additive) { ensurePartMeta(); if (!(S.sel instanceof Set)) S.sel = new Set(); if (!additive) S.sel = new Set([p]); else if (S.sel.has(p)) S.sel.delete(p); else S.sel.add(p); return [...S.sel]; }
  /* 8 Nov (Claude, owner): a melody PHRASE is 2 parts (start + ending). Adding, copying, moving and removing work on whole phrases,
     and style changes snap to phrase starts, so the music never cuts in the middle of a phrase. */
  const PH = 2;
  const phraseCols = cols => { const set = new Set(); cols.forEach(p => { const a = p - (p % PH); for (let k = a; k < Math.min(S.parts, a + PH); k++) set.add(k); }); return [...set].sort((a, b) => a - b); };
  function flashCols(a, n) { setTimeout(() => { for (let p = a; p < a + n; p++) document.querySelectorAll(`#gwArrGrid .gwarr-cell[data-col="${p}"]`).forEach(c => c.classList.add('gwarr-flash')); try { document.querySelector(`.gwarr-time[data-col="${a + n - 1}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }, 30); }
  function removeParts() {
    DJ.clicks = 0; ensurePartMeta(); let cols = phraseCols(partSelection()); if (!cols.length) cols = phraseCols([S.parts - 1]);
    if (S.parts - cols.length < PH) { setStatus('A song needs at least one phrase (2 parts).'); return; }
    pushSong(); const keep = [...Array(S.parts).keys()].filter(i => !cols.includes(i));
    Object.keys(S.grid).forEach(k => { const a = S.grid[k]; S.grid[k] = keep.map(i => a[i] | 0); });
    ['energy', 'dyn', 'partMeta'].forEach(k => { const a = S[k]; if (Array.isArray(a)) S[k] = keep.map(i => a[i]); });
    try { const V = VOICE(), on = V?.on?.(); if (on) { const sn = V.snapshot(); sn.on = [...on].map(i => keep.indexOf(i)).filter(i => i >= 0); V.restore(sn); } } catch (e) {}
    S.parts = keep.length; S.sel = new Set(); renderGrid(); refreshTop(); try { reschedLive(); } catch (e) {}
    setStatus(`Removed ${cols.length} parts (${cols.length / PH | 0 || 1} phrase${cols.length > PH ? 's' : ''}). Undo brings them back.`);
  }
  /* Claude (8 Nov, owner): song length rules. A Scratch project holds a song of up to 3 minutes. Going longer asks once
     "this project will no longer work in Scratch" (the same one-time question as an extension). After that there is no
     3-minute limit, but at 7 minutes Grapher the DJ says stop and locks Add phrase / Duplicate for a while (each add past
     7 minutes locks it again). 100 steady clicks on the locked button (no pause over 1.5 s, no Remove in between)
     unlock it for good: "Well, suit yourself." */
  const SCRATCH_MAX = 180, DJ_MAX = 420, DJ_LOCK_MS = 45000, DJ = { until: 0, free: false, clicks: 0, last: 0, t: 0 };
  function djSay(text) {
    const host = document.querySelector('#gwArr .gwarr-settings') || document.querySelector('#gwArr .gwarr-head') || document.getElementById('gwArr'); if (!host) return; // Claude (9 Dec): next to the DJ
    let b = document.getElementById('gwArrDjSay'); if (!b) { b = h('div', { id: 'gwArrDjSay', role: 'status' }); host.appendChild(b); }
    b.textContent = text; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 6000);
    setStatus('Grapher the DJ: ' + text);
  }
  function djLockUI() {
    const on = !DJ.free && Date.now() < DJ.until;
    ['gwArrAddPart', 'gwArrDupPart'].forEach(id => { const el = document.getElementById(id); if (el) { el.classList.toggle('gwarr-djlock', on); el.setAttribute('aria-disabled', String(on)); } });
    clearTimeout(DJ.t); if (on) DJ.t = setTimeout(djLockUI, DJ.until - Date.now() + 50);
  }
  function askLong(again) {
    const NS = NSC();
    Promise.resolve(HOST.confirm?.('Longer than 3 minutes?', 'Scratch can only handle a song of up to 3 minutes. A longer song means this project will no longer work in Scratch. It may still run in TurboWarp and ZapWarp.\n\nClick OK if you agree.', 'OK, I agree', 'Cancel') ?? false)
      .then(ok => { if (ok) { NS && NS.set(true); again(); } else setStatus('A Scratch song can be up to 3 minutes.'); });
  }
  function lenOK(n, again) {
    const after = (S.parts + n) * 8 * 60 / S.bpm;
    if (after <= SCRATCH_MAX + 0.01) return true;
    const NS = NSC();
    if (NS && !NS.get()) { askLong(again); return false; }
    if (after <= DJ_MAX + 0.01 || DJ.free) return true;
    const now = Date.now();
    if (now < DJ.until) {
      DJ.clicks = now - DJ.last <= 1500 ? DJ.clicks + 1 : 1; DJ.last = now;
      if (DJ.clicks >= 100) { DJ.free = true; DJ.until = 0; djLockUI(); djSay('Well, suit yourself.'); }
      else setStatus(`Grapher locked this for ${Math.ceil((DJ.until - now) / 1000)} s.`);
      return false;
    }
    const first = !DJ.until; DJ.until = now + DJ_LOCK_MS; DJ.clicks = 0; djLockUI();
    if (first) { djSay("Yo, let's stop this. Let's not go any farther."); return false; }
    djSay('Okay, one more. Now take a break.'); return true;
  }
  function addPart(at) {
    if (Number.isInteger(at) && at < S.parts) return insertPhrase(at);
    const n = S.parts % PH ? PH - (S.parts % PH) : PH; // finish an odd phrase, else add a whole new one
    if (S.parts + n > 256) { setStatus('A song can have up to 256 parts.'); return; }
    if (!lenOK(n, addPart)) return;
    pushSong(); const p0 = S.parts;
    for (let k = 0; k < n; k++) { const p = S.parts, e = S.energy[p - 1] || 'mid';
      STEMS.forEach(st => { const a = S.grid[st.id] || (S.grid[st.id] = []); while (a.length < p) a.push(0); a.push(0); });
      while (S.energy.length < p) S.energy.push('mid'); S.energy.push(e);
      if (!Array.isArray(S.dyn)) S.dyn = []; while (S.dyn.length < p) S.dyn.push(false); S.dyn.push(false);
      ensurePartMeta(); S.partMeta.push({ slot: p % 4, g: p }); S.parts++; }
    S.sel.clear(); renderGrid(); refreshTop(); try { reschedLive(); } catch (e) {}
    flashCols(p0, n); setStatus(`Added a phrase: parts ${p0 + 1}–${S.parts}.`);
  }
  /* 23 Nov (Claude, owner): the + under a phrase adds an empty phrase right after THAT phrase (Generate / Surprise fill it) */
  function insertPhrase(at) {
    at = Math.max(0, Math.min(S.parts, at)); const n = PH;
    if (S.parts + n > 256) { setStatus('A song can have up to 256 parts.'); return; }
    if (!lenOK(n, () => insertPhrase(at))) return;
    pushSong(); ensurePartMeta();
    STEMS.forEach(st => { const a = S.grid[st.id] || (S.grid[st.id] = []); while (a.length < S.parts) a.push(0); a.splice(at, 0, ...new Array(n).fill(0)); });
    while (S.energy.length < S.parts) S.energy.push('mid'); S.energy.splice(at, 0, ...new Array(n).fill(S.energy[at - 1] && S.energy[at - 1] !== 'outro' ? S.energy[at - 1] : 'mid'));
    if (!Array.isArray(S.dyn)) S.dyn = []; while (S.dyn.length < S.parts) S.dyn.push(false); S.dyn.splice(at, 0, ...new Array(n).fill(false));
    S.partMeta.splice(at, 0, ...Array.from({ length: n }, (_, k) => ({ slot: (at + k) % 4, g: at + k })));
    try { const V = VOICE(), on = V?.on?.(); if (on) { const sn = V.snapshot(); sn.on = [...on].map(i => i >= at ? i + n : i); V.restore(sn); } } catch (e) {}
    S.parts += n; S.sel.clear(); renderGrid(); refreshTop(); try { reschedLive(); } catch (e) {}
    flashCols(at, n); setStatus(`Added an empty phrase: parts ${at + 1}–${at + n}. Generate or Surprise me fills it with music.`);
  }
  /* cols: the phrase under the Duplicate button that was clicked; none = the picked phrases, or the last one */
  function duplicateParts(cols) {
    ensurePartMeta();
    let from = Array.isArray(cols) ? phraseCols(cols) : phraseCols(partSelection()); if (!from.length) from = phraseCols([S.parts - 1]);
    if (S.parts + from.length > 256) { setStatus('A song can have up to 256 parts.'); return; }
    if (!lenOK(from.length, () => duplicateParts(cols))) return;
    pushSong();
    const at = from[from.length - 1] + 1;
    const copies = from.map(p => ({ cells: Object.fromEntries(STEMS.map(st => [st.id, S.grid[st.id][p] | 0])), energy: S.energy[p] || 'mid', dyn: !!S.dyn[p], meta: S.partMeta[p] ? { ...S.partMeta[p] } : { slot: p % 4 } }));
    STEMS.forEach(st => { const a = S.grid[st.id]; while (a.length < S.parts) a.push(0); a.splice(at, 0, ...copies.map(c => c.cells[st.id])); });
    S.energy.splice(at, 0, ...copies.map(c => c.energy));
    if (!Array.isArray(S.dyn)) S.dyn = []; while (S.dyn.length < S.parts) S.dyn.push(false); S.dyn.splice(at, 0, ...copies.map(c => c.dyn));
    S.partMeta.splice(at, 0, ...copies.map(c => c.meta));
    S.parts += copies.length; S.sel = new Set(copies.map((_, i) => at + i));
    try { VOICE()?.duplicate?.(at, from); } catch (e) {}
    renderGrid(); refreshTop(); try { reschedLive(); } catch (e) {}
    flashCols(at, copies.length); setStatus('Copied parts ' + (from[0] + 1) + '–' + (from[from.length - 1] + 1) + ' → new parts ' + (at + 1) + '–' + (at + copies.length) + ' (they flash yellow).');
  }
  function setStyle({ genre, mood, theme } = {}) {
    if (genre && GENRE[genre]) S.genre = genre; if (mood && MOOD[mood]) S.mood = mood; if (theme && (THEME[theme] || theme === NO_THEME)) S.theme = theme;
    S.genres = (S.genres || []).filter(x => x !== S.genre); S.moods = (S.moods || []).filter(x => x !== S.mood); S.themes = THEME[S.theme] ? (S.themes || []).filter(x => x !== S.theme) : [];
    if (genre || theme) applyGenre(); else if (mood) S.bright = M().bright; // Claude (9 Dec): a theme brings its own instruments (and fills)
    /* Claude (9 Dec, owner: moods and themes must match 100%): the speed follows the style (Slow / Normal / Fast stay as picked) - it
       used to stay at the old style's speed, so Scary or Heavy kept a dance speed. A Scratch song stays under 3 minutes. */
    if (genre || mood || theme) { const was = S.bpm; S.bpm = tempoFor(S.tempo || 'normal'); if (S.bpm < was && S.parts * 8 * 60 / S.bpm > SCRATCH_MAX + 0.01 && !NSC()?.get?.()) S.bpm = was; }
  }

  /* ---------------- audio building blocks ---------------- */
  const noiseCache = new WeakMap();
  function noise(ctx) { let b = noiseCache.get(ctx); if (!b) { b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseCache.set(ctx, b); } return b; }
  const f0 = n => 440 * Math.pow(2, (n - 69) / 12);
  function env(g, t, peak, a, d, sustain, end, rel) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (sustain != null) { g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * sustain), t + a + d); g.gain.setValueAtTime(Math.max(0.0002, peak * sustain), end); }
    g.gain.exponentialRampToValueAtTime(0.0001, end + rel);
  }
  function osc(ctx, type, freq, t, stop, dest, detune = 0) { const n = ctx.createOscillator(); n.type = type; n.frequency.setValueAtTime(freq, t); if (detune) n.detune.setValueAtTime(detune, t); n.connect(dest); n.start(t); n.stop(stop); return n; }
  function synth(ctx, dest, kind, midi, t, dur, vel) {
    const f = f0(midi), g = ctx.createGain(), br = (S.bright || 1) * (TF().br || 1); g.connect(dest); const end = t + dur;
    if (kind === 'pluck' || kind === 'arp') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.connect(g);
      lp.frequency.setValueAtTime((kind === 'arp' ? 6500 : 5200) * br, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.2);
      osc(ctx, 'sawtooth', f, t, end + 0.35, lp); osc(ctx, 'square', f, t, end + 0.35, lp, 7);
      env(g, t, vel * 0.22, 0.004, 0, null, Math.max(t + 0.08, end - 0.05), 0.25);
    } else if (kind === 'lead') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400 * br; lp.Q.value = 1.2; lp.connect(g);
      const sub = ctx.createGain(); sub.gain.value = 0.12; sub.connect(lp); // Claude (9 Dec, melody check): the octave-below square much softer, so the tune is heard in its own octave (at 0.3+ a pitch check still hears C4 for C5)
      const a = osc(ctx, 'sawtooth', f, t, end + 0.3, lp, -7), b = osc(ctx, 'sawtooth', f, t, end + 0.3, lp, 7), c = osc(ctx, 'square', f / 2, t, end + 0.3, sub);
      const lfo = ctx.createOscillator(), dep = ctx.createGain(); lfo.frequency.value = 5.5; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(9, t + Math.min(0.35, dur)); lfo.connect(dep); [a, b, c].forEach(n => dep.connect(n.detune)); lfo.start(t); lfo.stop(end + 0.3);
      env(g, t, vel * 0.16, 0.02, 0.12, 0.75, end, 0.16);
    } else if (kind === 'vox') {
      const sum = ctx.createGain(); sum.connect(g);
      [[730, 9, 1], [1090, 10, 0.6], [2440, 12, 0.25]].forEach(([fr, qq, amt]) => { const bp = ctx.createBiquadFilter(), gg = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = qq; gg.gain.value = amt; bp.connect(gg); gg.connect(sum); osc(ctx, 'sawtooth', f, t, end + 0.2, bp); });
      env(g, t, vel * 0.9, 0.01, 0.05, 0.8, Math.max(t + 0.05, end - 0.04), 0.08);
    } else if (kind === 'strings') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300 * br; lp.connect(g);
      [-9, 0, 9].forEach(dt => osc(ctx, 'sawtooth', f, t, end + 0.6, lp, dt));
      env(g, t, vel * 0.075, 0.32, 0.2, 0.85, end, 0.5);
    } else if (kind === 'sub') {
      osc(ctx, 'sine', f, t, end + 0.2, g); env(g, t, vel * 0.55, 0.012, 0.1, 0.85, end, 0.12);
    } else if (kind === '808') {
      const mo = modern(), drive = mo ? 3.4 : 2.2, sh = ctx.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const v = i / 512 - 1; curve[i] = Math.tanh(drive * v) / (mo ? Math.tanh(drive) : 1); } sh.curve = curve; sh.connect(g);
      const n = ctx.createOscillator(); n.type = 'sine'; const last = dest.__last808;
      if (mo && last && t - last.end < 0.08 && last.f !== f && Math.abs(Math.log2(f / last.f)) <= 1) { n.frequency.setValueAtTime(last.f, t); n.frequency.exponentialRampToValueAtTime(f, t + 0.09); } // modern: slide from the last 808 note
      else { n.frequency.setValueAtTime(f * 2.4, t); n.frequency.exponentialRampToValueAtTime(f, t + 0.07); }
      dest.__last808 = { f, end }; n.connect(sh); n.start(t); n.stop(end + 0.6);
      env(g, t, vel * (mo ? 0.36 : 0.42), 0.005, 0, null, end, mo ? 0.45 : 0.35);
    } else if (kind === 'synthbass') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 7; lp.frequency.setValueAtTime(1700, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.22); lp.connect(g);
      osc(ctx, 'sawtooth', f, t, end + 0.2, lp); osc(ctx, 'square', f / 2, t, end + 0.2, lp);
      env(g, t, vel * 0.32, 0.005, 0.15, 0.6, end, 0.08);
    } else if (kind === 'bell') { // FM bell: glassy and dark, the trap / drill melody sound
      const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(); car.type = 'sine'; mod.type = 'sine';
      car.frequency.setValueAtTime(f, t); mod.frequency.setValueAtTime(f * 3.5, t); mg.gain.setValueAtTime(f * 2.4, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.12), t + 0.8);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); car.start(t); mod.start(t); car.stop(end + 1.3); mod.stop(end + 1.3);
      /* 9 Dec (melody check): fast notes ring shorter, so a quick bell melody stays clear (long notes ring as before) */
      const bd = end - t; env(g, t, vel * 0.3, 0.003, Math.min(0.45, bd + 0.1), 0.3, Math.max(t + Math.min(0.46, bd + 0.12), end), Math.min(0.9, 0.3 + bd * 1.3));
    } else if (kind === 'darkpluck') { // two detuned saws through a closing filter, no squares
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1; lp.connect(g);
      lp.frequency.setValueAtTime(2600 * br, t); lp.frequency.exponentialRampToValueAtTime(420, t + 0.28);
      osc(ctx, 'sawtooth', f, t, end + 0.45, lp, -8); osc(ctx, 'sawtooth', f, t, end + 0.45, lp, 8); const sub = ctx.createGain(); sub.gain.value = 0.1; sub.connect(g); osc(ctx, 'sine', f / 2, t, end + 0.45, sub); // Claude (9 Dec, melody check): a much softer octave below, so the tune is heard where it is written
      env(g, t, vel * 0.2, 0.004, 0, null, Math.max(t + 0.1, end - 0.05), 0.4);
    } else if (kind === 'keys') { // warm electric piano (FM): a soft bark that fades into a round tone
      const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), c2 = ctx.createOscillator(), g2 = ctx.createGain();
      car.type = mod.type = c2.type = 'sine'; car.frequency.setValueAtTime(f, t); mod.frequency.setValueAtTime(f, t); c2.frequency.setValueAtTime(f * 2, t);
      mg.gain.setValueAtTime(f * 1.3, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.15), t + 0.5); g2.gain.value = 0.12;
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); c2.connect(g2); g2.connect(g); [car, mod, c2].forEach(o => { o.start(t); o.stop(end + 0.5); });
      env(g, t, vel * 0.2, 0.005, 0.9, 0.4, Math.max(t + 0.91, end), 0.35);
    } else if (kind === 'widepad') { // four detuned saws, slow and soft
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500 * br; lp.Q.value = 0.6; lp.connect(g);
      [-14, -5, 5, 14].forEach(dt => osc(ctx, 'sawtooth', f, t, end + 0.9, lp, dt));
      env(g, t, vel * 0.05, 0.45, 0.3, 0.85, Math.max(t + 0.76, end), 0.8);
    } else if (kind === 'slap') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2800, t); lp.frequency.exponentialRampToValueAtTime(800, t + 0.12); lp.connect(g);
      osc(ctx, 'triangle', f, t, end + 0.2, lp); osc(ctx, 'sawtooth', f * 2, t, t + 0.05, lp);
      env(g, t, vel * 0.5, 0.003, 0.1, 0.45, end, 0.1);
    } else if (SYNTH2[kind]) SYNTH2[kind](ctx, g, f, t, end, vel, br); // Claude (10 Dec): the new sounds
  }
  function chain(ctx, dest, hp, bp, lp) { // filters are linear, so one chain per (bus, settings) serves every hit
    const key = [hp, bp, lp].join('|'); dest.__chains = dest.__chains || {}; if (dest.__chains[key]) return dest.__chains[key];
    let head = null, tail = null; const add = (type, f, qq) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (qq) n.Q.value = qq; if (tail) tail.connect(n); else head = n; tail = n; };
    if (hp) add('highpass', hp); if (bp) add('bandpass', bp, 0.9); if (lp) add('lowpass', lp);
    if (!head) return dest; tail.connect(dest); return (dest.__chains[key] = head);
  }
  let LCAP = null; /* Claude (8 Dec, owner): set only while layerNotes() reads one layer (see there) */
  function playSpec(ctx, dest, stem, spec, midi, t, dur, vel) {
    if (LCAP) { if (stem === LCAP.stem) LCAP.out.push([t, dur, midi]); return; } /* Claude (8 Dec, owner): layerNotes() writes the notes down, no sound */
    vel *= PVOL * ((TF().lv || {})[stem] || 1); // Claude (9 Dec): the part's loudness and the theme's balance (a cinematic's strings louder ...)
    if (spec.startsWith('studio:') && IS()?.scheduleInstrumentNote) {
      try { const p = { ...PATCH[stem] }; p.brightness = Math.round(p.brightness * (S.bright || 1) * (TF().br || 1) * (modern() ? 0.62 : 1)); IS().scheduleInstrumentNote(ctx, midi, t, dur, vel, dest, spec.slice(7), p); return; } catch {} // modern: darker, less toy-like
    }
    synth(ctx, dest, spec.startsWith('synth:') ? spec.slice(6) : (stem === 'bass' ? 'sub' : 'pluck'), midi, t, dur, vel);
  }
  // Layer mix: the first layer leads; extra layers sit a little lower. Extra bass layers are high-passed
  // so they add punch and grit without fighting the foundation's low end.
  function layerPlan(ctx, b, stem) {
    const ls = layers(stem), k = ls.length === 1 ? 1 : 1.2 / Math.sqrt(ls.length);
    if (LCAP) return [{ name: ls[0], spec: specOf(stem, ls[0]), vel: k, dest: b[stem] }]; /* Claude (8 Dec, owner): layerNotes() reads the lead layer only (the first one leads) */
    return ls.map((name, i) => ({ name, spec: specOf(stem, name), vel: k * (i === 0 ? 1 : 0.8), dest: stem === 'bass' && i > 0 ? chain(ctx, b.bass, 150, 0, 0) : b[stem] }));
  }
  const metals = new WeakMap();
  function metal(ctx) { // six square waves at odd ratios: the classic drum-machine cymbal, made once
    let b = metals.get(ctx); if (b) return b; const sr = ctx.sampleRate, n = sr * 2; b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0), fr = [205.3, 304.4, 369.6, 522.7, 540, 800];
    for (let i = 0; i < n; i++) { let v = 0; for (const x of fr) v += ((i * x / sr) % 1) < 0.5 ? 1 : -1; d[i] = v / 6 + (Math.random() * 2 - 1) * 0.15; } metals.set(ctx, b); return b;
  }
  function drum(ctx, dest, kind, t, vel, kit) {
    if (LCAP) { if (kind !== 'dust') LCAP.out.push([t, 0, kind]); return; } /* Claude (8 Dec, owner): layerNotes() writes the hits down, no sound */
    vel *= PVOL;
    const g = dest;
    const hatTo = () => dest.__hatPan || (dest.__hatPan = (() => { try { const p = ctx.createStereoPanner(); p.pan.value = 0.32; p.connect(dest); return p; } catch (e) { return dest; } })());
    const nz = (hp, lp, dur, amp, at = t, bp, to = g) => { const s = ctx.createBufferSource(); s.buffer = noise(ctx); const a = ctx.createGain(); s.connect(a); a.connect(chain(ctx, to, hp, bp, lp)); a.gain.setValueAtTime(Math.max(0.0002, amp), at); a.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.start(at, Math.random() * Math.max(0, 1.9 - dur)); s.stop(at + dur + 0.02); };
    const tone = (type, f1, f2, glide, dur, amp, at = t) => { const n = ctx.createOscillator(), a = ctx.createGain(); n.type = type; n.frequency.setValueAtTime(f1, at); if (f2) n.frequency.exponentialRampToValueAtTime(f2, at + glide); n.connect(a); a.connect(g); a.gain.setValueAtTime(Math.max(0.0002, amp), at); a.gain.exponentialRampToValueAtTime(0.0001, at + dur); n.start(at); n.stop(at + dur + 0.02); };
    const lofi = kit === 'lofi', lpf = lofi ? 5200 : 0;
    const mt = (hp, bp, dur, amp) => { const s2 = ctx.createBufferSource(); s2.buffer = metal(ctx); const a = ctx.createGain(); s2.connect(a); a.connect(chain(ctx, g, hp, bp, lofi ? 9000 : 0)); a.gain.setValueAtTime(Math.max(0.0002, amp), t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s2.start(t, Math.random() * 1.5); s2.stop(t + dur + 0.02); };
    if (drum2(kind, t, vel, kit, { tone, nz, hatTo })) return; // Claude (10 Dec): the new kits and percussion
    if (modern()) { // v15.20.0 modern kit voices
      if (kind === 'hat' || kind === 'ohat') { const pan = hatTo(); // 6 Dec: hats a little to the right
        const s2 = ctx.createBufferSource(); s2.buffer = metal(ctx); const a2 = ctx.createGain(); s2.connect(a2); a2.connect(chain(ctx, pan, 7000, 10000, lofi ? 9000 : 0)); const dur = kind === 'ohat' ? 0.32 : 0.05, amp = vel * (lofi ? 0.2 : 0.26);
        a2.gain.setValueAtTime(Math.max(0.0002, amp), t); a2.gain.exponentialRampToValueAtTime(0.0001, t + dur); s2.start(t, Math.random() * 1.5); s2.stop(t + dur + 0.05); return; }
      if (kind === 'snare') { tone('triangle', 200, 165, 0.03, 0.12, vel * 0.34); nz(1800, lpf, lofi ? 0.16 : 0.22, vel * 0.5, t, 3400); return; }
      if (kind === 'clap') { [0, 0.009, 0.019, 0.03].forEach(d => nz(900, 0, 0.025, vel * 0.42, t + d, 1500)); nz(900, 0, 0.26, vel * 0.3, t + 0.035, 1350); return; }
      if (kind === 'dust') { nz(1200, 7000, 0.004, vel * 0.3); return; }
    }
    if (kind === 'kick') {
      const boom = kit === '808'; tone('sine', boom ? 120 : 155, boom ? 38 : 47, boom ? 0.22 : 0.12, boom ? 0.9 : 0.36, vel * (boom ? 0.85 : 0.8));
      tone('triangle', boom ? 230 : 280, 95, 0.04, 0.07, vel * 0.42); // v15.19.0: the knock you hear on small speakers
      if (!lofi) nz(2500, 0, 0.014, vel * 0.34);
    } else if (kind === 'snare') {
      nz(0, lpf, lofi ? 0.13 : 0.17, vel * 0.42, t, 1900); tone('triangle', 190, 0, 0, 0.09, vel * 0.32);
    } else if (kind === 'clap') {
      [0, 0.011, 0.023].forEach(d => nz(0, 0, 0.03, vel * 0.4, t + d, 1400)); nz(0, 0, 0.17, vel * 0.3, t + 0.03, 1300);
    } else if (kind === 'hat' || kind === 'ohat') {
      nz(lofi ? 6000 : 7600, lofi ? 9500 : 11500, kind === 'ohat' ? 0.26 : 0.045, vel * (lofi ? 0.16 : 0.18), t, 0, hatTo()); // 6 Dec: Playful hats softer on top, to the side
    } else if (kind === 'shaker') {
      nz(5200, 11000, 0.06, vel * 0.09);
    } else if (kind === 'rim') {
      tone('triangle', 1750, 0, 0, 0.04, vel * 0.32); nz(3000, 0, 0.015, vel * 0.18);
    } else if (kind === 'cowbell') {
      tone('square', 562, 0, 0, 0.22, vel * 0.09); tone('square', 845, 0, 0, 0.18, vel * 0.07);
    } else if (kind === 'ride') {
      nz(6200, 0, 0.45, vel * 0.1); tone('sine', 3150, 0, 0, 0.5, vel * 0.04);
    } else if (kind === 'timp') {
      tone('sine', 95, 70, 0.3, 0.9, vel * 0.8);
    } else if (kind.startsWith('tom')) {
      const base = { tom1: 210, tom2: 165, tom3: 125 }[kind] || 160; tone('sine', base, base * 0.62, 0.24, 0.32, vel * 0.6);
    } else if (kind === 'crash') {
      nz(4200, 0, 1.6, vel * 0.22);
    }
  }
  /* v15.19.0 (Claude): a stronger mix. Measured before: 47–75 % of a song's energy sat under 120 Hz, which laptop
     and phone speakers can't play, so songs sounded thin and the deep bass used up all the loudness.
       • rumble under 30 Hz is cut;
       • bass harmonics: a copy of the bass is driven hard and only its overtones are kept, so you HEAR the bass
         line on small speakers (the “missing fundamental” trick);
       • drums get a little parallel drive for punch;
       • master: glue compressor → make-up gain → soft saturation → limiter, then Volume;
       • the reverb is the same in every part (it was random per part) and is made once. */
  const MIX = { bass: 0.7, harm: 0.55, drumDrive: 0.4, makeup: 1.35 };
  const curves = new Map();
  function soft(drive) { let c = curves.get(drive); if (!c) { c = new Float32Array(2048); const k = Math.tanh(drive); for (let i = 0; i < 2048; i++) c[i] = Math.tanh(drive * (i / 1023.5 - 1)) / k; curves.set(drive, c); } return c; }
  const irs = new Map();
  function reverbIR(ctx) {
    const sr = ctx.sampleRate; let ch = irs.get(sr);
    if (!ch) { const len = Math.floor(sr * 2.2), r = rng(0x5eed); ch = [0, 1].map(() => { const d = new Float32Array(len); for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3.2); return d; }); irs.set(sr, ch); }
    const ir = ctx.createBuffer(2, ch[0].length, sr); ch.forEach((d, c) => ir.copyToChannel(d, c)); return ir;
  }
  /* 6 Dec (Claude, owner: "surround sound, 3D or 8D - super melting brain music"): Space = Stereo | 3D | 8D.
     Each stem goes through an HRTF panner (the 3D hearing model games use; best with headphones). 3D: a fixed stage around
     you (melody in front, pads behind on both sides, fills above, hats to the right). 8D: the melody circles your head every
     4 bars, the pads swirl the other way every 8, fills spin every bar, hats every 2 bars, and a sound behind you gets a
     little darker. Bass, kick and snare stay in the middle so the beat stays solid. Circles are oscillators (live and saved
     songs), started at the right angle for every part, so the motion never jumps between parts. */
  /* 9 Dec (Claude, owner: "Stereo + 3D + 8D"): 3d8d = the 3D stage for the pads and fills, the 8D circles for the melody and hats */
  const SPACE_SAY = { stereo: 'Stereo: the normal sound.', '3d': 'Stereo + 3D: the music sits all around you. Best with headphones.', '8d': 'Stereo + 8D: the music circles around your head. Put on headphones!', '3d8d': 'Stereo + 3D + 8D: the pads and fills sit around you, the melody and hi-hats circle your head. Put on headphones!' };
  const spins = () => S.space === '8d' || S.space === '3d8d';
  function space3d(ctx, b, rumble, verb, gain, filt, songT0) {
    const sp = S.space, beat = 60 / (S.bpm || 100); if (sp !== '3d' && sp !== '8d' && sp !== '3d8d') return null;
    const R = { stems: {}, oscs: [], hatIn: null, hatOut: null };
    const pan = (x, y, z, to = rumble) => { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0; p.maxDistance = 100;
      p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; if (to) p.connect(to); return p; };
    const wave = (re, im) => ctx.createPeriodicWave(new Float32Array([0, re]), new Float32Array([0, im]), { disableNormalization: true });
    // a circle around your head: x = sin(theta), z = -cos(theta) (theta 0 = straight ahead). Low notes hardly change between
    // the ears in real life, so a left / right pan rides along with the circle to make the motion clear on every sound.
    const orbit = (y, beats, dir, ph0, dark, to = rumble) => {
      const per = beats * beat, w = 2 * Math.PI / per, ts = ctx.currentTime, ph = dir * w * (ts - songT0) + ph0;
      const p = pan(0, y, 0, null), lr = ctx.createStereoPanner(); p.connect(lr); if (to) lr.connect(to);
      const ox = ctx.createOscillator(), oz = ctx.createOscillator(), kx = gain(0.6); ox.frequency.value = oz.frequency.value = 1 / per;
      ox.setPeriodicWave(wave(Math.sin(ph), dir * Math.cos(ph))); oz.setPeriodicWave(wave(-Math.cos(ph), dir * Math.sin(ph)));
      ox.connect(p.positionX); oz.connect(p.positionZ); ox.connect(kx); kx.connect(lr.pan); ox.start(ts); oz.start(ts); R.oscs.push(ox, oz);
      if (dark) { const k = gain(-3500); oz.connect(k); k.connect(dark.frequency); } // a sound behind you is a little darker
      return [p, lr];
    };
    const lpTo = (n, f, dest) => { const lp = filt('lowpass', f, 0.5); n.connect(lp); lp.connect(dest); return lp; };
    if (sp === '3d' || sp === '3d8d') { // a fixed stage around you (3D + 8D: the pads and fills stay on it)
      R.stems.backing = n => { const d = ctx.createDelay(0.05); d.delayTime.value = 0.014; lpTo(n, 7000, pan(-1, 0, 0.55)); n.connect(d); lpTo(d, 7000, pan(1, 0, 0.55)); };
      R.stems.fills = n => lpTo(n, 8000, pan(0, 0.85, 0.5));
    }
    if (sp === '3d') {
      R.stems.melody = n => n.connect(pan(-0.3, 0.15, -1));
      R.hatIn = R.hatOut = pan(0.75, 0.1, -0.65, null);
    } else { // 8D: everything except bass, kick and snare moves (3D + 8D: the melody and the hats)
      R.stems.melody = n => { const lp = filt('lowpass', 9500, 0.5), [p] = orbit(0.1, 16, 1, 0, lp); n.connect(lp); lp.connect(p); };
      if (sp === '8d') {
        R.stems.backing = n => { const d = ctx.createDelay(0.05); d.delayTime.value = 0.014; n.connect(d);
          [[n, 0], [d, Math.PI]].forEach(([src, ph]) => { const lp = filt('lowpass', 9500, 0.5), [p] = orbit(0, 32, -1, ph, lp); src.connect(lp); lp.connect(p); }); };
        R.stems.fills = n => { const [p] = orbit(0.4, 4, 1, Math.PI / 2); n.connect(p); };
      }
      const [hp, hlr] = orbit(0.1, 8, -1, Math.PI / 3, null, null); R.hatIn = hp; R.hatOut = hlr;
    }
    return R;
  }
  function buses(ctx, out, songT0) {
    const filt = (type, f, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; };
    const shaper = drive => { const n = ctx.createWaveShaper(); n.curve = soft(drive); n.oversample = '2x'; return n; };
    const gain = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const rumble = filt('highpass', 30, 0.7);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22; comp.knee.value = 8;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    const master = gain(0.95 * Math.max(0, S.vol ?? 100) / 100);
    if (modern() && DUSTY.includes(S.genre)) { const warm = filt('lowpass', 7200, 0.5); rumble.connect(warm); warm.connect(comp); } else rumble.connect(comp); // v15.20.0: warm, tape-like top for dusty genres
    comp.connect(gain(MIX.makeup)).connect(shaper(1.1)).connect(lim).connect(master); master.connect(out);
    const verb = ctx.createConvolver(); verb.buffer = reverbIR(ctx); const vret = gain(spins() ? 0.7 : 0.55); verb.connect(vret); vret.connect(rumble); // 8D: a bigger room
    const b = { __master: master };
    /* 6 Dec (Claude, owner: "most Song maker sounds are childish"): measured against the owner's menu song, every Song maker mix
       was mono (stereo width 0.02 vs 0.59) and dry. Modern sound: pads, keys and fills get a wide stereo picture (Haas), the melody
       gets a dotted-8th echo that bounces left / right, hi-hats sit a little to the side, more room; bass and kick stay in the middle.
       Playful (classic) keeps the old mono sound. */
    const SP = space3d(ctx, b, rumble, verb, gain, filt, songT0 ?? ctx.currentTime);
    const mo = modern(), WSEND = mo ? { melody: 0.3, backing: 0.42, fills: 0.36 } : { melody: 0.26, backing: 0.36, fills: 0.32 }; // 6 Dec (owner): Playful too
    const haas = (g, ms) => { const mono = gain(1), m = ctx.createChannelMerger(2), d = ctx.createDelay(0.05); mono.channelCount = 1; mono.channelCountMode = 'explicit';
      d.delayTime.value = ms / 1000; g.connect(mono); mono.connect(m, 0, 0); mono.connect(d); d.connect(m, 0, 1); m.connect(rumble); };
    const echo = g => { const beat = 60 / (S.bpm || 100), dl = ctx.createDelay(2), dr = ctx.createDelay(2), fb = gain(0.32), send = gain(mo ? 0.2 : 0.15), m = ctx.createChannelMerger(2), lp = filt('lowpass', 3200, 0.5), hp = filt('highpass', 300, 0.5);
      dl.delayTime.value = dr.delayTime.value = Math.min(1.9, beat * 0.75); g.connect(send); send.connect(hp); hp.connect(lp); lp.connect(dl); dl.connect(m, 0, 0); dl.connect(dr); dr.connect(m, 0, 1); dr.connect(fb); fb.connect(dl); m.connect(rumble); };
    STEMS.forEach(st => { const g0 = gain(st.id === 'bass' ? MIX.bass : BUS[st.id] * (st.id === 'drums' ? (mo ? 0.85 : 0.9) : 1)); // drums a little under the music
      // Playful: the music box and square plucks lose their sting (a soft top on the melody only); bright and happy stays
      let g = g0; if (!mo && st.id === 'melody') { const top = filt('highshelf', 6500); top.gain.value = -6; g0.connect(top); g = top; }
      const sp3 = SP && SP.stems[st.id];
      if (sp3) sp3(g); else if (st.id === 'backing' || st.id === 'fills') haas(g, st.id === 'backing' ? (mo ? 16 : 14) : 11); else g.connect(rumble);
      if (st.id === 'melody' && !spins()) echo(g); // 8D: the circle is the movement, no left / right echo fighting it
      const sv = WSEND[st.id] ?? SEND[st.id]; if (sv) { const sd = gain(sv); g.connect(sd); sd.connect(verb); } b[st.id] = g0; });
    if (SP?.hatIn) { SP.hatOut.connect(b.drums); b.drums.__hatPan = SP.hatIn; } // hats through the drum bus, from their place in 3D
    b.__oscs = SP?.oscs || [];
    // bass harmonics (parallel): lows only → hard drive → keep the overtones → mix back
    b.bass.connect(filt('lowpass', 320, 0.7)).connect(shaper(5)).connect(filt('highpass', 190, 0.7)).connect(gain(MIX.harm)).connect(rumble);
    // drum punch (parallel drive)
    b.drums.connect(shaper(3)).connect(filt('highpass', 110, 0.7)).connect(gain(MIX.drumDrive)).connect(rumble);
    return b;
  }

  /* ---------------- arrangement → notes ---------------- */
  function bassNote(c, role) {
    const root = 28 + (((role === 'k' ? S.root : c.pc) - 4) % 12 + 12) % 12; // k: the key's root under every chord (a pedal)
    return root + ({ r: 0, 3: c.dim || c.minor ? 3 : 4, 5: c.dim ? 6 : 7, 8: 12, 7: 10 }[role] ?? 0);
  }
  // v15.53.0 (Claude, merged A+B): the melody notes of one part, worked out without sound (schedulePart plays them; melodyNotes() shows them)
  function melodyLine(p, lv, chords, tw) {
    if (leadMine()) return myLine(p, lv, tw, chords);
    const mo = S.motifs, fr = !!mo.nA; // Claude (9 Dec, owner): one made-up tune, "Classic Song maker" = the old + new tunes together (Classic-only and Fresh-only are gone)
    const motif = (fr ? (tw ? [mo.nC, mo.C, mo.nD, mo.nC] : [mo.A, mo.A, mo.nA, mo.B]) : (tw && mo.C ? [mo.C, mo.C, mo.D, mo.C] : [mo.A, mo.A, mo.B, mo.A]))[p % 4], inScale = new Set(SCALES[S.mode].map(v => (S.root + v) % 12));
    const MO = melOct(), sc = S.modeOverride ? SCALES[S.mode] : moodTune()[0], hiM = (modern() ? 77 : 84) + MO, loM = (modern() ? 57 : 62) + MO; let prev = (modern() ? 64 : 72) + chords[0].pc + MO; // modern: an octave lower, less like a nursery tune (Claude 9 Dec: + the theme's / mood's register)
    const vr = modern() && p >= 2 ? rng(((S.seed >>> 0) ^ Math.imul(p + 1, 2654435761)) >>> 0) : null; // same tune, a little different every part (rhythm and main notes stay)
    const out = [], strong = []; let keep = 0;
    motif.forEach(ev => {
      if (lv === 1 && !ev.chord && (ev.deg == null || (keep++ % 2))) return; // mid: a simpler tune (classic: no passing notes; fresh: every other one)
      strong.push(!!ev.chord);
      const c = chords[ev.step >= 16 ? 1 : 0];
      let midi;
      if (ev.chord) { const ci = ((ev.idx % 4) + 4) % 4; midi = 60 + (ci === 3 ? c.pc + 12 : c.tones[ci]); while (midi < prev - 6) midi += 12; while (midi > prev + 6) midi -= 12; }
      else if (ev.deg != null) { // the mood's scale, from the theme's shape: real jumps, not only one step
        const d = ev.deg + (vr && vr() < 0.25 ? (vr() < 0.5 ? 1 : -1) : 0), n = sc.length, o = Math.floor(d / n), pc = sc[((d % n) + n) % n];
        midi = (modern() ? 60 : 72) + S.root + pc + 12 * o; while (midi < prev - 9) midi += 12; while (midi > prev + 9) midi -= 12;
      } else { const dv = vr && vr() < 0.3 ? -ev.dir : ev.dir; midi = prev + dv; let guard = 0; while (!inScale.has(((midi % 12) + 12) % 12) && guard++ < 3) midi += dv; }
      midi = leading(midi, c); while (midi > hiM) midi -= 12; while (midi < loM) midi += 12; prev = midi;
      out.push([ev.step, ev.len * 0.92 * (ev.chord ? 1 : (ev.gate || 1)), midi]);
    });
    return modern() ? sparseLine(out, strong, lv) : out; // Playful keeps its bouncy tunes
  }
  /* 6 Dec (Claude, owner: "make the Song maker's own melodies sparser, the best ever"): measured, our modern tunes played
     1.0 notes a beat, mostly short (under a beat) and often off the beat (house: never on it). SOUNDRAW's trap melodies
     (measured by numbers only): 0.3-0.9 a beat, on the beat, a beat or longer. So in the modern sound a tune keeps its
     strongest notes (bar starts, beats, chord tones, long ones), and each one rings on until the next. How many it keeps
     depends on the genre: laid-back styles fewer, dance styles a few more, busy parts one more. */
  const SPARSE = { trap: 5, drill: 5, phonk: 5, sexydrill: 5, rnb: 5, lofi: 5, boombap: 5, westcoast: 5, reggae: 5, dancehall: 6, reggaeton: 6,
    worldhh: 6, afrobeats: 6, electronica: 5, dnb: 5, techno: 6, orchestra: 6, jazz: 7, electro: 7, house: 7, techhouse: 7, garage: 7, jersey: 7,
    tropical: 7, citypop: 7, funk: 7, rock: 7, country: 7 };
  function sparseLine(out, strong, lv) {
    if (out.length < 3) return out;
    const max = Math.max(2, (SPARSE[S.genre] || 6) + (lv >= 4 ? 1 : 0) - (lv <= 1 ? 1 : 0) + ((TF().mel || {}).keep || 0) + (MF().keep || 0)), cap = (SPARSE[S.genre] || 6) <= 5 ? 8 : 6; // Claude (9 Dec): busy moods / action themes keep more notes, calm ones fewer
    const score = (n, i) => (n[0] % 16 === 0 ? 4 : 0) + (n[0] % 8 === 0 ? 1.5 : 0) + (n[0] % 4 === 0 ? 3 : 0) + (n[0] % 2 ? -2 : 0) + (strong[i] ? 2 : 0) + Math.min(2, n[1] / 4) - i * 0.01;
    let keep = out.map((n, i) => [score(n, i), i]).sort((x, y) => y[0] - x[0]).slice(0, max).map(x => x[1]);
    if (!keep.includes(0)) keep[keep.length - 1] = 0; // the tune still starts where it starts
    keep = [...new Set(keep)].sort((x, y) => x - y);
    return keep.map((i, k) => { const n = out[i], room = (k + 1 < keep.length ? out[keep[k + 1]][0] : 32) - n[0]; return [n[0], Math.min(room * 0.98, Math.max(n[1], Math.min(cap, room) * 0.94)), n[2]]; }); // never into the next note
  }
  /* v15.54.0 (Claude, owner's TODO 2026-10-21 "Create Melody"): a melody the user drew in Instruments -> Create Melody.
     notes: [{ step 0-31, len in steps, deg 0-7 }] (deg = do re mi ... do). It follows the song's key and the mood's scale.
     Twist parts play it a little higher; calm (mid) parts keep the notes on the beat. */
  function myLine(p, lv, tw, chords) {
    const sc = S.modeOverride ? SCALES[S.mode] : moodTune()[0], n = sc.length, base = (modern() ? 60 : 72) + S.root - (S.root > 5 ? 12 : 0);
    let list = mySlice('melody', S.myMelody, p).filter(x => x && x.step >= 0 && x.step < 32);
    if (lv === 1) { const k = list.filter(x => x.step % 4 === 0 || x.len >= 4); if (k.length) list = k; }
    return list.map(x => { if (Number.isFinite(x.n)) return [x.step, Math.max(1, x.len) * 0.92, x.n]; /* Spark Studio 3: a real piano note */
      const d = (x.deg | 0) + (tw ? 2 : 0), o = Math.floor(d / 7); return [x.step, Math.max(1, x.len) * 0.92, leading(base + sc[((d % 7) + 7) % 7 % n] + 12 * o, chords && chords[x.step >= 16 ? 1 : 0])]; });
  }
  /* Claude (8 Nov, Spark Studio 3): a pattern can be longer than one part. S.my.len[layer] = how many parts it lasts (1-8);
     part p plays its own 2-bar slice. Notes with n (a MIDI note) play that exact note instead of a scale step. */
  const myK = layer => Math.max(1, Math.min(8, (S.my && S.my.len && S.my.len[layer]) | 0 || 1));
  function mySlice(layer, arr, p) { const K = myK(layer); if (K === 1 || !Array.isArray(arr)) return arr || []; const off = 32 * (((p % K) + K) % K); return arr.filter(x => x.step >= off && x.step < off + 32).map(x => ({ ...x, step: x.step - off })); }
  /* Claude (8 Dec, owner: "people can't tell where one melody starts and ends"): ONE MELODY = a beginning + an ending, then it
     starts again. How many parts: the Song maker's own tunes play motif [p % 4] (A A B A, A A nA B ...) over chords that repeat
     every 2 parts, so 4 parts (the owner's 160 BPM song: 12 s - measured, part 1 sounds like part 5, not like part 3); your own
     or a library melody lasts S.my.len.melody parts. Part p plays melody piece gi(p) % loop, so moved or copied parts keep their
     place. The first half of the loop is the beginning, the second half the ending. */
  const melLoop = () => (leadMine() ? myK('melody') : 4);
  /* Claude (8 Dec, owner): Tune "Mix (old + new + mine)" (mixmine) = the made-up old and new tunes for everything you did not
     change, plus everything you changed in Spark Studio (your own layers and melody). "My melody" (mine) keeps them too. */
  const ownTune = () => S.tune === 'mine' || S.tune === 'mixmine';
  /* Claude (9 Dec, owner: "My melody is for the melody I fully made in Spark Studio"): a melody from the Melody list (or from
     Surprise me) is the Song maker's own, so it leads under any Tune - it never switches the Tune to My melody. */
  const leadMine = () => Array.isArray(S.myMelody) && S.myMelody.length > 0 && (ownTune() || !!S.libMel);
  const sparkEdits = () => (Array.isArray(S.myMelody) && S.myMelody.length > 0 && !S.libMel) || ['backing', 'bass', 'drums', 'fills'].some(k => Array.isArray(S.my?.[k]) && S.my[k].length > 0);
  function dropSparkEdits() { const len = { ...(S.my?.len || {}) }; if (!S.libMel) { S.myMelody = null; delete len.melody; } ['backing', 'bass', 'drums', 'fills'].forEach(k => { if (S.my) S.my[k] = null; delete len[k]; }); S.my = { ...(S.my || {}), len }; }
  const melPos = p => { const K = melLoop(); return ((gi(p) % K) + K) % K; };
  /* Claude (9 Nov, owner): the melody library - every melody the three Buffys wrote in the Melody Lab (57, checked for
     copies of famous tunes). Pick one in "Melody": the song gets a matching genre, mood, theme and key (major / minor), and
     the melody plays as the lead. Like SoundDraw: lots of styles to start from. Data: n = "step,len,scale-degree" per note.
     6 Dec (Claude, owner: "add more melody"): 17 more, written by Claude (each checked: inside its parts, no overlapping notes),
     among them "The Worst Day" - a new theme for the owner's game in the mood of its intro (its own notes, not the intro's).
     6 Dec (Claude, owner: "listen to some sounds on SOUNDRAW and learn from them"): measured 22 of their trap melody loops by
     numbers only (no notes copied): 0.3-0.9 notes per beat, mostly on the beat, notes a beat or longer, middle register.
     Our library had 1.5 notes per beat. 10 new melodies written in that sparse style (Smoke Signal, Cold Glass, Midnight
     Pluck, Hollow Crown, Low Orbit, Iron Rain, Afterglow, Ghost Lights, Velvet Smoke, Skyline at 3am): 0.56-0.88 a beat. */
  const MEL_FEELS = LIB.melodyFeels;
  /* Claude (10 Dec, owner: "categorise the melody list by mood plus style, like 'Happy · City pop', 'Happy · Drum and bass'"): every
     melody has one mood (from its feel and mood) and one style (from its genre); the Melody box groups them, melodyLib() returns them */
  const MEL_MOODS = LIB.melodyMoods;
  const melMood = m => (m.f === 3 ? 'Sad' : ['scary', 'horror', 'fear', 'suspense'].includes(m.m) ? 'Scary' : ['dark', 'mysterious', 'heavy', 'angry'].includes(m.m) ? 'Dark' : ['hype', 'busy', 'restless'].includes(m.m) ? 'Energetic' : m.f === 1 || m.m === 'epic' ? 'Epic' : m.m === 'dreamy' ? 'Dreamy' : m.f === 2 || m.m === 'chill' ? 'Calm' : 'Happy');
  const MEL_STYLE = LIB.melodyStyles;
  const MEL_GL = LIB.melodyGenreNames, cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const melStyle = m => (m.gl === 'chiptune' || m.gl === 'ambient' ? MEL_GL[m.gl] : MEL_STYLE[m.g] || MEL_GL[m.gl] || cap1(String(m.gl || m.g || '')));
  const melGroup = m => melMood(m) + ' · ' + melStyle(m);
  function melGroups() { const by2 = new Map(); MEL_LIB.forEach(m => { const k = melGroup(m); if (!by2.has(k)) by2.set(k, []); by2.get(k).push(m); });
    return [...by2.entries()].sort((a, b) => MEL_MOODS.indexOf(melMood(a[1][0])) - MEL_MOODS.indexOf(melMood(b[1][0])) || a[0].localeCompare(b[0])).map(([k, l]) => [k, [...l].sort((x, y) => x.t.localeCompare(y.t))]); }
  /* 8 Dec (Claude, owner: "take the melody of each song, change 70% of it, and add it to our app"): 6 more from the owner's own songs
     (licensed to him on SoundDraw): The Worst Day Theme V2, Big bag on the hose, NO CHOSE RUUUUN, banding machine, menu, super fun.
     Each keeps the song's opening motif (18-27% of its notes, read from the song with the note transcriber); the rest is new. */
  const MEL_LIB = LIB.melodies; // the ready-made melodies (gw-song-library.js); the 9 Dec and 10 Dec ones are in there too
  function useLibMelody(id, quiet) {
    const m = MEL_LIB.find(x => x.id === id);
    if (!m) { const lib = !!S.libMel; S.libMel = ''; if (lib) S.myMelody = null; if (S.tune === 'mix' && sparkEdits()) S.tune = 'mixmine'; refresh(true); if (P.out) play(0); return; }
    /* Claude (9 Dec, melody check): a melody's own speed does not carry over to the next melody (a speed you picked stays) */
    if (!m.tp && S.libTempo) S.tempo = 'normal'; S.libTempo = !!m.tp;
    setStyle({ genre: m.g, mood: m.m, theme: m.th }); applyGenre({ setTempo: true }); generate(true);
    S.mode = m.mode; S.modeOverride = true;
    if (Number.isInteger(m.k)) S.root = m.k;   /* 6 Dec: a melody can ask for its own key (0 = C ... 11 = B) and speed */
    if (m.tp) { S.tempo = m.tp; S.bpm = tempoFor(m.tp); }
    setMyMelody.__lib = true; try { setMyMelody(m.n.split(' ').map(s => { const [step, len, deg] = s.split(',').map(Number); return { step, len, deg }; })); } finally { setMyMelody.__lib = false; }
    S.my = S.my || {}; S.my.len = { ...(S.my.len || {}), melody: m.p }; S.libMel = m.id; if (quiet === true) return;
    refresh(true); setStatus('Melody: “' + m.t + '” (' + melGroup(m) + ', ' + m.mode + '). Change the genre, mood or key and the melody follows.'); if (P.out) play(0);
  }
  function setMyMelody(notes, inst) {
    if (S.libMel && !setMyMelody.__lib) { S.libMel = ''; if (Array.isArray(notes) && notes.length) { S.my = S.my || {}; S.my.len = { ...(S.my.len || {}), melody: Math.max(1, Math.min(8, Math.ceil(Math.max(...notes.map(x => (x.step | 0) + (x.len | 0 || 1))) / 32))) }; } } /* a melody from somewhere else replaces the library one */
    S.myMelody = Array.isArray(notes) ? notes.map(x => ({ step: x.step | 0, len: x.len | 0 || 2, deg: x.deg | 0, ...(Number.isFinite(x.n) ? { n: x.n } : {}) })) : null;
    /* Claude (9 Dec, owner): your own melody from Spark Studio -> Tune "Mix (mine + generated)" (My melody stays My melody); a melody from the list leaves the Tune alone */
    if (S.myMelody && S.myMelody.length) { if (!setMyMelody.__lib && S.tune !== 'mine') S.tune = 'mixmine'; if (inst) S.inst.melody = [inst]; }
    try { refresh(); } catch (e) {}
    return S.myMelody;
  }
  function melodyNotes(p = 0) { if (!S.motifs) generate(false); const e = S.energy[p] || 'intense'; return melodyLine(gi(p), Math.max(2, level(e)), chordsOfPart(p), !!S.dyn?.[p]).map(([st, len, n]) => [st, +len.toFixed(2), n]); }
  /* Claude (8 Dec, owner: "Place in Spark Studio"): the notes ONE layer plays now - made-up or your own - for one whole melody
     loop, read from the real scheduler with no sound (playSpec / drum only write them down while LCAP is set). Slice k = the
     music of a part whose piece is k (gi % parts), so it lines up with the loop markers and goes back to the same parts; backing
     and bass also cover their 2-part chord pattern. Per slice the fullest part wins (square on, no twist, main style, most
     notes). Drum hits keep their own kind (rim, shaker, crash...) - Spark Studio shows them on its nearest row. */
  let capCtx = null;
  function layerNotes(stem) {
    if (!STEMS.some(x => x.id === stem)) return null;
    const K = melLoop(), mel = stem === 'melody', c = mel ? K : S.my?.[stem]?.length ? myK(stem) : stem === 'backing' || stem === 'bass' ? 2 : 1;
    const gcd = (a, b) => b ? gcd(b, a % b) : a, span = [1, 2, 4, 8].find(n => n >= Math.min(8, K * c / gcd(K, c))) || 8;
    const step = 60 / S.bpm / 4, notes = [], at = t => Math.max(0, Math.min(31, Math.round(t / step))), bus = {};
    capCtx = capCtx || new OfflineAudioContext(2, 128, 44100); STEMS.forEach(x => { bus[x.id] = capCtx.createGain(); });
    const read = p => { const keep = STEMS.map(x => S.grid[x.id][p]), out = []; STEMS.forEach(x => { if (x.id !== stem) S.grid[x.id][p] = 0; });
      LCAP = { stem, out }; try { schedulePart(capCtx, bus, p, 0); } catch (e) {} finally { LCAP = null; STEMS.forEach((x, i) => { S.grid[x.id][p] = keep[i]; }); } return out; };
    const rank = p => (S.grid[stem][p] ? 4 : 0) + (S.dyn?.[p] ? 0 : 2) + (sectionAt(p)?.i ? 0 : 1), seen = new Set();
    for (let k = 0; k < span; k++) {
      let best = -1, got = [], score = -1; const off = 32 * k;
      for (let p = 0; p < S.parts; p++) { if (((gi(p) % span) + span) % span !== k) continue;
        const o = mel ? [] : read(p), sc = rank(p) * 1000 + o.length; if (sc > score) { score = sc; best = p; got = o; } }
      if (best < 0) continue;
      if (mel) (() => { try { return melodyNotes(best); } catch (e) { return []; } })().forEach(([st, len, n]) => notes.push({ step: off + Math.max(0, Math.min(31, Math.round(st))), len: Math.max(1, Math.round(len / 0.92)), n }));
      else if (stem === 'drums' || stem === 'fills') got.forEach(([t, , kind]) => { const s = off + at(t); if (!seen.has(s + kind)) { seen.add(s + kind); notes.push({ step: s, kind }); } }); // a crash on the next downbeat stays in its own part (last 16th)
      else { const own = !!S.my?.[stem]?.length, m = new Map(); got.forEach(([t, dur, n]) => { const s = at(t), len = own ? Math.max(1, Math.round(dur / step / 0.95)) : Math.max(1, Math.min(32 - s, Math.ceil(dur / step - 0.05))), key = s * 256 + n; if (!m.has(key) || m.get(key).len < len) m.set(key, { step: off + s, len, n }); }); notes.push(...m.values()); } // your own notes play len x 0.95, so they come back exact
    }
    notes.sort((a, b) => a.step - b.step || (a.n ?? 0) - (b.n ?? 0) || String(a.kind || '').localeCompare(String(b.kind || '')));
    return { parts: span, loop: K, notes, lead: specOf(stem, layers(stem)[0]), kit: (layers('drums').map(n => specOf('drums', n)).find(sp => sp.startsWith('kit:')) || 'kit:pop').slice(4) };
  }
  /* Claude (2 Nov, to-do M1): every square has its own level. 0 off, 1 = follows the part's energy (old songs),
     2 light, 3 medium, 4 hard, 5 extreme. A square with its own level is played with that energy (richer parts at
     higher levels: busier beat, strums, arps, octave bass) and a little louder/softer. */
  const SQ_EN = ['quiet', 'mid', 'intense', 'extreme'], SQ_VOL = [0.62, 0.82, 1, 1.15], SQ_NAME = ['light', 'medium', 'hard', 'extreme'];
  function schedulePart(ctx, b, p, tp) {
    if (schedulePart.__alt) return schedulePartBase(ctx, b, p, tp);
    const ids = STEMS.map(st => st.id), own = ids.filter(id => (S.grid[id][p] | 0) >= 2);
    if (!own.length) return schedulePartBase(ctx, b, p, tp);
    const keepE = S.energy[p], keepG = ids.map(id => S.grid[id][p]);
    try {
      ids.forEach((id, i) => { S.grid[id][p] = own.includes(id) ? 0 : keepG[i]; });
      if (ids.some(id => S.grid[id][p])) schedulePartBase(ctx, b, p, tp);
      own.forEach(id => {
        const k = Math.min(3, (keepG[ids.indexOf(id)] | 0) - 2);
        ids.forEach(x => { S.grid[x][p] = x === id ? 1 : 0; });
        S.energy[p] = id === 'drums' && k === 0 ? 'mid' : SQ_EN[k];
        const g = ctx.createGain(); g.gain.value = SQ_VOL[k]; g.connect(b[id] || b.drums || ctx.destination);
        PVOL_OWN = true; try { schedulePartBase(ctx, { ...b, [id]: g }, p, tp); } finally { PVOL_OWN = false; } // your own level sets the loudness
      });
    } finally { S.energy[p] = keepE; ids.forEach((id, i) => { S.grid[id][p] = keepG[i]; }); }
  }
  function schedulePartBase(ctx, b, p, tp) { const keepPVOL = PVOL; PVOL = partVol(p); try { return schedulePartCore(ctx, b, p, tp); } finally { PVOL = keepPVOL; } }
  function schedulePartCore(ctx, b, p, tp) {
    const sec = schedulePart.__alt ? null : sectionAt(p);
    if (sec && sec.i > 0 && GENRE[sec.genre]) { // v15.21.0: this section plays in another style's sounds and beat (same tune, chords and key)
      const keep = S.inst; S.inst = { ...instOf(sec.genre), fills: keep.fills }; schedulePart.__alt = sec.genre;
      try { return schedulePart(ctx, b, p, tp); } finally { S.inst = keep; schedulePart.__alt = null; }
    }
    const e = S.energy[p], lv = level(e), beat = 60 / S.bpm, step = beat / 4, bar = beat * 4, g = schedulePart.__alt && GENRE[schedulePart.__alt] ? GENRE[schedulePart.__alt] : G();
    const sw = s => (g.swing && Math.floor(s) % 4 === 2 ? g.swing * beat : 0);
    const chords = chordsOfPart(p), outro = e === 'outro', tw = !!S.dyn?.[p];
    /* Claude (2 Nov, owner): Spark Studio parts. A Backing / Bass / Drums part written in Spark Studio replaces the made-up one
       (same key, same instruments). Steps are 16ths over the part's 2 bars; deg = note of the song's scale. */
    const MY = S.my || {}, myVel = lv <= 1 ? 0.6 : lv === 2 ? 0.8 : 0.95, rootM = S.root - (S.root > 5 ? 12 : 0);
    const myNote = (base, d, x) => { if (x && Number.isFinite(x.n)) return x.n; const sc = S.modeOverride ? SCALES[S.mode] : moodTune()[0], n = sc.length; return base + rootM + sc[((d % 7) + 7) % 7 % n] + 12 * Math.floor(d / 7); };
    const myOf = layer => mySlice(layer, MY[layer], gi(p));
    if (S.grid.backing[p] && MY.backing?.length) { const plan = layerPlan(ctx, b, 'backing'); myOf('backing').forEach(x => plan.forEach(Lr => playSpec(ctx, Lr.dest, 'backing', Lr.spec, myNote(52, x.deg, x), tp + x.step * step, Math.max(1, x.len) * step * 0.95, 0.55 * myVel * Lr.vel))); }
    if (S.grid.bass[p] && MY.bass?.length) { const plan = layerPlan(ctx, b, 'bass'); myOf('bass').forEach(x => plan.forEach(Lr => playSpec(ctx, Lr.dest, 'bass', Lr.spec, myNote(36, x.deg, x), tp + x.step * step, Math.max(1, x.len) * step * 0.95, 0.9 * myVel * Lr.vel))); }
    if (S.grid.drums[p] && MY.drums?.length) { const kit = (layers('drums').map(n => specOf('drums', n)).find(sp => sp.startsWith('kit:')) || 'kit:pop').slice(4); myOf('drums').forEach(x => drum(ctx, b.drums, x.kind, tp + x.step * step, (x.kind === 'hat' ? 0.7 : 1) * myVel, kit)); }
    // backing: each layer plays in its own style (pads hold, guitars strum, arps run)
    const GV = schedulePart.__alt ? null : grooveInfo(); // Claude (10 Dec): the song's own groove (Surprise me / the Pattern box); a section in another genre keeps that genre's
    if (S.grid.backing[p] && !MY.backing?.length && GV?.backing) grooveBacking(ctx, b, GV.backing, chords, tp, lv, outro, bar, step, sw);
    else if (S.grid.backing[p] && !MY.backing?.length) layerPlan(ctx, b, 'backing').forEach(Lr => {
      const arp = Lr.spec === 'synth:arp', held = /Pad|strings/.test(Lr.spec) || !!TF().pad, strum = /Guitar/.test(Lr.spec), low = TF().pad === 'low' ? 43 : 50; // Claude (9 Dec): chords under the tune (D3-C#4, was G3-F#4: the same octave as the tune, half-step rubs); held for cinematic / documentary, a low drone for horror
      chords.forEach((c, k) => {
        const tones = c.tones.map(pc => low + ((pc - low) % 12 + 12) % 12), t0 = tp + k * bar;
        if (arp) { const seq = [0, 1, 2, 1, 0, 2, 1, 2], div = lv >= 2 ? 16 : 8; for (let i = 0; i < div; i++) playSpec(ctx, Lr.dest, 'backing', Lr.spec, tones[seq[i % 8]] + (i % 8 >= 4 ? 12 : 0), t0 + i * (bar / div), bar / div * 0.9, (lv >= 2 ? 0.7 : 0.5) * Lr.vel); }
        else if (!held && lv >= 2) {
          const hits = g.drums === 'reggae' ? [4, 12] : g.bass === 'house' ? [2, 6, 10, 14] : strum ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 14];
          hits.forEach(hh => tones.forEach(n => playSpec(ctx, Lr.dest, 'backing', Lr.spec, n, t0 + hh * step + sw(hh), step * 1.8, 0.55 * Lr.vel)));
        } else tones.forEach(n => playSpec(ctx, Lr.dest, 'backing', Lr.spec, n, t0, bar * (outro && k === 1 ? 1.6 : 0.98), (outro ? 0.45 : 0.55) * Lr.vel));
      });
    });
    // bass (E1–B2)
    if (S.grid.bass[p] && !MY.bass?.length) {
      const plan = layerPlan(ctx, b, 'bass');
      chords.forEach((c, k) => {
        const t0 = tp + k * bar;
        let pat = lv === 0 ? [[0, 16, 'r']] : lv === 1 ? [[0, 7, 'r'], [8, 7, 'r']] : (BASSLINES[g.bass] || BASSLINES.bouncy);
        const bs = BASS_STYLE[MF().bass || TF().bass]?.(lv); if (bs) pat = bs; // Claude (9 Dec): pedal (scary), long notes (documentary), 8ths (action) ...
        if (GV?.bass) pat = grooveBass(GV.bass, lv) || (lv === 0 ? [[0, 16, 'r']] : lv === 1 ? [[0, 7, 'r'], [8, 7, 'r']] : BASSLINES[g.bass] || BASSLINES.bouncy); // Claude (10 Dec): the song's bass style
        if (tw && lv >= 1) pat = pat.map(([st2, len, role]) => [st2, len, (st2 === 8 || st2 === 14) && role === 'r' ? '8' : role]); // twist: octave jumps
        pat.forEach(([s, len, role, bv]) => plan.forEach(Lr => playSpec(ctx, Lr.dest, 'bass', Lr.spec, bassNote(c, role), t0 + s * step + sw(s), len * step * 0.95, (lv === 0 ? 0.7 : 0.9) * (bv || 1) * Lr.vel)));
      });
    }
    // drums: the genre's groove, voiced by each kit layer; part layers add hats / claps / shaker
    if (S.grid.drums[p] && lv >= 1 && !MY.drums?.length) {
      const dk = GV?.drums && PATTERNS[GV.drums] ? GV.drums : g.drums, ROLLS = ['trap', 'drill', 'phonk', 'drill2', 'halftime']; // Claude (10 Dec): the song's drum pattern (dk = g.drums without one)
      const TB = beatOf(PATTERNS[dk] || PATTERNS.pop, Math.min(3, lv) - 1), pat = TB.pat, li = Math.min(3, lv) - 1; // Claude (9 Dec): the theme's and the mood's beat
      const loose = modern() && DUSTY.includes(S.genre) ? 0.011 : modern() ? 0.004 : 0; // modern: played by a person, not a clock (a little late, never early)
      const hit = (kind, s, v, kit, t0) => { drum(ctx, b.drums, kind, t0 + s * step + sw(s) + (loose ? Math.random() * loose : 0), loose ? v * (0.88 + Math.random() * 0.24) : v, kit); };
      if (TB.extras && !TB.thin && modern() && lv >= 2 && ROLLS.includes(dk)) [12, 12.5, 13, 13.33, 13.67, 14, 14.25, 14.5, 14.75, 15, 15.25, 15.5, 15.75].forEach((st2, i) => hit('hat', st2, 0.45 + i * 0.03, '808', tp + bar)); // hi-hat roll
      if (TB.extras && modern() && p % 4 === 3 && !outro && !ROLLS.includes(dk) && !(pat.snare || pat.clap || [])[li]?.includes(14)) [13, 14, 15].forEach((st2, i) => hit(pat.clap && !pat.snare ? 'clap' : 'snare', st2, 0.32 + i * 0.16, 'pop', tp + bar)); // a small fill at the end of each phrase
      if (modern() && DUSTY.includes(S.genre)) for (let i = 0; i < 10; i++) drum(ctx, b.drums, 'dust', tp + Math.random() * 2 * bar, 0.5 + Math.random() * 0.5, 'lofi'); // vinyl dust
      let kitsUsed = 0;
      layers('drums').forEach(name => {
        const spec = specOf('drums', name);
        for (let barI = 0; barI < 2; barI++) {
          const t0 = tp + barI * bar;
          if (spec.startsWith('kit:')) {
            const kit = spec.slice(4), extra = (kitsUsed > 0 ? 0.55 : 1) * TB.vel;
            if (tw && kitsUsed === 0 && TB.extras) { OFF.forEach(st2 => hit('ohat', st2, 0.42, kit, t0)); if (lv >= 2 && barI === 1) [13, 14, 15].forEach((st2, i) => hit('snare', st2, 0.3 + i * 0.12, kit, t0)); } // twist: open hats + a little roll
            Object.entries(pat).forEach(([kind, lvls]) => (lvls[li] || []).forEach(s => {
              const ghost = (dk === 'dnb' || dk === 'funk' || dk === 'jungle') && (s === 7 || s === 15 || (dk === 'jungle' && s === 9)) && kind === 'snare';
              hit(kind, s, (ghost ? 0.35 : kind === 'hat' ? (s % 4 === 0 ? 0.9 : 0.65) : 1) * extra, kit, t0);
              if (kind === 'kick' && lv >= 2 && kitsUsed === 0) { const gg = b.backing.gain, tt = t0 + s * step; gg.setValueAtTime(BUS.backing * 0.55, tt); gg.linearRampToValueAtTime(BUS.backing, tt + 0.16); } // gentle pump
            }));
          } else if (!TB.extras) { /* a sparse theme / mood beat: no extra hats, claps or shakers */ }
          else if (spec === 'part:hats808') (PATTERNS.trap.hat[li] || []).filter(s => !TB.thin || s % 4 === 0).forEach(s => hit('hat', s, s % 4 === 0 ? 0.85 : 0.6, '808', t0));
          else if (spec === 'part:claps') (lv >= 2 ? [4, 12] : [12]).forEach(s => hit('clap', s, 0.85, 'pop', t0));
          else if (spec === 'part:shaker') (TB.thin ? E8 : E16).forEach(s => hit('shaker', s, s % 2 ? 0.7 : 1, 'pop', t0));
          else if (spec === 'part:bongo') [3, 6, 10, 13, 14].forEach((s, i) => hit(i % 2 ? 'bongo2' : 'bongo1', s, TB.thin ? 0.55 : 0.8, 'pop', t0)); // Claude (10 Dec)
          else if (spec === 'part:tamb') (lv >= 2 && !TB.thin ? E8 : [4, 12]).forEach(s => hit('tamb', s, s % 4 === 0 ? 0.9 : 0.6, 'pop', t0));
        }
        if (spec.startsWith('kit:')) kitsUsed++;
      });
    }
    // melody (C4–C6); every layer plays the same line
    if (S.grid.melody[p] && S.motifs) {
      const plan = layerPlan(ctx, b, 'melody');
      melodyLine(gi(p), lv, chords, tw).forEach(([st, len, midi]) => {
        const t = tp + st * step + sw(st % 16), dur = len * step, vel = lv === 1 ? 0.55 : lv === 2 ? 0.8 : 0.92;
        plan.forEach(Lr => playSpec(ctx, Lr.dest, 'melody', Lr.spec, midi, t, dur, vel * Lr.vel));
        if (lv === 3 && plan[0].spec.startsWith('synth:')) playSpec(ctx, b.melody, 'melody', plan[0].spec, midi + 12, t, dur, 0.3 * plan[0].vel);
      });
    }
    // fills: every chosen fill layer plays
    if (S.grid.fills[p] && MY.fills?.length) { const kit = (layers('drums').map(n => specOf('drums', n)).find(sp => sp.startsWith('kit:')) || 'kit:pop').slice(4); myOf('fills').forEach(x => drum(ctx, b.drums, x.kind, tp + x.step * step, myVel, kit)); }
    if (S.grid.fills[p] && !MY.fills?.length) {
      const end = tp + 2 * bar;
      layers('fills').forEach(name => {
        const fx = specOf('fills', name).slice(3);
        if (fx === 'riser') {
          const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gg = ctx.createGain(); s.buffer = noise(ctx); s.loop = true; bp.type = 'bandpass'; bp.Q.value = 3;
          bp.frequency.setValueAtTime(300, tp + bar); bp.frequency.exponentialRampToValueAtTime(7500, end); gg.gain.setValueAtTime(0.0001, tp + bar); gg.gain.exponentialRampToValueAtTime(0.35 * PVOL, end - 0.02); gg.gain.linearRampToValueAtTime(0.0001, end);
          s.connect(bp); bp.connect(gg); gg.connect(b.fills); s.start(tp + bar); s.stop(end + 0.05); drum(ctx, b.fills, 'crash', end, 1, 'pop');
        } else if (fx === 'perc') {
          [['tom1', 12], ['tom1', 13], ['tom2', 14], ['tom3', 15]].forEach(([k, s]) => drum(ctx, b.fills, k, tp + bar + s * step, 0.9, 'pop'));
          drum(ctx, b.fills, 'crash', end, 0.9, 'pop');
        } else if (fx === 'glitch') {
          const n = 60 + chords[1].pc; for (let i = 0; i < 8; i++) synth(ctx, b.fills, 'pluck', n + (i % 2 ? 12 : 0), tp + bar + 12 * step + i * step / 2, step / 2.5, 0.8 * PVOL);
        } else if (fx === 'impact') {
          const sud = TF().hits && lv <= 1, at = sud ? tp + [6, 10, 14, 18, 22, 26][fnv('hit:' + S.seed + ':' + gi(p)) % 6] * step : tp; // Claude (9 Dec): horror - a sudden hit off the beat
          const n = ctx.createOscillator(), gg = ctx.createGain(); n.type = 'sine'; n.frequency.setValueAtTime(70, at); n.frequency.exponentialRampToValueAtTime(32, at + 1.2); n.connect(gg); gg.connect(b.fills); gg.gain.setValueAtTime(0.85 * (sud ? 1 : PVOL), at); gg.gain.exponentialRampToValueAtTime(0.0001, at + 1.4); n.start(at); n.stop(at + 1.5);
          drum(ctx, b.fills, 'crash', at, 0.7, 'pop');
          if (sud) { const top = 84 + (S.root % 12); [top, top + 1, top + 6].forEach((m, i) => synth(ctx, b.fills, 'bell', m, at + i * 0.012, 0.9, 0.42)); } // a dissonant sting (minor 2nd + tritone)
        }
      });
    }
  }
  const songSeconds = () => S.parts * partSeconds();

  /* ---------------- live playback (lookahead, so edits apply to upcoming parts) ---------------- */
  const P = { ctx: null, out: null, b: null, t0: 0, from: 0, next: 0, timer: 0, raf: 0, col: null, cols: [] };
  function audio() { const a = HOST.audioCtx?.() || new AudioContext(); if (a.state === 'suspended') a.resume().catch(() => {}); return a; }
  /* Claude (2 Nov, to-do M3): every note of a scheduled part is remembered, so a change you make while the song plays
     (a square, an energy, an instrument) is heard right away: the notes not yet played are taken back and the part is
     scheduled again from "now" on. Notes already ringing keep ringing. */
  function schedRec(ctx, b, p, at, cutoff) {
    const rec = [], oc = ctx.createOscillator, ob = ctx.createBufferSource;
    const hook = n => { const st = n.start.bind(n), sp = n.stop.bind(n); let on = false;
      n.start = (w = 0, ...r) => { if (cutoff && w < cutoff) return; on = true; rec.push({ n, w }); return st(w, ...r); };
      n.stop = (...r) => { if (on) return sp(...r); }; return n; };
    ctx.createOscillator = function () { return hook(oc.call(ctx)); };
    ctx.createBufferSource = function () { return hook(ob.call(ctx)); };
    try { schedulePart(ctx, b, p, at); } finally { delete ctx.createOscillator; delete ctx.createBufferSource; }
    return rec;
  }
  function reschedLive() {
    if (!P.out || !P.rec) return;
    const ctx = P.ctx, now = ctx.currentTime, cut = now + 0.04, ps = partSeconds();
    for (let p = P.from; p < P.next; p++) {
      const at = P.t0 + (p - P.from) * ps; if (at + ps + 2 < now) continue;
      (P.rec[p] || []).forEach(x => { if (x.w >= cut) { try { x.n.stop(cut); } catch (e) {} } });
      P.rec[p] = (P.rec[p] || []).filter(x => x.w < cut).concat(schedRec(ctx, P.b, p, at, cut));
    }
  }
  window.GW_SONG_LIVE = { now: () => { if (!P.out || !P.ctx) return null; const p = Math.max(0, Math.floor((P.ctx.currentTime - P.t0) / partSeconds()) + P.from); if (p >= S.parts) return null; return { part: p, energy: realEnergy(p) }; }, /* Claude 2 Nov: Grapher the DJ reads this */ resched: reschedLive, info: () => { const n = P.ctx ? P.ctx.currentTime : 0, o = {}; Object.entries(P.rec || {}).forEach(([p, r]) => { o[p] = r.filter(x => x.w > n).length; }); return o; } };
  function play(fromPart = 0) {
    stop(true); stopPreview();
    const ctx = audio(), out = ctx.createGain(); out.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.1; Object.assign(P, { ctx, out, b: buses(ctx, out, t0 - fromPart * partSeconds()), t0, from: fromPart, next: fromPart, rec: {} });
    const pump = () => {
      const now = ctx.currentTime;
      while (P.next < S.parts && P.t0 + (P.next - P.from) * partSeconds() < now + 1.2) { P.rec[P.next] = schedRec(ctx, P.b, P.next, P.t0 + (P.next - P.from) * partSeconds(), 0); P.next++; }
      if (P.next >= S.parts && now > P.t0 + (S.parts - P.from) * partSeconds() + 2.2) stop();
    };
    pump(); P.timer = setInterval(pump, 150);
    const tick = () => { if (!P.out) return; paintPlayhead(ctx.currentTime - P.t0 + P.from * partSeconds()); P.raf = requestAnimationFrame(tick); }; tick();
    setStatus('Playing… click blocks to change upcoming parts.');
    by('gwArrPlay')?.setAttribute('aria-pressed', 'true');
  }
  function stop(silent) {
    clearInterval(P.timer); cancelAnimationFrame(P.raf);
    if (P.out) { const out = P.out, c = P.ctx, os = P.b?.__oscs || []; try { out.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch {} setTimeout(() => { try { out.disconnect(); } catch {} os.forEach(o => { try { o.stop(); } catch {} }); }, 150); } // 3D / 8D circles stop too
    P.out = null; P.b = null; paintPlayhead(-1);
    by('gwArrPlay')?.setAttribute('aria-pressed', 'false');
    if (!silent) setStatus('Stopped.');
  }
  /* preview one instrument on its own, so layers are "playable" before you commit */
  const PV = { out: null, t: 0 };
  function stopPreview() { if (PV.out) { const out = PV.out; try { out.gain.setTargetAtTime(0, out.context.currentTime, 0.02); } catch {} setTimeout(() => { try { out.disconnect(); } catch {} }, 150); PV.out = null; } }
  function previewLayer(stem, name) {
    stopPreview(); if (P.out) stop(true);
    const ctx = audio(), out = ctx.createGain(); out.connect(ctx.destination); PV.out = out;
    const b = buses(ctx, out), spec = specOf(stem, name), t = ctx.currentTime + 0.05, beat = 60 / S.bpm, step = beat / 4, c = chordsOfPart(0)[0];
    if (stem === 'drums') {
      const pat = PATTERNS[grooveOf('drums') || G().drums] || PATTERNS.pop;
      for (let barI = 0; barI < 2; barI++) {
        const t0 = t + barI * beat * 4;
        if (spec.startsWith('kit:')) Object.entries(pat).forEach(([kind, lv]) => (lv[1] || []).forEach(s => drum(ctx, b.drums, kind, t0 + s * step, kind === 'hat' ? 0.7 : 1, spec.slice(4))));
        else if (spec === 'part:hats808') PATTERNS.trap.hat[2].forEach(s => drum(ctx, b.drums, 'hat', t0 + s * step, 0.75, '808'));
        else if (spec === 'part:claps') [4, 12].forEach(s => drum(ctx, b.drums, 'clap', t0 + s * step, 0.9, 'pop'));
        else if (spec === 'part:bongo') [3, 6, 10, 13, 14].forEach((s, i) => drum(ctx, b.drums, i % 2 ? 'bongo2' : 'bongo1', t0 + s * step, 0.85, 'pop'));
        else if (spec === 'part:tamb') E8.forEach(s => drum(ctx, b.drums, 'tamb', t0 + s * step, s % 4 === 0 ? 0.9 : 0.6, 'pop'));
        else E16.forEach(s => drum(ctx, b.drums, 'shaker', t0 + s * step, s % 2 ? 0.7 : 1, 'pop'));
      }
    } else if (stem === 'fills') {
      const keep = S.inst.fills; S.inst.fills = [name];
      const keepGrid = S.grid.fills[0], keepOthers = STEMS.map(st => S.grid[st.id][0]);
      STEMS.forEach(st => { S.grid[st.id][0] = st.id === 'fills' ? 1 : 0; });
      schedulePart(ctx, b, 0, t - beat * 4 + 0.05);
      STEMS.forEach((st, i) => { S.grid[st.id][0] = keepOthers[i]; }); S.grid.fills[0] = keepGrid; S.inst.fills = keep;
    } else if (stem === 'bass') {
      [['r', 0, 3], ['5', 4, 2], ['8', 6, 2]].forEach(([role, s, len]) => playSpec(ctx, b.bass, 'bass', spec, bassNote(c, role), t + s * beat / 2, len * beat / 2, 0.9));
    } else {
      const tones = c.tones.map(pc => (stem === 'melody' ? 67 : 55) + ((pc - (stem === 'melody' ? 67 : 55)) % 12 + 12) % 12);
      if (stem === 'backing' && spec !== 'synth:arp') tones.forEach(n => playSpec(ctx, b.backing, 'backing', spec, n, t, beat * 3, 0.6));
      else [...tones, tones[0] + 12, tones[2], tones[1]].forEach((n, i) => playSpec(ctx, b[stem], stem, spec, n, t + i * beat / 2, beat / 2 * 0.9, 0.85));
    }
    setStatus(`Previewing ${name}.`);
    setTimeout(() => { if (PV.out === out) stopPreview(); }, 4200);
  }
  async function renderOffline(rate, channels, onProgress) {
    // One short OfflineAudioContext per part (plus a release tail), overlap-added into the song.
    const ps = partSeconds(), tail = 2.6, lead = 0.05, total = Math.ceil((S.parts * ps + tail + lead) * rate);
    const out = new AudioBuffer({ numberOfChannels: channels, length: total, sampleRate: rate });
    let done = 0;
    const job = async p => {
      const off = new OfflineAudioContext(channels, Math.ceil((ps + tail) * rate), rate), b = buses(off, off.destination, -p * ps); // song time 0 = -p * ps here (8D circles keep turning across parts)
      schedulePart(off, b, p, 0); const buf = await off.startRendering(), at = Math.round((lead + p * ps) * rate);
      for (let c = 0; c < channels; c++) { const src = buf.getChannelData(c), dst = out.getChannelData(c), n = Math.min(src.length, dst.length - at); for (let i = 0; i < n; i++) dst[at + i] += src[i]; }
      onProgress?.(++done / S.parts);
    };
    for (let i = 0; i < S.parts; i += 3) await Promise.all([i, i + 1, i + 2].filter(p => p < S.parts).map(job));
    loudness(out); return out;
  }
  /* v15.19.0 (Claude): every saved song comes out equally loud. Loudness is measured the way ears hear it (deep
     bass counts less, like the K-weighting in loudness meters), silent bits are skipped, then a look-ahead
     limiter keeps the peaks under -0.6 dB without clicks. Volume moves the target. */
  function loudness(buf) {
    const n = buf.length, sr = buf.sampleRate, ch = [...Array(buf.numberOfChannels)].map((_, c) => buf.getChannelData(c));
    const a = 1 - Math.exp(-2 * Math.PI * 150 / sr); let sum = 0, cnt = 0; const blk = Math.round(sr * 0.1);
    ch.forEach(d => { let l1 = 0, l2 = 0; for (let i = 0; i < n; i += blk) { let s2 = 0; const e = Math.min(n, i + blk); for (let j = i; j < e; j++) { l1 += a * (d[j] - l1); l2 += a * (l1 - l2); const v = d[j] - l2; s2 += v * v; } if (s2 / (e - i) > 1e-5) { sum += s2; cnt += e - i; } } });
    if (!cnt) return;
    const now = Math.sqrt(sum / cnt), target = Math.pow(10, -12 / 20) * Math.max(0.3, Math.min(1.5, (S.vol ?? 100) / 100)), k = Math.max(0.25, Math.min(4, target / now));
    ch.forEach(d => { for (let i = 0; i < n; i++) d[i] *= k; });
    limit(ch, n, sr, Math.pow(10, -0.6 / 20));
  }
  function limit(ch, n, sr, ceil) {
    const L = Math.max(1, Math.round(sr * 0.005)), rc = 1 - Math.exp(-1 / (sr * 0.08));
    const need = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (const d of ch) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > m) m = v; } need[i] = m > ceil ? ceil / m : 1; }
    const w = new Float32Array(n), q = new Int32Array(n); let hd = 0, tl = 0; // the smallest gain over the next 5 ms
    for (let i = n - 1; i >= 0; i--) { while (tl > hd && need[q[tl - 1]] >= need[i]) tl--; q[tl++] = i; while (q[hd] > i + L) hd++; w[i] = need[q[hd]]; }
    let acc = L, g = 1; // a 5 ms average of that, so the gain glides down and is already low at the peak
    for (let i = 0; i < n; i++) { acc += w[i] - (i >= L ? w[i - L] : 1); const avg = acc / L; g = avg < g ? avg : g + (avg - g) * rc; for (const d of ch) d[i] *= g; }
  }
  const songName = () => `${G().label} ${M().label} song (${keyName()})`;
  /* 8 Nov (Claude, owner): the 🎤 voice recording is mixed INTO the saved / downloaded song (same timing as playback: "Play along" or the Blocks you picked, same volume) */
  async function mixVoice(buf) {
    const V = VOICE(), src = V?.src?.(); if (!src || !buf) return buf;
    try {
      const raw = await (await fetch(src)).arrayBuffer(), vb = await new OfflineAudioContext(1, 1, buf.sampleRate).decodeAudioData(raw);
      let pk = 0; for (let c = 0; c < vb.numberOfChannels; c++) { const d = vb.getChannelData(c); for (let i = 0; i < d.length; i += 4) pk = Math.max(pk, Math.abs(d[i])); }
      const g = Math.min(12, (pk > 0.001 ? Math.min(8, 0.95 / pk) : 1) * (V.state?.vol ?? 1));
      const off = new OfflineAudioContext(buf.numberOfChannels, buf.length, buf.sampleRate), song = off.createBufferSource(); song.buffer = buf; song.connect(off.destination); song.start(0);
      const gn = off.createGain(); gn.gain.value = g; gn.connect(off.destination); const ps = partSeconds();
      const play = (at, dur) => { if (at >= buf.duration) return; const v = off.createBufferSource(); v.buffer = vb; v.connect(gn); v.start(at, 0, Math.min(dur, buf.duration - at)); };
      if (V.state?.mode === 'blocks') [...(V.state.on || [])].forEach(p => play(p * ps, ps)); else play(0, vb.duration);
      return await off.startRendering();
    } catch (e) { console.warn('[Song maker] voice mix', e); return buf; }
  }
  async function saveToSprite() {
    const btn = by('gwArrSave'); if (btn) btn.disabled = true; setStatus('Making your song…');
    try {
      const buf = await mixVoice(await renderOffline(22050, 1, f => setStatus(`Making your song… ${Math.round(f * 100)}%`)));
      const a = await HOST.addSound?.(songName(), buf, { generator: 'G-Warp Song maker', sound: S.sound, space: S.space || 'stereo', tune: S.tune, myMelody: leadMine() ? S.myMelody : undefined, sections: sectionsFor().map(x => ({ genre: x.genre, from: x.from })), genres: tagsOf('genres', S.genre, GENRE), moods: tagsOf('moods', S.mood, MOOD), themes: tagsOf('themes', S.theme, THEME), genre: S.genre, mood: S.mood, theme: S.theme, key: keyName(), bpm: S.bpm, parts: S.parts, seed: S.seed, layers: JSON.parse(JSON.stringify(S.inst)) });
      setStatus(a?.name ? `Saved “${a.name}” (${fmt(buf.duration)}). Use it with a “play sound” block.${buf.duration > 225 ? ' It is over 3:45, so the Scratch website won’t take it (sounds there must be under 10 MB); ZapWarp and TurboWarp play it fine.' : ''}` : a?.error || 'Select a sprite first.');
      try { HOST.toast?.('Song saved to sprite sounds'); } catch {}
    } catch (e) { console.error('[Song maker]', e); setStatus('Could not make the song in this browser.'); }
    finally { if (btn) btn.disabled = false; }
  }
  async function download() {
    const btn = by('gwArrDownload'); if (btn) btn.disabled = true; setStatus('Preparing a full-quality WAV…');
    try { const buf = await mixVoice(await renderOffline(44100, 2, f => setStatus(`Preparing a full-quality WAV… ${Math.round(f * 100)}%`))), url = HOST.wavUrl?.(buf); const a = document.createElement('a'); a.href = url; a.download = `ZapWarp ${G().label} ${M().label} song.wav`; document.body.appendChild(a); a.click(); a.remove(); setStatus('Downloaded.'); }
    catch (e) { setStatus('Could not make the WAV in this browser.'); }
    finally { if (btn) btn.disabled = false; }
  }

  /* ---------------- UI ---------------- */
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, v); } kids.flat().forEach(c => c != null && el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)); return el; };
  function setStatus(msg) { const s = by('gwArrStatus'); if (s) s.textContent = msg; }
  /* 8 Nov (Claude, A5): the style-change list - add as many as you like, each with a style, a start and an end time, and on/off. */
  function openSections(anchor) {
    let pop = by('gwArrSecPop'); if (pop) { pop.remove(); return; }
    if (!Array.isArray(S.styleSections)) S.styleSections = [];
    const songSec = () => S.parts * partSeconds(), toSec = t => { const m = String(t).trim().match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : (isFinite(+t) ? +t : NaN); };
    const apply = () => { renderGrid(); refreshTop(); try { window.GW_SONG_LIVE?.resched?.(); } catch (e) {} };
    pop = h('div', { id: 'gwArrSecPop', role: 'dialog', 'aria-label': 'Style changes', style: 'position:fixed;z-index:9999;background:#151a2e;border:1px solid #a855f7;border-radius:12px;padding:10px;min-width:330px;max-height:60vh;overflow:auto;box-shadow:0 10px 30px #0008;color:#e5e7eb;font-size:12px' });
    const draw = () => { pop.innerHTML = '';
      pop.appendChild(h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px' }, h('b', { html: '<i class="fa-solid fa-sliders" aria-hidden="true"></i> Style changes' }), h('button', { type: 'button', class: 'gw7-btn', 'aria-label': 'Close', html: '<i class="fa-solid fa-xmark" aria-hidden="true"></i>', onclick: () => pop.remove() })));
      pop.appendChild(h('div', { class: 'gw7-sub', text: 'Song length ' + fmt(songSec()) + '. Times like 1:00. Same tune and chords, different sounds and beat.' }));
      S.styleSections.forEach((x, i) => { const sel = h('select', { class: 'gw7-field', style: 'max-width:120px', onchange: e => { pushSong(); x.genre = e.target.value; apply(); } });
        GENRES.forEach(g => { const o = h('option', { value: g.id, text: g.label }); if (g.id === x.genre) o.selected = true; sel.appendChild(o); });
        const tf = (k) => h('input', { class: 'gw7-field', value: fmt(x[k]), style: 'width:52px', title: k === 'fromSec' ? 'Start (m:ss)' : 'End (m:ss)', onchange: e => { const v = toSec(e.target.value); if (isFinite(v)) { pushSong(); x[k] = Math.max(0, Math.min(songSec(), v)); if (x.toSec <= x.fromSec) x.toSec = Math.min(songSec(), x.fromSec + partSeconds()); apply(); } draw(); } });
        const on = h('input', { type: 'checkbox', title: 'On / off', onchange: e => { pushSong(); x.on = e.target.checked; apply(); } }); on.checked = x.on !== false;
        pop.appendChild(h('div', { style: 'display:flex;gap:6px;align-items:center;margin-top:6px' }, on, sel, tf('fromSec'), h('span', { text: '→' }), tf('toSec'), h('button', { type: 'button', class: 'gw7-btn', html: '<i class="fa-solid fa-trash" aria-hidden="true"></i>', title: 'Remove', onclick: () => { pushSong(); S.styleSections.splice(i, 1); apply(); draw(); } }))); });
      pop.appendChild(h('button', { type: 'button', class: 'gw7-btn sound', style: 'margin-top:8px', text: '+ Add style change', onclick: () => { pushSong(); const L = S.styleSections, last = L.length ? L[L.length - 1].toSec : Math.min(60, songSec() / 2), a = Math.min(last, Math.max(0, songSec() - partSeconds())); const other = GENRES.find(g => g.id !== S.genre && g.family === G().family) || GENRES.find(g => g.id !== S.genre); L.push({ id: 'sec_' + Date.now().toString(36), genre: other.id, fromSec: a, toSec: Math.min(songSec(), a + 30), on: true }); apply(); draw(); } }));
    };
    draw(); document.body.appendChild(pop); const r = anchor.getBoundingClientRect(); pop.style.left = Math.max(8, Math.min(innerWidth - 350, r.left)) + 'px'; pop.style.top = Math.min(innerHeight - 100, r.bottom + 6) + 'px';
  }
  /* v15.21.0: combine up to 3 genres / moods / themes (the first one is the main one) */
  const TAGS = { genres: ['genre', () => GENRES, 'genre'], moods: ['mood', () => MOODS, 'mood'], themes: ['theme', () => THEMES, 'theme'] };
  function tagsChanged(k) {
    if (k === 'moods') S.bright = M().bright;
    if (k === 'themes') S.inst.fills = [...T().fills];
    refresh(true); if (P.out) play(0);
    const ids = tagsOf(k, S[TAGS[k][0]], k === 'genres' ? GENRE : k === 'moods' ? MOOD : THEME), tab = k === 'genres' ? GENRE : k === 'moods' ? MOOD : THEME;
    setStatus(ids.length > 1 ? `Combined ${k}: ${ids.map(id => tab[id].label).join(' + ')}.` + (k === 'genres' ? ' ' + styleNote() : '') : `One ${TAGS[k][2]}: ${tab[ids[0]]?.label || 'No theme'}.`);
  }
  function addTag(k, id) { if (k === 'themes' && !THEME[id]) return false; if (k === 'themes' && !THEME[S.theme]) { setStyle({ theme: id }); tagsChanged(k); return true; } // Claude (9 Dec): No theme is never an extra tag; No theme + a theme = that theme
    const main = S[TAGS[k][0]], list = (S[k] || []).filter(x => x !== main); if (!id || id === main || list.includes(id)) return false; if (list.length >= MAX_TAGS - 1) { setStatus(`You can combine up to ${MAX_TAGS} ${k}.`); return false; } S[k] = [...list, id]; tagsChanged(k); return true; }
  function removeTag(k, id) { S[k] = (S[k] || []).filter(x => x !== id); tagsChanged(k); }
  function paintTags(k) {
    const box = by('gwArrTags-' + k); if (!box) return; box.textContent = '';
    const main = S[TAGS[k][0]], all = TAGS[k][1](), list = (S[k] || []).filter(x => x !== main && all.some(a => a.id === x));
    /* Claude (9 Dec, owner: layout B, the names sit inside the boxes): the combined ones show as "+1" / "+2" on the box, and the "+"
       list adds one more or takes one away (it used to be a row of chips under the box) */
    const names = list.map(id => all.find(a => a.id === id).label);
    if (list.length) box.appendChild(h('span', { class: 'gwarr-tagcount', title: 'Also: ' + names.join(' + '), text: '+' + list.length }));
    const full = list.length >= MAX_TAGS - 1;
    box.appendChild(h('select', { class: 'gwarr-addtag', 'aria-label': list.length ? `Combine or take away a ${TAGS[k][2]}` : `Combine another ${TAGS[k][2]}`, title: list.length ? `Also: ${names.join(' + ')}. Combine up to ${MAX_TAGS}, or take one away.` : `Combine up to ${MAX_TAGS}`, onchange: e => { const v = e.target.value; if (v.startsWith('-')) removeTag(k, v.slice(1)); else addTag(k, v); } },
      h('option', { value: '', text: full ? `${TAGS[k][2]}s (${MAX_TAGS}/${MAX_TAGS})` : `+ ${TAGS[k][2]} (${list.length + 1}/${MAX_TAGS})` }),
      full ? null : h('optgroup', { label: 'Combine' }, all.filter(a => a.id !== main && !list.includes(a.id)).map(a => h('option', { value: a.id, text: a.label }))),
      list.length ? h('optgroup', { label: 'Take away' }, list.map((id, j) => h('option', { value: '-' + id, text: '- ' + names[j] }))) : null));
  }
  const styleNote = () => (shiftAt() < Infinity && sectionsFor()[1] ? `At ${fmt(shiftAt() * partSeconds())} the song changes to ${GENRE[sectionsFor()[1].genre].label} sounds and beat — same tune, chords and key.` : 'Songs longer than 1 minute change style in the middle.');
  /* 8 Dec (owner: "spamming Surprise Me ... never got one of the new melodies"): Surprise never used the melody library at all, and
     after a library melody was picked it kept that same melody forever. Now half the surprises play a library melody - each one in
     turn from a shuffled deck, so every melody (old and new) comes up before any repeats - and the other half make a new tune of
     their own. A melody the user made himself stays. */
  let surpriseDeck = [];
  const nextLibMelody = () => { if (!surpriseDeck.length) { surpriseDeck = MEL_LIB.map(m => m.id); for (let i = surpriseDeck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [surpriseDeck[i], surpriseDeck[j]] = [surpriseDeck[j], surpriseDeck[i]]; } } return surpriseDeck.pop(); };
  /* Claude (10 Dec, owner: "When I click Surprise Me I want a random melody, random backing, random bass, random drums (fills can be
     anything)"): after the melody (from the list or a new one, as before), rollVariety() picks the backing sound + pattern, the bass
     sound + style, the kit + drum pattern and the fills, each on its own from the genre's and mood's pools, never the same pick twice
     in a row. Everything stays changeable: the rows' instrument lists and their Pattern box, the genre / mood / theme boxes. */
  function surprise() {
    const pick = a => a[Math.floor(Math.random() * a.length)], oldBpm = S.bpm;
    if (!(ownTune() && !S.libMel && S.myMelody?.length) && Math.random() < 0.5) {
      const id = nextLibMelody(), m = MEL_LIB.find(x => x.id === id); useLibMelody(id, true); rollVariety();
      if (S.bpm < oldBpm && S.parts * 8 * 60 / S.bpm > SCRATCH_MAX + 0.01 && !NSC()?.get?.()) S.bpm = oldBpm;
      refresh(true); if (P.out) play(0);
      setStatus(`Surprise: the melody “${m.t}”, ${G().label}, ${M().label}, ${themeName()} - ${grooveSay()} - all ${S.parts} parts.`); return;
    }
    /* Claude (9 Dec, owner): Surprise me never touches the Tune - a melody from the list makes way for a new made-up tune, the Tune stays as it is */
    if (S.libMel) { S.libMel = ''; S.myMelody = null; }
    S.genre = pick(GENRES).id; S.mood = pick(MOODS).id; S.theme = Math.random() < 1 / (THEMES.length + 1) ? NO_THEME : pick(THEMES).id; S.root = Math.floor(Math.random() * 12); // Claude (9 Dec): sometimes No theme
    /* 23 Nov (Claude, owner): keep every part the user added or copied - Surprise fills ALL of them (it used to cut the song
       back to the old 45-second length). A slower surprise speed that would push the song past 3 minutes keeps the old speed. */
    applyGenre({ setTempo: true });
    if (S.bpm < oldBpm && S.parts * 8 * 60 / S.bpm > SCRATCH_MAX + 0.01 && !NSC()?.get?.()) S.bpm = oldBpm;
    generate(true); rollVariety(); refresh(true); setStatus(`Surprise: ${G().label}, ${M().label}, ${themeName()} - ${grooveSay()} - all ${S.parts} parts.`); if (P.out) play(0);
  }
  const libOpts = () => [h('option', { value: '', text: 'Song maker\'s own' }), ...melGroups().map(([label, list]) => h('optgroup', { label }, list.map(m => h('option', { value: m.id, text: m.t, title: label + ', ' + m.mode }))))];
  const libTitle = () => 'Start from a ready-made melody: ' + MEL_LIB.length + ' melodies, sorted by mood and style. The song gets a matching genre, mood and key.';
  function build(mount) {
    const families = [...new Set(GENRES.map(g => g.family))];
    const genreSel = h('select', { id: 'gwArrGenre', class: 'gw7-field', onchange: e => { setStyle({ genre: e.target.value }); refresh(true); if (P.out) play(0); } },
      families.map(f => h('optgroup', { label: f }, GENRES.filter(g => g.family === f).map(g => h('option', { value: g.id, text: g.label })))));
    const moodSel = h('select', { id: 'gwArrMood', class: 'gw7-field', onchange: e => { setStyle({ mood: e.target.value }); refresh(true); if (P.out) play(0); } }, MOODS.map(md => h('option', { value: md.id, text: md.label })));
    const themeSel = h('select', { id: 'gwArrTheme', class: 'gw7-field', onchange: e => { setStyle({ theme: e.target.value }); refresh(true); if (P.out) play(0); } }, THEMES.map(t => h('option', { value: t.id, text: t.label })));
    const rootSel = h('select', { id: 'gwArrRoot', class: 'gw7-field', onchange: e => { S.root = +e.target.value; refresh(); } }, NOTES.map((n, i) => h('option', { value: String(i), text: n })));
    const modeSel = h('select', { id: 'gwArrMode', class: 'gw7-field', onchange: e => { S.mode = e.target.value; S.modeOverride = true; refresh(); } }, h('option', { value: 'major', text: 'major' }), h('option', { value: 'minor', text: 'minor' }));
    // v15.21.0 (owner: “175, 160… need to be set, never slide — sliding destroys the song”): the speed is one of a set of
    // tempos, chosen from a list; changing it rebuilds the song cleanly at the new speed and restarts the part that was playing
    const bpm = h('select', { id: 'gwArrBpm', class: 'gw7-field', 'aria-label': 'Speed', title: 'Speed of the song in BPM (beats per minute)', onchange: e => { const oldT = S.tempo, oldB = S.bpm; S.tempo = e.target.value; S.bpm = tempoFor(S.tempo);
        /* 9 Nov (Claude): a slower speed makes the song longer - a Scratch project asks the one-time question first */
        if (S.parts * 8 * 60 / S.bpm > SCRATCH_MAX + 0.01 && NSC() && !NSC().get()) { const el = e.target, want = el.value; S.tempo = oldT; S.bpm = oldB; el.value = oldT; askLong(() => { el.value = want; el.dispatchEvent(new Event('change')); }); return; }
        refresh(true); const at = P.out ? Math.max(0, Math.min(S.parts - 1, P.col ?? 0)) : -1; if (at >= 0) play(at); setStatus(`Speed: ${S.tempo} (${S.bpm} BPM).`); } }, ['slow', 'normal', 'fast'].map(v => h('option', { value: v, text: v })));
    // A2: Length is gone; S.parts is the source of truth.
    const shiftBox = h('input', { id: 'gwArrShift', type: 'checkbox', onchange: e => { S.shift = e.target.checked; renderGrid(); refreshTop(); if (P.out) play(0); setStatus(S.shift ? styleNote() : 'The song keeps one style all the way through.'); } }); shiftBox.checked = S.shift !== false;
    const vol = h('input', { id: 'gwArrVol', type: 'range', min: '30', max: '150', step: '5', value: String(S.vol), 'aria-label': 'Volume', oninput: e => { S.vol = +e.target.value; const v = by('gwArrVolVal'); if (v) v.textContent = S.vol + '%'; if (P.b?.__master) P.b.__master.gain.setTargetAtTime(0.95 * S.vol / 100, P.ctx.currentTime, 0.03); } });
    const root = h('div', { id: 'gwArr' },
      h('div', { class: 'gwarr-head' },
        h('div', { class: 'gwarr-titlebox' }, h('h3', { class: 'gw7-title', text: 'Song maker' }),
          h('button', { type: 'button', class: 'gwarr-helpbtn', id: 'gwArrHelpBtn', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'gwArrHelp', 'aria-label': 'Song maker help', title: 'Help: what the symbols mean, what you can make and how to use it', html: '<i class="fa-solid fa-circle-question" aria-hidden="true"></i>', onclick: () => helpShow() }),
ownWinBtn(), h('p', { class: 'gw7-sub', text: 'Pick a genre, mood and theme (the sounds change at once), then press Generate for a new song. Click a square to make that part lighter or harder (or off), click an energy icon to make the whole part wilder, and stack up to 3 instruments on each row.' })),
        /* Claude (8 Dec, owner: everything fits on the screen): Generate / Play / Stop / Clear all / Undo / Redo sit next to the title */
        /* Claude (9 Dec, owner picked layout B): Generate | Play Stop | Undo Redo | Clear all - small and grouped, on the top line */
        h('div', { class: 'gwarr-actions' },
          h('button', { type: 'button', class: 'gw7-btn sound', id: 'gwArrGenerate', html: '<i class="fa-solid fa-wand-magic-sparkles"></i> Generate', onclick: () => { generate(true); refresh(true); if (P.out) play(0); } }),
          h('span', { class: 'gwarr-grp', role: 'group', 'aria-label': 'Play and stop' },
            h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrPlay', 'aria-pressed': 'false', title: 'Play the song from the start', html: '<i class="fa-solid fa-play" aria-hidden="true"></i> Play', onclick: () => play(0) }),
            h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrStop', title: 'Stop the song', html: '<i class="fa-solid fa-stop" aria-hidden="true"></i> Stop', onclick: () => { stop(); stopPreview(); } })),
          h('span', { class: 'gwarr-grp', role: 'group', 'aria-label': 'Undo and redo' },
            h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrUndo', title: 'Undo (Ctrl+Z)', html: '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Undo', disabled: '', onclick: () => undoSong() }),
            h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrRedo', title: 'Redo (Ctrl+Y)', html: '<i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Redo', disabled: '', onclick: () => redoSong() })),
          h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrClear', title: 'Clear all: turn every square off - start from an empty song (Undo brings it back)', html: '<i class="fa-solid fa-broom" aria-hidden="true"></i> Clear all', onclick: () => clearSong() })),
        h('div', { class: 'gwarr-meta', id: 'gwArrMeta' })),
      /* Claude (8 Dec, owner): the settings in one box, so a small window can lay them out as one tidy grid */
      h('div', { class: 'gwarr-settings' }, h('div', { class: 'gwarr-sgrid' },
      h('div', { class: 'gwarr-style' },
        h('div', { class: 'gwarr-field gwarr-tagfield' }, h('span', { text: 'Genre' }), genreSel, h('div', { class: 'gwarr-tags', id: 'gwArrTags-genres' })),
        h('div', { class: 'gwarr-field gwarr-tagfield' }, h('span', { text: 'Mood' }), moodSel, h('div', { class: 'gwarr-tags', id: 'gwArrTags-moods' })),
        h('div', { class: 'gwarr-field gwarr-tagfield' }, h('span', { text: 'Theme' }), themeSel, h('div', { class: 'gwarr-tags', id: 'gwArrTags-themes' })),
        h('label', { class: 'gwarr-field' }, h('span', { text: 'Sound' }), h('select', { id: 'gwArrSound', class: 'gw7-field', title: 'Modern: grown-up chords, lower tunes, darker instruments, real-feeling drums. Playful: the older bright sound.', onchange: e => { S.sound = e.target.value; applyGenre(); refresh(true); if (P.out) play(0); setStatus(S.sound === 'classic' ? 'Playful: the bright, simple sound.' : 'Modern: teen / adult sound.'); } },
          h('option', { value: 'modern', text: 'Modern' }), h('option', { value: 'classic', text: 'Playful' }))),
        h('label', { class: 'gwarr-field' }, h('span', { text: 'Space' }), h('select', { id: 'gwArrSpace', class: 'gw7-field', title: 'Stereo: the normal wide sound. + 3D: the music sits around you (melody in front, pads behind, hats to the side). + 8D: the music moves around your head. + 3D + 8D: the pads and fills stay around you while the melody and hi-hats circle your head. 3D and 8D are made for headphones.', onchange: e => { S.space = e.target.value; refresh(true); if (P.out) play(0); setStatus(SPACE_SAY[S.space] || SPACE_SAY.stereo); } },
          h('option', { value: 'stereo', text: 'Stereo' }), h('option', { value: '3d', text: 'Stereo + 3D' }), h('option', { value: '8d', text: 'Stereo + 8D' }), h('option', { value: '3d8d', text: 'Stereo + 3D + 8D' }))),
        h('label', { class: 'gwarr-field' }, h('span', { text: 'Tune' }), h('select', { id: 'gwArrTune', class: 'gw7-field', title: 'Classic Song maker: the Song maker\'s own tunes, the old and the new ones. Mix (mine + generated): your Spark Studio changes, plus the Song maker\'s tunes for the rest - it turns on by itself when you change something in Spark Studio. My melody: your own melody from Spark Studio leads. Surprise me never changes the Tune.', onchange: e => { const v = e.target.value, was = S.tune || 'mix';
            /* Claude (8 Dec, owner): Classic Song maker is the made-up tunes only - your Spark Studio changes go, after a warning (Undo brings them back) */
            if (v === 'mix' && sparkEdits()) { e.target.value = was; Promise.resolve(HOST.confirm?.('Change the tune?', 'Changing the tune will remove your Spark Studio changes.', 'Change the tune', 'Cancel') ?? true).then(ok => {
              if (!ok) { const sn = songSnap(); if (SUNDO[SUNDO.length - 1] === sn) { SUNDO.pop(); paintUR(); } refreshTop(); setStatus('The tune stays the same. Your Spark Studio changes are kept.'); return; }
              pushSong(); dropSparkEdits(); S.tune = v; refresh(true); if (P.out) play(0); setStatus('New music made. Your Spark Studio changes were removed.'); }); return; }
            S.tune = v; refresh(true); if (P.out) play(0); setStatus(S.tune === 'mixmine' ? 'Mix (mine + generated): your Spark Studio changes, plus the Song maker\'s tunes for the rest.' : S.tune === 'mine' ? (S.myMelody?.length && !S.libMel ? 'My melody: your own melody leads, in this song\'s key.' : S.libMel ? 'My melody: the melody from the list leads until you send your own from Spark Studio.' : 'No melody of yours yet: make one in Spark Studio and send it to the Song maker. Until then the Song maker\'s tunes play.') : 'Classic Song maker: the Song maker\'s own tunes, old and new.'); } },
          h('option', { value: 'mix', text: 'Classic Song maker' }), h('option', { value: 'mixmine', text: 'Mix (mine + generated)' }), h('option', { value: 'mine', text: 'My melody' }))),
        h('label', { class: 'gwarr-field', title: libTitle() }, h('span', { text: 'Melody' }), h('select', { id: 'gwArrLib', class: 'gw7-field', onchange: e => useLibMelody(e.target.value) },
          libOpts()) ),
        h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrSurprise', html: '<i class="fa-solid fa-dice"></i> Surprise me', onclick: surprise })),
      h('div', { class: 'gwarr-controls' },
        h('label', { class: 'gwarr-field' }, h('span', { text: 'Key' }), h('span', { class: 'gwarr-pair' }, rootSel, modeSel)),
        h('label', { class: 'gwarr-field gwarr-speed' }, h('span', {}, 'Speed ', h('output', { id: 'gwArrBpmVal' })), bpm),

        h('label', { class: 'gwarr-field gwarr-speed gwarr-volfield' }, h('span', {}, 'Volume ', h('output', { id: 'gwArrVolVal', text: S.vol + '%' })), vol),
        h('label', { class: 'gwarr-field gwarr-shift', title: 'Change the style (sounds + beat) for a part of the song: you choose the style and from when to when. Same tune and chords.' }, h('span', { text: 'Style' }), h('span', { class: 'gwarr-pair' }, h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrSecBtn', html: '<i class="fa-solid fa-sliders" aria-hidden="true"></i> Edit', onclick: e => openSections(e.currentTarget) }), h('span', { id: 'gwArrShiftName', class: 'gw7-sub', style: 'margin:0' })))), h('div', { class: 'gwarr-djslot', id: 'gwArrDjSlot' }))),
      h('div', { class: 'gwarr-ovrow' }, h('div', { class: 'gwarr-overview', id: 'gwArrOverview', title: 'Click to play from that part', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); play(Math.min(S.parts - 1, Math.floor((e.clientX - r.left) / r.width * S.parts))); } }, h('div', { class: 'gwarr-progress', id: 'gwArrProgress' }))),
      h('div', { class: 'gwarr-gridwrap', id: 'gwArrGridWrap' },
        h('div', { class: 'gwarr-grid', id: 'gwArrGrid', role: 'grid', 'aria-label': 'Song parts' }),
        h('div', { id: 'gwArrNeedle', 'aria-hidden': 'true', html: NEEDLE_HTML })),
      /* Claude (8 Dec, owner): phrase buttons, legend and save share one footer box (fewer rows, the timeline gets the room) */
      h('div', { class: 'gwarr-foot' },
      h('div', { class: 'gwarr-addbar', style: 'display:flex;justify-content:flex-end;gap:8px;margin:6px 0 2px' },
        h('span', { class: 'gw7-sub', style: 'margin-right:auto;align-self:center', text: 'A phrase = 2 parts. Under each phrase: copy it or add one after it.' }),
        h('span', { class: 'gwarr-grp', role: 'group', 'aria-label': 'Phrases' }, h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrAddPart', title: 'Add an empty phrase (2 parts) at the end', onclick: () => addPart(), html: '<i class="fa-solid fa-plus"></i> Add phrase' }),
        h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrDupPart', title: 'Copy the picked phrase(s) - or the last phrase - right after them', onclick: () => duplicateParts(), html: '<i class="fa-regular fa-copy"></i> Duplicate' }),
        h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrRemovePart', title: 'Remove the picked phrase(s) - or the last phrase (Undo brings it back)', onclick: removeParts, html: '<i class="fa-solid fa-minus"></i> Remove' }))),
      h('p', { class: 'gwarr-legend' }, ENERGY.map(e => h('span', {}, h('i', { style: `background:${e.color}` }), h('i', { class: 'fa-solid ' + e.emoji, 'aria-hidden': 'true' }), ' ' + e.label)), h('span', { title: 'From the middle of a song over 1 minute' }, h('i', { style: 'background:#34d399' }), h('i', { class: 'fa-solid fa-shuffle', 'aria-hidden': 'true' }), ' Style change'),
        /* Claude (8 Dec, owner): what the two melody lines mean */
        h('span', { title: 'Red line: a melody starts. One melody = beginning + ending, then it starts again.' }, h('i', { class: 'gwarr-lg-line', style: 'background:#ef4444' }), ' Melody start'),
        h('span', { title: 'Purple line: the melody ends here, then it starts again from the red line.' }, h('i', { class: 'gwarr-lg-line', style: 'background:#a855f7' }), ' Melody end')),
      h('div', { class: 'gwarr-save' },
        h('p', { id: 'gwArrStatus', role: 'status', class: 'gwarr-status' }),
        h('button', { type: 'button', class: 'gw7-btn', id: 'gwArrDownload', title: 'Download the song as a WAV file', html: '<i class="fa-solid fa-download"></i> Download WAV', onclick: download }),
        h('button', { type: 'button', class: 'gw7-btn sound', id: 'gwArrSave', html: '<i class="fa-solid fa-plus"></i> Save song to sprite', onclick: saveToSprite }))),
      helpPop(),
      h('div', { id: 'gwArrLayerPop', role: 'dialog', 'aria-label': 'Instrument layers', hidden: '' }));
    mount.appendChild(root);
    by('gwArrGrid').addEventListener('click', onGridClick);
    /* Claude (9 Dec): the mouse wheel slides the parts left / right when they don't all fit; sliding by hand pauses the page turning */
    { const w = by('gwArrGridWrap'), mark = () => { P.userScrollAt = Date.now(); };
      w.addEventListener('pointerdown', e => { if (e.target === w) mark(); }, true);
      w.addEventListener('wheel', e => { if (e.ctrlKey || w.scrollWidth <= w.clientWidth + 1) return; const side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
        if (!side && w.scrollHeight > w.clientHeight + 1) return; const d = side ? e.deltaX : e.deltaY; if (!d) return;
        e.preventDefault(); mark(); w.scrollLeft += d * (e.deltaMode === 1 ? 40 : 1); }, { passive: false }); }
    try { new ResizeObserver(() => paintMelLines()).observe(by('gwArrGrid')); } catch (e) {} /* Claude (8 Dec, owner): the melody lines follow the grid's width */
    // A7: remember the song BEFORE any setting or Generate / Surprise changes it (capture runs before the control's own handler)
    root.addEventListener('change', e => { if (e.target.closest('select,input') && !e.target.closest('#gwArrGrid,#gwArrSecPop')) pushSong(); }, true);
    root.addEventListener('click', e => { if (e.target.closest('#gwArrGenerate,#gwArrSurprise,.gwarr-tag')) pushSong(); }, true);
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) && by('gwArrGrid')?.offsetParent && !e.target.closest?.('input,textarea,[contenteditable="true"]')) { e.preventDefault(); e.stopPropagation(); redoSong(); } }, true);
    /* 8 Nov (Claude, A6, owner): HOLD a time number, then drag left/right to move that part (or the selected parts) earlier or later. A quick click still plays from there. */
    { const grid = by('gwArrGrid'); let hold = 0, drag = null;
      const clear = () => { clearTimeout(hold); hold = 0; grid.querySelectorAll('.gw-drop,.gw-dragging').forEach(n => n.classList.remove('gw-drop', 'gw-dragging')); };
      grid.addEventListener('pointerdown', e => { const t = e.target.closest('.gwarr-time'); if (!t || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey) return; const from = +t.dataset.seek;
        hold = setTimeout(() => { drag = { from, to: from }; t.classList.add('gw-dragging'); setStatus('Drag left or right, then let go to move part ' + (from + 1) + '.'); }, 350); });
      grid.addEventListener('pointermove', e => { if (!drag) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.gwarr-time'); grid.querySelectorAll('.gw-drop').forEach(n => n.classList.remove('gw-drop')); if (t) { drag.to = +t.dataset.seek; if (drag.to !== drag.from) t.classList.add('gw-drop'); } });
      const end = () => { const d = drag; drag = null; clear(); if (!d) return; dragEat = true; setTimeout(() => { dragEat = false; }, 400); if (d.to === d.from) { setStatus(''); return; } movePart(d.from, d.to); };
      grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end); grid.addEventListener('pointerleave', () => { if (!drag) clear(); }); }
    document.addEventListener('mousedown', e => { const pop = by('gwArrLayerPop'); if (pop && !pop.hidden && !pop.contains(e.target) && !e.target.closest('.gwarr-layerbtn')) closeLayers(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !by('gwArrLayerPop')?.hidden) closeLayers(true); });
    window.addEventListener('resize', () => { if (P.out) P.col = null; });
    refresh(true);
  }
  /* Claude (2 Nov, to-do M2): Clear all (empty song) + Undo for the squares, energies and twists */
  const SUNDO = [], SREDO = [];
  /* 8 Nov (Claude, A7): Undo / Redo cover EVERY Song maker change - squares, parts, settings (genre, mood, key, speed…), style changes, Generate / Surprise */
  const SETK = ['genre', 'mood', 'theme', 'root', 'mode', 'modeOverride', 'bpm', 'tempo', 'sound', 'space', 'tune', 'vol', 'inst', 'genres', 'moods', 'themes', 'prog', 'prog2', 'motifs', 'seed', 'bright', 'my', 'myMelody', 'libMel', 'alt', 'shift', 'groove'];
  function songSnap() {
    let voice = null; try { voice = VOICE()?.snapshot?.() || null; } catch (e) {}
    return JSON.stringify({ parts: S.parts, grid: S.grid, energy: S.energy, dyn: S.dyn || [], partMeta: S.partMeta || [], sel: [...(S.sel || [])], voice, styleSections: S.styleSections || [], set: Object.fromEntries(SETK.map(k => [k, S[k] === undefined ? null : S[k]])) });
  }
  function pushSong() { const s1 = songSnap(); if (SUNDO[SUNDO.length - 1] !== s1) { SUNDO.push(s1); SREDO.length = 0; } if (SUNDO.length > 60) SUNDO.shift(); paintUR(); }
  function paintUR() { const u = by('gwArrUndo'), r = by('gwArrRedo'); if (u) u.disabled = !SUNDO.length; if (r) r.disabled = !SREDO.length; }
  function redoSong() { const next = SREDO.pop(); if (!next) { setStatus('Nothing to redo.'); return; } SUNDO.push(songSnap()); applySnap(next); setStatus('Redone.'); paintUR(); }
  function undoSong() {
    const last = SUNDO.pop(); if (!last) { setStatus('Nothing to undo.'); return; }
    SREDO.push(songSnap()); applySnap(last); setStatus('Undone.'); paintUR();
  }
  function applySnap(last) {
    try { by('gwArrSecPop')?.remove(); closeLayers(false); } catch (e) {}
    const o = JSON.parse(last); if (o.set) SETK.forEach(k => { if (k in o.set) S[k] = o.set[k] === null ? undefined : o.set[k]; }); Object.keys(o.grid).forEach(k => { S.grid[k] = o.grid[k]; });
    S.energy = o.energy; S.dyn = o.dyn; S.parts = Number.isInteger(o.parts) ? o.parts : S.parts;
    S.partMeta = Array.isArray(o.partMeta) ? o.partMeta : (S.partMeta || []);
    if (Array.isArray(o.styleSections)) S.styleSections = o.styleSections;
    S.sel = new Set(Array.isArray(o.sel) ? o.sel : []);
    try { VOICE()?.restore?.(o.voice); } catch (e) {}
    renderGrid(); try { refreshTop(); } catch (e) {} try { window.GW_SONG_LIVE?.resched?.(); } catch (e) {}
  }
  function clearSong() { pushSong(); Object.keys(S.grid).forEach(k => { S.grid[k] = S.grid[k].map(() => 0); }); renderGrid(); setStatus('Empty song: click squares to add parts. (Undo brings it back.)'); }
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && by('gwArrGrid')?.offsetParent && !e.target.closest?.('input,textarea,[contenteditable="true"]')) { e.preventDefault(); e.stopPropagation(); undoSong(); } }, true);
  function onGridClick(e) {
    if (e.target.closest('[data-cell],[data-dyn]')) pushSong();
    const pd = e.target.closest('[data-phdup]'), pa = e.target.closest('[data-phadd]');
    if (pd) { duplicateParts([+pd.dataset.phdup]); return; }
    if (pa) { addPart(+pa.dataset.phadd); return; }
    const cell = e.target.closest('[data-cell]'), en = e.target.closest('[data-energy]'), lb = e.target.closest('.gwarr-layerbtn'), seek = e.target.closest('[data-seek]');
    if (lb) { openLayers(lb.dataset.stem, lb); return; }
    if (seek && dragEat) { dragEat = false; return; }
    if (seek) { const p = +seek.dataset.seek; if (e.ctrlKey || e.metaKey || e.shiftKey) { togglePartSelection(p, e.ctrlKey || e.metaKey); renderGrid(); setStatus(S.sel.size + ' part' + (S.sel.size === 1 ? '' : 's') + ' selected. Use Duplicate.'); } else play(p); return; }
    if (cell) { const [st, p] = cell.dataset.cell.split(':'), v = S.grid[st][+p] | 0;
      const next = v === 0 ? 2 : v === 1 ? Math.min(5, 3 + Math.min(3, level(S.energy[+p]))) : v >= 5 ? 0 : v + 1;   // off -> light -> medium -> hard -> extreme -> off
      S.grid[st][+p] = next; refresh(); setStatus(next ? `${STEMS.find(x => x.id === st)?.label || st}, part ${+p + 1}: ${SQ_NAME[next - 2]}` : `${STEMS.find(x => x.id === st)?.label || st}, part ${+p + 1}: off`); return; }
    const dy = e.target.closest('[data-dyn]'); if (dy) { const p = +dy.dataset.dyn; S.dyn[p] = !S.dyn[p]; renderGrid(); setStatus(S.dyn[p] ? `Part ${p + 1} has a twist: a new tune, other chords and a busier beat.` : `Part ${p + 1} plays the main tune again.`); return; }
    if (en) { // v15.70.22 (owner, Episode 5.2: every action must make sense): an energy icon makes its whole part one step wilder
      const p = +en.dataset.energy, ids = STEMS.map(x => x.id).filter(id => (S.grid[id][p] | 0) > 0);
      if (!ids.length) { setStatus(`Part ${p + 1} is silent - click a square in it to add melody, bass or drums.`); return; }
      const now = realEnergy(p), tries = [2, 3, 4, 5].map(v => { ids.forEach(id => { S.grid[id][p] = v; }); return [v, realEnergy(p)]; });
      const pick = tries.find(t => t[1] > now) || tries[0];   // the next wilder energy, or back to the calmest
      ids.forEach(id => { S.grid[id][p] = pick[0]; }); refresh();
      setStatus(`Part ${p + 1}: ${(EN[ENERGY_ORDER[pick[1]]] || { label: '' }).label}${pick[1] > now ? '' : ' (back to the calmest)'} - click the icon again for wilder.`); return; }
  }
  /* layer picker */
  function openLayers(stem, anchor) {
    const pop = by('gwArrLayerPop'), st = STEMS.find(s => s.id === stem); if (!pop) return;
    if (!pop.hidden && pop.dataset.stem === stem) { closeLayers(); return; }
    pop.dataset.stem = stem; pop.innerHTML = '';
    pop.style.setProperty('--c', st.color);
    /* Claude (8 Dec, owner): "Spark Studio" right next to the layer name opens THIS layer's notes in Spark Studio */
    pop.appendChild(h('div', { class: 'gwarr-pop-head' }, h('div', { class: 'gwarr-pop-title' }, h('b', { text: st.label + ' layers' }),
      h('button', { type: 'button', class: 'gwarr-pop-spark', id: 'gwArrToSpark', title: `Open the ${st.label} of this song in Spark Studio - the same notes it plays now, one whole melody. Change any note, then go back: the Song maker plays your version (Undo takes it back).`, 'aria-label': `Open ${st.label} in Spark Studio`, html: '<i class="fa-solid fa-bolt" aria-hidden="true"></i>Spark Studio', onclick: () => toSpark(stem) })),
      h('span', { class: 'gw7-sub', style: 'margin:0', text: `Pick up to ${MAX_LAYERS}. The first one leads.` })));
    if (GROOVES[stem]) { /* Claude (10 Dec): the row's pattern, at the top so it shows without scrolling - Surprise me picks one, "Style's own" plays the genre's own */
      const gsel = h('select', { id: 'gwArrGroove-' + stem, class: 'gw7-field', title: `How the ${st.label.toLowerCase()} plays. Style's own: the genre's own pattern.`, onchange: e => setGroove(stem, e.target.value) },
        h('option', { value: '', text: 'Style\'s own' }), Object.entries(GROOVES[stem]).map(([k, l]) => h('option', { value: k, text: l })));
      gsel.value = grooveOf(stem) || '';
      pop.appendChild(h('label', { class: 'gwarr-pop-groove' }, h('span', { text: 'Pattern' }), gsel)); }
    const cur = layers(stem);
    CATALOG[stem].forEach(([name]) => {
      const on = cur.includes(name), full = cur.length >= MAX_LAYERS && !on, id = 'gwArrLayer-' + stem + '-' + name.replace(/\W+/g, '');
      const box = h('input', { type: 'checkbox', id, 'data-layer': name });
      box.checked = on; box.disabled = full;
      box.addEventListener('change', () => toggleLayer(stem, name, box.checked, box));
      const pos = cur.indexOf(name);
      pop.appendChild(h('div', { class: 'gwarr-pop-row' + (on ? ' on' : '') },
        box, h('label', { for: id }, name, pos === 0 && cur.length > 1 ? h('em', { text: 'lead' }) : null),
        h('button', { type: 'button', class: 'gwarr-pop-play', title: 'Hear ' + name, 'aria-label': 'Hear ' + name, html: '<i class="fa-solid fa-play"></i>', onclick: () => previewLayer(stem, name) })));
    });
    const wrap = by('gwArr'), ar = anchor.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    pop.hidden = false;
    pop.style.left = Math.max(8, Math.min(wr.width - pop.offsetWidth - 8, ar.left - wr.left)) + 'px';
    /* Claude (8 Dec, owner: everything fits on the screen): the Song maker no longer scrolls, so the list opens below its row when it
       fits there, else above it, and always stays inside the visible panel (a very small window: it scrolls inside its own box) */
    const box = (wrap.closest('.gw7-pane') || wrap).getBoundingClientRect(), lo = Math.max(box.top, 0) + 4, hi = Math.min(box.bottom, innerHeight) - 4;
    pop.style.maxHeight = ''; pop.style.overflowY = ''; if (pop.offsetHeight > hi - lo) { pop.style.maxHeight = (hi - lo) + 'px'; pop.style.overflowY = 'auto'; }
    const ph = pop.offsetHeight, top = ar.bottom + 6 + ph <= hi ? ar.bottom + 6 : ar.top - 6 - ph >= lo ? ar.top - 6 - ph : Math.max(lo, Math.min(hi - ph, ar.bottom + 6));
    pop.style.top = (top - wr.top) + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    pop.querySelector('input:not(:disabled)')?.focus();
  }
  /* Claude (8 Dec, owner): open one layer in Spark Studio. Spark Studio loads it with its own "From Song maker" path
     (GW_SPARK3.fromSong(stem)) and sends it back with its "Use in Song maker" path. 8 Dec, later (owner: "it should show in both
     advanced and simple"): it opens in the view you use - Advanced (piano roll, every exact note) or Simple (its own squares). */
  function toSpark(stem) {
    closeLayers(false); stop(true); stopPreview();
    if (HOST.openSpark) HOST.openSpark(stem, () => setStatus('Spark Studio is not ready yet - try again in a moment.'));
    else setStatus('Spark Studio is in the ZapWarp app: save the song to a sprite, then open it there.');
  }
  function closeLayers(refocus) {
    const pop = by('gwArrLayerPop'); if (!pop || pop.hidden) return; const stem = pop.dataset.stem; pop.hidden = true;
    const btn = document.querySelector(`.gwarr-layerbtn[data-stem="${stem}"]`); btn?.setAttribute('aria-expanded', 'false'); if (refocus) btn?.focus();
  }
  function toggleLayer(stem, name, on, box) {
    let cur = [...layers(stem)];
    if (on) { if (!cur.includes(name)) cur.push(name); if (cur.length > MAX_LAYERS) cur = cur.slice(0, MAX_LAYERS); }
    else { if (cur.length === 1) { box.checked = true; setStatus('Keep at least one sound on this row. To silence it, turn its blocks off.'); return; } cur = cur.filter(n => n !== name); }
    S.inst[stem] = cur; setStatus(`${STEMS.find(s => s.id === stem).label}: ${cur.join(' + ')}.`);
    const btn = document.querySelector(`.gwarr-layerbtn[data-stem="${stem}"]`); renderGrid();
    const nb = document.querySelector(`.gwarr-layerbtn[data-stem="${stem}"]`); if (nb) { const pop = by('gwArrLayerPop'); pop.hidden = true; openLayers(stem, nb); }
  }
  function refreshTop() {
    const set = (id, v) => { const el = by(id); if (el) el.value = String(v); };
    set('gwArrGenre', S.genre); set('gwArrMood', S.mood); set('gwArrTheme', S.theme); set('gwArrSound', S.sound); set('gwArrSpace', S.space || 'stereo'); set('gwArrTune', ['mix', 'mixmine', 'mine'].includes(S.tune) ? S.tune : 'mix'); set('gwArrLib', S.libMel && S.myMelody?.length ? S.libMel : ''); set('gwArrRoot', S.root); set('gwArrMode', S.mode); 
    const bv = by('gwArrBpmVal'); if (bv) bv.textContent = S.bpm + ' BPM';

    const sn = by('gwArrShiftName'); if (sn) { const L = sectionsFor(); sn.textContent = L.length > 1 ? L.slice(1).map(x => `→ ${GENRE[x.genre].label} at ${fmt(x.from * partSeconds())}`).join(' ') : 'None yet'; sn.title = L.length > 1 ? sn.textContent : 'No style changes yet - click Edit to add one'; }
    ['genres', 'moods', 'themes'].forEach(paintTags);
    const sp = by('gwArrBpm'); if (sp) { [...sp.options].forEach(o => { o.textContent = `${o.value[0].toUpperCase() + o.value.slice(1)} · ${tempoFor(o.value)}`; }); sp.value = S.tempo || 'normal'; }
    const vv = by('gwArrVol'); if (vv) vv.value = String(S.vol); const vt = by('gwArrVolVal'); if (vt) vt.textContent = S.vol + '%';
    const meta = by('gwArrMeta'); if (meta) { meta.innerHTML = ''; [G().label, M().label, T().label, keyName(), S.bpm + ' BPM', fmt(songSeconds())].forEach(t => meta.appendChild(h('span', { text: t }))); }
    const ov = by('gwArrOverview'); if (ov) { ov.querySelectorAll('.gwarr-seg').forEach(n => n.remove()); for (let p = 0; p < S.parts; p++) { const e = realEnergy(p), m = e < 0 ? { color: '#3a3f5a', level: 0 } : EN[ENERGY_ORDER[e]]; ov.insertBefore(h('span', { class: 'gwarr-seg' + (e < 0 ? ' silent' : ''), style: `--c:${m.color};--h:${e < 0 ? 8 : [34, 58, 80, 100][m.level]}%`, title: `Part ${p + 1}: ${e < 0 ? 'Silent' : m.label}` }), by('gwArrProgress')); } }
  }
  function renderGrid() {
    try { if (P.out) setTimeout(reschedLive, 0); } catch (e) {}   // Claude (M3): edits while playing are heard at once
    const g = by('gwArrGrid'); if (!g) return; const ov = by('gwArrOverview'); g.style.setProperty('--n', S.parts); g.innerHTML = '';
    /* Claude (9 Dec, owner: "they don't line up any more"): the Whole song bar is the first row of the timeline, so it slides with the
       parts and its white line stays straight above the playing line */
    if (ov) { g.appendChild(h('div', { class: 'gwarr-corner gwarr-ovhead', text: 'Whole song', title: 'The whole song: color = energy of each part. Click the bar to play from a part.' })); g.appendChild(ov); }
    const ps = partSeconds();
    g.appendChild(h('div', { class: 'gwarr-corner', text: 'Time' }));
    for (let p = 0; p < S.parts; p++) { const chosen = S.sel instanceof Set && S.sel.has(p); g.appendChild(h('button', { type: 'button', class: 'gwarr-time' + (chosen ? ' sel' : '') + (sectionAt(p).i ? ' alt alt' + sectionAt(p).i : ''), 'data-col': String(p), 'data-seek': String(p), 'aria-selected': String(chosen), style: chosen ? 'outline:2px solid #fff;outline-offset:-2px' : '', title: `Play from ${fmt(p * ps)} (${GENRE[sectionAt(p).genre].label} sounds)`, text: fmt(p * ps) })); }
    /* Claude (8 Dec, owner): the Melody loop row - where each melody starts (red), where it ends (purple) and its two halves
       (beginning, ending), so you can see that one melody = beginning + ending, then it starts again (see melLoop) */
    const K = melLoop();
    g.appendChild(h('div', { class: 'gwarr-corner gwarr-melhead', title: `One melody = a beginning + an ending (${K} part${K > 1 ? 's' : ''}, ${fmt(K * ps)}), then it starts again. Red line: a melody starts. Purple line: it ends.${K === 2 * PH ? ' To repeat only the beginning, copy its phrase with Duplicate.' : ''}`, html: '<i class="fa-solid fa-repeat" aria-hidden="true"></i>Melody loop' }));
    for (let p = 0; p < S.parts; p++) {
      const k = melPos(p), half = 2 * k + 1 === K ? 's' : 2 * k < K ? 'b' : 'e';
      g.appendChild(h('div', { class: 'gwarr-mel', 'data-col': String(p), 'data-half': half, 'data-mpos': String(k), title: `Melody loop, part ${k + 1} of ${K} (${half === 's' ? 'beginning, then ending' : half === 'b' ? 'beginning' : 'ending'}).${k === 0 ? ' Red line: the melody starts here.' : ''}${k === K - 1 ? ' Purple line: the melody ends here, then it starts again.' : ''} One melody = beginning + ending, then it loops.` },
        k === 0 ? h('span', { class: 'gwarr-mtag s', text: 'Start' }) : null,
        K > 1 && (k === 0 || (half === 'e' && 2 * k === K)) ? h('span', { class: 'gwarr-mlab', text: k === 0 ? 'Beginning' : 'Ending' }) : null,
        K > 1 && half === 's' ? h('span', { class: 'gwarr-mlab e2', text: 'Ending' }) : null,
        k === K - 1 ? h('span', { class: 'gwarr-mtag e', text: 'End' }) : null));
    }
    g.appendChild(h('div', { class: 'gwarr-corner', text: 'Energy' }));
    for (let p = 0; p < S.parts; p++) { const e = realEnergy(p), m = e < 0 ? { color: '#3a3f5a', emoji: '·', label: 'Silent' } : EN[ENERGY_ORDER[e]]; g.appendChild(h('button', { type: 'button', class: 'gwarr-energy' + (e < 0 ? ' silent' : ''), 'data-energy': String(p), 'data-col': String(p), style: `--c:${m.color};opacity:${e < 0 ? .45 : 1}`, title: e < 0 ? `Part ${p + 1}: silent - click a square in this part to add melody, bass or drums.` : `Part ${p + 1}: ${m.label}. Click to make the whole part wilder.`, 'aria-label': `Part ${p + 1} energy ${m.label}`, ...(m.emoji === '·' ? { text: '·' } : { html: `<i class="fa-solid ${m.emoji}" aria-hidden="true"></i>` }) })); }
    g.appendChild(h('div', { class: 'gwarr-corner', text: 'Twist', title: 'A twist plays a new tune, other chords and a busier beat. Songs over 1 minute get them after the first minute.' }));
    for (let p = 0; p < S.parts; p++) { const on = !!S.dyn?.[p]; g.appendChild(h('button', { type: 'button', class: 'gwarr-dyn' + (on ? ' on' : ''), 'data-dyn': String(p), 'data-col': String(p), 'aria-pressed': String(on), title: on ? `Part ${p + 1}: twist on (new tune, other chords, busier beat). Click to turn off.` : `Part ${p + 1}: main tune. Click to add a twist.`, 'aria-label': `Part ${p + 1} twist ${on ? 'on' : 'off'}`, text: on ? '✦' : '+' })); }
    STEMS.forEach(st => {
      const ls = layers(st.id);
      g.appendChild(h('div', { class: 'gwarr-rowlabel', style: `--c:${st.color}`, title: st.help },
        h('b', { text: st.label }),
        h('button', { type: 'button', class: 'gwarr-layerbtn', 'data-stem': st.id, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: ls.join(' + '), 'aria-label': `${st.label} instruments: ${ls.join(', ')}` },
          h('span', { class: 'gwarr-layername', text: ls[0] }), ls.length > 1 ? h('span', { class: 'gwarr-layercount', text: '+' + (ls.length - 1) }) : null, h('i', { class: 'fa-solid fa-layer-group', 'aria-hidden': 'true' }))));
      for (let p = 0; p < S.parts; p++) {
        const on = !!S.grid[st.id][p], drumsMute = st.id === 'drums' && realEnergy(p) <= 0;
        g.appendChild(h('button', { type: 'button', class: 'gwarr-cell' + (drumsMute && on ? ' resting' : ''), 'data-cell': `${st.id}:${p}`, 'data-col': String(p), 'aria-pressed': String(on), style: `--c:${st.color};--l:${[0.5, 0.68, 0.85, 1][(S.grid[st.id][p] | 0) >= 2 ? Math.min(3, (S.grid[st.id][p] | 0) - 2) : Math.min(3, level(S.energy[p]))]}`, 'data-lv': (S.grid[st.id][p] | 0) >= 2 ? String((S.grid[st.id][p] | 0) - 1) : '', 'aria-label': `${st.label}, part ${p + 1}, ${on ? ((S.grid[st.id][p] | 0) >= 2 ? SQ_NAME[Math.min(3, (S.grid[st.id][p] | 0) - 2)] : 'on') : 'off'}`, title: drumsMute && on ? 'Drums rest in Quiet and Outro parts' : (S.grid[st.id][p] | 0) >= 2 ? `${st.label}, part ${p + 1}: level ${(S.grid[st.id][p] | 0) - 1} of 4 (${SQ_NAME[Math.min(3, (S.grid[st.id][p] | 0) - 2)]}) - click for the next level` : `${st.label} in part ${p + 1}` }, h('span', { class: 'gwarr-meter', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'))));
      }
    });
    g.appendChild(h('div', { class: 'gwarr-corner', text: 'Chords' }));
    for (let p = 0; p < S.parts; p++) { const c = chordsOfPart(p); g.appendChild(h('div', { class: 'gwarr-chord', 'data-col': String(p), title: c.map(v => v.name).join(' then '), text: c.slice(0, 2).map(v => String(v.name).replace('maj7', 'M7')).join('\n') })); }
    /* 23 Nov (Claude, owner): under every phrase its own Duplicate and Add, so any phrase (not just the last) can be copied */
    g.appendChild(h('div', { class: 'gwarr-corner', text: 'Phrase' }));
    for (let p = 0; p < S.parts; p += PH) { const w = Math.min(PH, S.parts - p), t = `parts ${p + 1}${w > 1 ? '–' + (p + w) : ''}`;
      g.appendChild(h('div', { class: 'gwarr-phbar', 'data-col': String(p), style: `grid-column:span ${w}` },
        h('button', { type: 'button', class: 'gwarr-phbtn', 'data-phdup': String(p), title: `Duplicate this phrase (${t}) - the copy goes right after it`, 'aria-label': `Duplicate phrase, ${t}`, html: '<i class="fa-regular fa-copy" aria-hidden="true"></i>' }),
        h('button', { type: 'button', class: 'gwarr-phbtn', 'data-phadd': String(p + w), title: `Add an empty phrase after this one (${t})`, 'aria-label': `Add a phrase after ${t}`, html: '<i class="fa-solid fa-plus" aria-hidden="true"></i>' }))); }
    g.querySelectorAll('[data-col]').forEach(el => { const c = +el.dataset.col; if (c > 0 && c % 2 === 0 && melPos(c) !== 0) el.classList.add('gwarr-ph'); }); // a thin line where each phrase starts (Claude 8 Dec, owner: grey now, and not where a melody starts - the red line is there)
    P.cols = [...g.querySelectorAll('.gwarr-time')]; P.col = null; paintMelLines();
    paintPlayhead(P.out ? Math.max(0, P.ctx.currentTime - P.t0 + P.from * partSeconds()) : -1);
  }
  /* Claude (8 Dec, owner): the red (melody start) and purple (melody end) lines through the whole grid. Like the needle they are
     placed from the time boxes, in the gaps between parts, so they never cover a square; they move when the grid resizes. */
  function paintMelLines() {
    const g = by('gwArrGrid'), wrap = by('gwArrGridWrap'); if (!g || !wrap) return;
    let box = by('gwArrMelLines'); if (!box) { box = h('div', { id: 'gwArrMelLines', 'aria-hidden': 'true' }); wrap.appendChild(box); }
    const cols = P.cols || [], K = melLoop(), last = cols.length - 1; let html = '';
    cols.forEach((c, p) => { const k = melPos(p);
      if (k === 0) html += `<i class="s" style="left:${c.offsetLeft - 3}px"></i>`;
      if (k === K - 1) html += `<i class="e" style="left:${c.offsetLeft + c.offsetWidth + (p === last ? -2 : 1)}px"></i>`; });
    const mt = cols[0] ? cols[0].offsetTop : g.offsetTop; box.style.top = mt + 'px'; box.style.height = (g.offsetTop + g.offsetHeight - mt) + 'px'; // 9 Dec: from the Time row down
    if (box.__html !== html) { box.__html = html; box.innerHTML = html; }
    const w = cols[0]?.offsetWidth || 0; g.classList.toggle('gwarr-mel-tight', w < 100); g.classList.toggle('gwarr-mel-tiny', w < 40); // narrow parts: only the Start / End tags
  }
  /* Claude (9 Dec, owner: at most 10 parts across, the rest slides sideways): while the song plays the timeline turns the page when
     the needle leaves the view - but not for 2.5 s after you slide it yourself */
  function followNeedle(x) {
    const w = by('gwArrGridWrap'); if (!w || w.scrollWidth <= w.clientWidth + 1 || Date.now() - (P.userScrollAt || 0) < 2500) return;
    const lab = P.cols[0] ? P.cols[0].offsetLeft : 0;
    if (x < w.scrollLeft + lab || x > w.scrollLeft + w.clientWidth - 12) w.scrollLeft = Math.max(0, x - lab - 6);
  }
  /* Claude (9 Dec, owner: "replace the red line with electricity ... a tiny cart with 2 wheels on the top edge and on the bottom edge"):
     the play line is the code area's electric wire (same flow) between two little carts whose wheels turn while the song plays.
     More -> Settings -> "Song maker play line" switches back to the plain red line. */
  const CART = '<path d="M2.5 1.5h19l-2.3 7.3H4.8z" fill="#1b2335" stroke="#4ade80" stroke-width="1.4" stroke-linejoin="round"/><path d="M4.6 4.3h14.8" stroke="#4ade80" stroke-width=".9" opacity=".75"/>'
    + [7.5, 16.5].map(x => `<g class="gwn-wheel"><circle cx="${x}" cy="10.9" r="2.6" fill="#0b0e1a" stroke="#d8dee9" stroke-width="1.2"/><path d="M${x} 8.4v5M${x - 2.5} 10.9h5" stroke="#d8dee9" stroke-width=".8"/></g>`).join('');
  const NEEDLE_HTML = `<svg class="gwn-cart gwn-top" viewBox="0 0 24 14" aria-hidden="true">${CART}</svg><i class="gwn-beam"></i><svg class="gwn-cart gwn-bot" viewBox="0 0 24 14" aria-hidden="true">${CART}</svg>`;
  /* Claude (9 Dec, owner: "put it all inside of a single question mark"): the ? next to the title opens all the help - how to start,
     what the symbols mean, what you can make, editing, Spark Studio and saving - so the room goes to the settings and a bigger DJ */
  function helpPop() {
    const q = (title, cls, ...body) => h('section', { class: 'gwarr-qa' + (cls ? ' ' + cls : '') }, h('h4', {}, h('i', { class: 'fa-solid fa-circle-question', 'aria-hidden': 'true' }), h('span', { text: title })), ...body);
    const MEAN = { quiet: 'soft and calm', mid: 'normal', intense: 'loud and full', extreme: 'full power', outro: 'the ending' };
    const li = (mark, label, text) => h('li', {}, mark, h('b', { text: label }), ' ' + text);
    const sym = h('ul', { class: 'gwarr-qa-sym' },
      ENERGY.map(e => li(h('span', { class: 'gwarr-qa-mark' }, h('i', { class: 'gwarr-qa-dot', style: `background:${e.color}` }), h('i', { class: 'fa-solid ' + e.emoji, 'aria-hidden': 'true' })), e.label, MEAN[e.id] || '')),
      li(h('span', { class: 'gwarr-qa-mark' }, h('i', { class: 'gwarr-qa-dot', style: 'background:#34d399' }), h('i', { class: 'fa-solid fa-shuffle', 'aria-hidden': 'true' })), 'Style change', 'new sounds'),
      li(h('span', { class: 'gwarr-qa-mark' }, h('i', { class: 'gwarr-qa-line', style: 'background:#ef4444' })), 'Red line', 'melody starts'),
      li(h('span', { class: 'gwarr-qa-mark' }, h('i', { class: 'gwarr-qa-line', style: 'background:#a855f7' })), 'Purple line', 'melody ends'),
      li(h('span', { class: 'gwarr-qa-mark' }, h('i', { class: 'fa-solid fa-plus', 'aria-hidden': 'true' })), 'Twist', 'a new tune'));
    if (!helpShow.on) { helpShow.on = 1; document.addEventListener('pointerdown', e => { const p = by('gwArrHelp'); if (p && !p.hidden && !e.target.closest?.('#gwArrHelp,#gwArrHelpBtn')) helpShow(false); }, true); }
    return h('div', { class: 'gwarr-helppop', id: 'gwArrHelp', role: 'dialog', 'aria-label': 'Song maker help', tabindex: '-1', hidden: '', onkeydown: e => { if (e.key === 'Escape') { e.stopPropagation(); helpShow(false, true); } } },
      h('div', { class: 'gwarr-helptop' }, h('b', { text: 'Song maker help' }), h('button', { type: 'button', class: 'gw7-btn gwarr-helpx', 'aria-label': 'Close help', title: 'Close', html: '<i class="fa-solid fa-xmark" aria-hidden="true"></i>', onclick: () => helpShow(false, true) })),
      h('div', { class: 'gwarr-helpgrid' },
        q('How do I start?', '', h('p', { text: 'Pick a genre, mood and theme: the sounds change at once. Then press Generate for a new song. Or click the DJ for a surprise song: a random melody, backing, bass and drums.' })),
        q('What can I make?', '', h('p', { text: `${GENRES.length} genres, ${MOODS.length} moods and ${THEMES.length} themes. Combine up to ${MAX_TAGS} of each with "+". The Melody box has ${MEL_LIB.length} ready melodies, sorted by mood and style.` })),
        q('What do the symbols mean?', 'gwarr-qa-wide', sym),
        q('How do I edit the song?', '', h('p', { text: 'Click a square: lighter, harder or off. Click an energy icon: the whole part gets wilder. "+" in Twist: a new tune. Stack up to 3 instruments on a row and pick its pattern. A phrase is 2 parts: under each one, copy it or add one after it. Hold a time and drag it to move a part.' })),
        q('Can I change it in Spark Studio?', '', h('p', { text: 'Yes. Click the instrument button on a row (like Lead Synth) and pick Spark Studio. Change the notes, then press Back to Song maker. The Tune switches to Mix (mine + generated).' })),
        q('How do I use it?', 'gwarr-qa-wide', h('p', { text: 'Save song to sprite puts it in this sprite\'s sounds: use it with a "play sound until done" block. Download saves a WAV file. Scratch takes songs up to 3 minutes.' }))));
  }
  function helpShow(open, back) {
    const b = by('gwArrHelpBtn'), p = by('gwArrHelp'), arr = by('gwArr'); if (!b || !p) return;
    if (open === undefined) open = p.hidden;
    p.hidden = !open; b.setAttribute('aria-expanded', String(open));
    if (open && arr) { const r = arr.getBoundingClientRect(), br = b.getBoundingClientRect(), tb = (b.closest('.gwarr-titlebox') || b).getBoundingClientRect();
      const left = Math.max(8, tb.left - r.left), top = br.bottom - r.top + 8; /* under the ?, inside the Song maker box */
      p.style.left = left + 'px'; p.style.top = top + 'px'; p.style.width = Math.max(240, Math.min(700, r.width - left - 12)) + 'px'; p.style.maxHeight = Math.max(160, r.height - top - 12) + 'px'; p.focus({ preventScroll: true }); }
    else if (back) b.focus();
  }
  /* playhead: one needle above the whole grid, moved with transform every frame from AudioContext time */
  function paintPlayhead(t) {
    const prog = by('gwArrProgress'), needle = by('gwArrNeedle'), grid = by('gwArrGrid'), total = songSeconds(), ps = partSeconds();
    if (prog) { prog.style.opacity = t < 0 ? '0' : '1'; prog.style.left = (Math.max(0, Math.min(1, t / total)) * 100) + '%'; }
    if (needle && grid) {
      if (t < 0 || !P.cols.length) { needle.style.opacity = '0'; needle.style.transform = 'translateX(0px)'; } // Claude (9 Dec): a hidden needle far to the right kept a slider after parts were removed
      else {
        const col = Math.min(S.parts - 1, Math.floor(t / ps)), frac = Math.max(0, Math.min(1, (t - col * ps) / ps)), cell = P.cols[col];
        if (cell) {
          const nx = cell.offsetLeft + frac * cell.offsetWidth;
          const nt = P.cols[0] ? P.cols[0].offsetTop : grid.offsetTop, ov = by('gwArrOverview');
          needle.style.opacity = '1'; needle.style.top = nt + 'px'; needle.style.height = (grid.offsetTop + grid.offsetHeight - nt) + 'px';
          needle.style.transform = `translateX(${nx.toFixed(1)}px)`; followNeedle(nx);
          if (prog && ov && ov.closest('#gwArrGrid')) prog.style.left = (nx - ov.offsetLeft - ov.clientLeft - 1).toFixed(1) + 'px';
        }
      }
    }
    const col = t < 0 ? -1 : Math.floor(t / ps);
    if (col !== P.col || t < 0) { P.col = col; P.cols.forEach((el, i) => el.classList.toggle('now', i === col)); }
    const meta = by('gwArrMeta'); const timeEl = meta?.lastElementChild; if (timeEl) timeEl.textContent = t < 0 ? fmt(total) : fmt(t) + ' / ' + fmt(total);
  }
  function refresh(full) { refreshTop(); renderGrid(); if (full) setStatus(''); }
  /* Claude (9 Dec, owner: "we can also choose not to choose a theme"): "No theme" is the first choice of the Theme box (it is not one
     of the 12 themes, so the counts and the "+" list leave it out); with No theme the header shows no theme chip. */
  { const top0 = refreshTop, tags0 = paintTags;
    const noTheme = () => { const sel = by('gwArrTheme'); if (sel && !sel.querySelector('option[value="' + NO_THEME + '"]')) sel.insertBefore(h('option', { value: NO_THEME, text: 'No theme' }), sel.firstChild); return sel; };
    refreshTop = function () { noTheme(); const r = top0.apply(this, arguments); const sel = noTheme(); if (sel) sel.value = THEME[S.theme] ? S.theme : NO_THEME;
      by('gwArrMeta')?.querySelectorAll('span').forEach(x => { if (!x.textContent.trim()) x.remove(); }); return r; };
    paintTags = function (k) { const r = tags0.apply(this, arguments); if (k === 'themes' && !THEME[S.theme]) { const o = by('gwArrTags-themes')?.querySelector('.gwarr-addtag option[value=""]'); if (o) o.textContent = `+ theme (0/${MAX_TAGS})`; } return r; }; }

  function diagnostics() {
    const g = by('gwArrGrid');
    const d = {
      mounted: !!by('gwArr') && !!by('gwSndPane-song')?.contains(by('gwArr')),
      sounds: Object.values(CATALOG).reduce((n, a) => n + a.length, 0),
      genres: GENRES.length, moods: MOODS.length, themes: THEMES.length,
      stems: STEMS.length, parts: S.parts,
      cells: g ? g.querySelectorAll('.gwarr-cell').length : 0,
      energyCells: g ? g.querySelectorAll('.gwarr-energy').length : 0,
      layerButtons: g ? g.querySelectorAll('.gwarr-layerbtn').length : 0,
      needle: !!by('gwArrNeedle'),
      chords: chordsOfPart(0).map(c => c.name),
      classicGeneratorKept: !!by('gwProceduralGeneratorCard'),
      pass: false
    };
    d.pass = d.mounted && d.sounds >= 30 && d.genres === 28 && d.moods === 16 && d.themes === 12 && d.cells === STEMS.length * S.parts && d.energyCells === S.parts && d.layerButtons === 5 && d.needle && d.classicGeneratorKept;
    return d;
  }
  function mount() {
    const mt = by('gwSongArrangerMount'); if (!mt || by('gwArr')) return !!by('gwArr');
    applyGenre({ setTempo: true }); generate(false); build(mt); return true;
  }
  /* 8 Nov (Claude): A3 - open a saved G-Warp song (its gwSong recipe) back in the Song maker, even after a Scratch round-trip. */
  function loadRecipe(r) { if (!r || typeof r !== 'object' || !r.grid) return false; try { pushSong(); } catch (e) {}
    ['genre','mood','theme','root','mode','bpm','tempo','parts','seed','prog','prog2','energy','grid','dyn','inst','motifs','bright','vol','sound','space','tune','genres','moods','themes','partMeta','styleSections','my','myMelody'].forEach(k => { if (r[k] !== undefined && r[k] !== null) S[k] = JSON.parse(JSON.stringify(r[k])); });
    S.groove = r.groove && typeof r.groove === 'object' && !Array.isArray(r.groove) ? JSON.parse(JSON.stringify(r.groove)) : null; // Claude (10 Dec): a song saved before plays its genre's own patterns, as before
    S.libMel = typeof r.libMel === 'string' && MEL_LIB.some(m => m.id === r.libMel) ? r.libMel : ''; if (!['mix', 'mixmine', 'mine'].includes(S.tune)) S.tune = 'mix'; if (!SPACE_SAY[S.space]) S.space = 'stereo'; // Claude (9 Dec)
    /* Claude (8 Dec): songs saved before 8 Dec kept no tune ideas (motifs: []), so their melody could not play after opening them
       again. Their tunes are made again from the song's own seed (the same way Generate made them); everything else stays as saved. */
    if (!(S.motifs && typeof S.motifs === 'object' && !Array.isArray(S.motifs) && S.motifs.A)) {
      const keep = {}; ['mode', 'modeOverride', 'prog', 'bright', 'energy', 'grid', 'prog2', 'dyn', 'alt', 'partMeta'].forEach(k => { keep[k] = S[k]; });
      try { generate(false); } catch (e) { console.warn('[Song maker] tunes of an old saved song', e); } const mot = S.motifs; Object.assign(S, keep); S.motifs = mot; }
    S.modeOverride = r.modeOverride === false ? false : true; S.sel = new Set(); // Claude (9 Dec): as saved (old recipes: on, as before)
    try { if (r.voice) VOICE()?.restore?.(r.voice); } catch (e) {}
    try { refresh(true); } catch (e) {} try { window.GW_SONG_LIVE?.resched?.(); } catch (e) {}
    setStatus('Loaded "' + (r.name || 'your song') + '" - edit it and press Save to sprite again.'); return true; }
  window.GW_SONG_ARRANGER = { surprise, grooveInfo, setGroove, grooves: GROOVES, melodyLib: () => MEL_LIB.map(m => ({ id: m.id, title: m.t, feel: MEL_FEELS[m.f], genre: m.gl, mode: m.mode, parts: m.p, mood: melMood(m), style: melStyle(m), group: melGroup(m) })), melodyMoods: MEL_MOODS, useLibMelody, loadRecipe, movePart, removeParts, addPart, duplicateParts, setMyPart: (layer, notes) => { S.my = S.my || {}; S.my[layer] = Array.isArray(notes) && notes.length ? notes : null; if (S.my[layer] && (!S.tune || S.tune === 'mix')) S.tune = 'mixmine'; /* Claude (8 Dec): your layer is in -> Mix + mine (the same sound) */ try { refresh(); } catch (e) {} try { window.GW_SONG_LIVE?.resched?.(); } catch (e) {} return S.my[layer]; }, myParts: () => S.my || {}, keyInfo: () => ({ root: S.root, scale: [...(S.modeOverride ? SCALES[S.mode] : moodTune()[0])], name: keyName(), bpm: S.bpm }), setMyLen: (layer, k) => { S.my = S.my || {}; S.my.len = { ...(S.my.len || {}), [layer]: Math.max(1, Math.min(8, k | 0 || 1)) }; }, drumAt: (dest, kind, t, vel, kit) => { try { drum(audio(), dest, kind, t, vel == null ? 0.9 : vel, kit || 'pop'); } catch (e) {} }, tapDrum: (kind, kit) => { try { const ctx = audio(); drum(ctx, ctx.destination, kind, ctx.currentTime + 0.01, 0.9, kit || 'pop'); } catch (e) {} }, state: S, generate, setStyle, melodyNotes, setMyMelody, play, stop, previewLayer, renderOffline, saveToSprite, diagnostics, catalog: CATALOG, genres: GENRES, moods: MOODS, themes: THEMES, maxLayers: MAX_LAYERS, twists, lengths: LENGTHS, lenSec: LEN_SEC, tempos: TEMPOS, snapBpm, tempoFor, refresh, partsFor, realEnergy, energyScore, shiftAt, altOn, sectionsFor, sectionAt, addTag, removeTag, maxTags: MAX_TAGS, mix: MIX, loudness, limit,
    /* Claude (8 Dec, owner): melody loop markers + "Place in Spark Studio" (read one layer, undo point, status line) */
    melodyLoop: () => ({ parts: melLoop(), seconds: melLoop() * partSeconds(), pos: [...Array(S.parts).keys()].map(melPos) }), layerNotes, toSpark, pushUndo: () => pushSong(), status: m => setStatus(m),
    /* Claude (11 Dec): the library in use, the online check (true when a newer one was added), the Song maker window */
    library: LIB, checkLibrary: libCheck, openWindow: openOwnWindow, sendToApp };

  /* ---------- LIBRARY (Claude, 11 Dec 2026, owner: "whenever we add new songs or melodies, both apps cache it and read it") ----------
     gw-song-library.js (shipped with the app) is the fallback. Started online, the app quietly fetches LIB_URL; a copy with a higher
     "version" is cached (localStorage) and its new melodies are used from then on, also offline. An update only ADDS melodies (new ids,
     on genres / moods / themes the app has) and their labels: nothing that shipped changes, so a song saved before plays the same
     notes, and a song made with a new melody opens in any app (its notes are in the song). Genres, moods, themes, sounds and patterns
     change with the app (they need code and every app must know them). A file that does not parse (it is read as data, never run), is
     not newer or has a bad melody is ignored. Automated test browsers (navigator.webdriver) skip the check at start. */
  function libParse(text) {
    try {
      const t = String(text || '').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'), a = /GW_SONG_LIBRARY\s*=\s*\{/.exec(t);
      const o = a && JSON.parse(t.slice(a.index + a[0].length - 1, t.lastIndexOf('}') + 1)), B = window.GW_SONG_LIBRARY || o || {};
      if (!o || !Number.isFinite(o.version) || !Array.isArray(o.melodies)) return null;
      const ids = k => new Set((B[k] || []).map(r => r[0])), g = ids('genres'), md = ids('moods'), th = ids('themes');
      return o.melodies.every(m => m && typeof m.id === 'string' && typeof m.t === 'string' && Number.isInteger(m.f) && g.has(m.g) && md.has(m.m) && th.has(m.th) && /^(major|minor)$/.test(m.mode)
        && Number.isInteger(m.p) && m.p > 0 && m.p <= 8 && (m.k === undefined || Number.isInteger(m.k)) && (m.tp === undefined || /^(slow|normal|fast)$/.test(m.tp)) && /^-?\d+,\d+,-?\d+( -?\d+,\d+,-?\d+)*$/.test(m.n)) ? o : null;
    } catch (e) { return null; }
  }
  function libAdd(L, o) { // adds the new melodies (a new id) and labels (a new name), returns them; nothing that is there changes
    const got = {}, id = e => (e && typeof e === 'object' ? e.id : e);
    ['melodies', 'melodyFeels', 'melodyMoods', 'melodyStyles', 'melodyGenreNames'].forEach(k => { const a = L[k], b = o[k]; if (!a || !b || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return;
      if (Array.isArray(a)) { const have = new Set(a.map(id)); got[k] = b.filter(e => (k === 'melodies' || typeof e === 'string') && !have.has(id(e)) && have.add(id(e))); a.push(...got[k]); }
      else got[k] = Object.fromEntries(Object.keys(b).filter(n => !(n in a) && typeof b[n] === 'string').map(n => [n, (a[n] = b[n])])); });
    L.version = Math.max(L.version, o.version); return got;
  }
  function songLibrary() { let c = null; try { c = libParse(localStorage.getItem(LIB_KEY)); } catch (e) {}
    const L = window.GW_SONG_LIBRARY || c; if (L && c && L !== c && c.version > L.version) libAdd(L, c); return L; }
  function libCheck() { // -> true when a newer library was found: cached, and its new melodies are in the Melody box (and Surprise me)
    if (navigator.onLine === false || typeof fetch !== 'function') return Promise.resolve(false);
    const ac = typeof AbortController === 'function' ? new AbortController() : null; setTimeout(() => ac?.abort(), 20000);
    return fetch(LIB_URL, { cache: 'no-store', signal: ac?.signal }).then(r => (r.ok ? r.text() : '')).then(t => { const o = libParse(t);
      if (!o || !(o.version > LIB.version)) return false;
      try { localStorage.setItem(LIB_KEY, t); } catch (e) {}
      libAdd(LIB, o); const sel = by('gwArrLib');
      if (sel) { sel.replaceChildren(...libOpts()); sel.closest('label')?.setAttribute('title', libTitle()); try { refreshTop(); } catch (e) {} }
      return true; }).catch(() => false);
  }
  { const go = () => setTimeout(() => { if (!navigator.webdriver) libCheck(); }, 2500);
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); }

  /* ---------- OWN WINDOW (Claude, 11 Dec 2026, owner: "a separate version, like an extension outside of it") ----------
     songmaker.html runs this Song maker on its own (a desktop window, or a page of the website). Its "Save to sprite" sends the song
     to the open app, which adds it with its own HOST.addSound - the same as "Save to sprite" there. Messages go through the desktop
     bridge (window.gwApp.songRelay) when there is one, else a BroadcastChannel + postMessage (the window we opened / that opened us).
     The "Open in its own window" button shows only where a window can open (desktop bridge, or the website). */
  const LINK = { id: Math.random().toString(36).slice(2), fns: [], seen: new Set(), win: null, bc: null, at: Date.now(), opened: 0, on: false };
  const mid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  function linkSend(m) { m = { zw: 'song', mid: mid(), from: LINK.id, ...m };
    try { if (window.gwApp?.songRelay?.send) return void window.gwApp.songRelay.send(m); } catch (e) {}
    try { (LINK.bc = LINK.bc || new BroadcastChannel('zapwarp-song')).postMessage(m); } catch (e) {}
    const at = /^https?:$/.test(location.protocol) ? location.origin : '*'; // on the website: only to this site
    [window.opener, LINK.win].forEach(w => { try { if (w && w !== window && !w.closed) w.postMessage(m, at); } catch (e) {} });
  }
  function linkOn(fn) {
    if (!LINK.on) { LINK.on = true;
      const got = m => { if (!m || m.zw !== 'song' || m.from === LINK.id || (m.to && m.to !== LINK.id) || LINK.seen.has(m.mid)) return; LINK.seen.add(m.mid); LINK.fns.slice().forEach(f => { try { f(m); } catch (e) {} }); };
      try { window.gwApp?.songRelay?.on?.(got); } catch (e) {}
      try { (LINK.bc = LINK.bc || new BroadcastChannel('zapwarp-song')).addEventListener('message', e => got(e.data)); } catch (e) {}
      window.addEventListener('message', e => { if (!/^https?:$/.test(location.protocol) || e.origin === location.origin) got(e.data); }); }
    LINK.fns.push(fn); return () => { LINK.fns = LINK.fns.filter(f => f !== fn); };
  }
  const waitFor = (fn, ms) => new Promise(res => { const off = linkOn(m => { const v = fn(m); if (v) { off(); res(v); } }); setTimeout(() => { off(); res(null); }, ms); });
  const b64 = d => { const u = new Uint8Array(d.buffer, d.byteOffset, d.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Float32Array(u.buffer); };
  async function sendToApp(name, buf, meta) { // the window: the song (sound + recipe) to the app used last; resolves like addSound
    const R = window.GW_SONG_RECIPE, I = window.GW_SONG_IDENTITY; meta = JSON.parse(JSON.stringify(meta || {}));
    try { if (R?.makeRecipe && !meta.gwSong) { const rec = R.makeRecipe(S, R.audioPrint(buf), { name, nameAtSave: name, app: 'ZapWarp Song maker window' }); if (I?.songKey) rec.contentKey = I.songKey(S); meta.gwSong = rec; meta.gwAudio = rec.audio; } } catch (e) {}
    const apps = [], off = linkOn(m => { if (m.t === 'pong') apps.push(m); }); linkSend({ t: 'ping' }); await new Promise(r => setTimeout(r, 600)); off();
    if (!apps.length) return { error: 'ZapWarp is not open. Open ZapWarp (in this browser or the desktop app), then press Save to sprite again - or use Download.' };
    const id = mid(), to = apps.sort((a, b) => b.at - a.at)[0].from, got = waitFor(m => m.t === 'added' && m.re === id && m, 30000);
    linkSend({ t: 'add', mid: id, to, name, meta, rate: buf.sampleRate, pcm: [...Array(Math.min(2, buf.numberOfChannels)).keys()].map(c => b64(buf.getChannelData(c))) });
    const r = await got; return r?.name ? { name: r.name } : { error: r?.error || 'ZapWarp did not answer - try again.' };
  }
  function hello() { waitFor(m => m.t === 'load' && m.rec, 4000).then(rec => { if (rec) loadRecipe(rec); }); linkSend({ t: 'hello' }); }
  const ownWin = () => !HOST.standalone && !!(window.gwApp?.openSongMaker || /^https?:$/.test(location.protocol));
  function openOwnWindow() { stop(true); stopPreview(); LINK.opened = Date.now();
    if (window.gwApp?.openSongMaker) return void window.gwApp.openSongMaker();
    LINK.win = window.open(new URL('songmaker.html', location.href).href, 'zapwarp-song-maker', 'popup,width=1280,height=840');
    if (!LINK.win) setStatus('The browser blocked the new window - allow pop-ups for this site, then try again.');
  }
  function ownWinBtn() { return ownWin() ? h('button', { type: 'button', class: 'gwarr-helpbtn gwarr-winbtn', id: 'gwArrOwnWin', title: 'Open the Song maker in its own window. A song you save there comes into this project.', 'aria-label': 'Open the Song maker in its own window', html: '<i class="fa-solid fa-up-right-from-square" aria-hidden="true"></i>', onclick: openOwnWindow }) : null; }
  if (!HOST.standalone) { // the app: answer the window - who is here, the song to start from, a song to add
    const seen = () => { LINK.at = Date.now(); }; window.addEventListener('focus', seen); document.addEventListener('pointerdown', seen, true);
    linkOn(async m => {
      if (m.t === 'ping') return linkSend({ t: 'pong', to: m.from, at: document.hasFocus() ? Date.now() : LINK.at });
      if (m.t === 'hello' && Date.now() - LINK.opened < 60000) { LINK.opened = 0; return linkSend({ t: 'load', to: m.from, rec: JSON.parse(JSON.stringify(S)) }); }
      if (m.t !== 'add' || !Array.isArray(m.pcm) || !m.pcm.length) return; let a = null;
      try { const ch = m.pcm.map(unb64), buf = new AudioBuffer({ numberOfChannels: ch.length, length: ch[0].length, sampleRate: m.rate }); ch.forEach((d, c) => buf.copyToChannel(d, c));
        a = await HOST.addSound?.(String(m.name || 'Song'), buf, m.meta || {}); if (a?.gwSong && a.name) a.gwSong.name = a.gwSong.nameAtSave = a.name;
        if (a) try { HOST.toast?.('Song saved to sprite sounds'); } catch (e) {}
      } catch (e) { console.warn('[Song maker] a song from the Song maker window', e); }
      linkSend({ t: 'added', to: m.from, re: m.mid, name: a?.name || '', error: a ? '' : 'Select a sprite in ZapWarp first.' });
    });
  }
  window.GW_RUN_V1570_SONG_MAKER_TEST = diagnostics;
  const tryMount = () => { if (!mount()) setTimeout(tryMount, 300); else if (HOST.standalone) hello(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(tryMount, 50), { once: true }); else setTimeout(tryMount, 50);
  HOST.onStop?.(() => { stop(true); stopPreview(); });
})();
