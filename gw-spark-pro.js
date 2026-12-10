/* gw-spark-pro.js - Spark Studio, the "pro" layer (Claude, 9 Dec 2026).
   Owner: "Spark Studio is already very advanced and very beautiful. Add some extra stuff to explain things, or a more professional
   style, kind of like FL Studio. Make it even better. Figure out what is useful and what is not."
   What it adds (FL Studio was the model; G-Warp keeps its own look - Spark Studio is red, the Song maker purple):
   - "What is this?": point at ANY control (Simple or Advanced) and the bar in the Spark Studio header says what it does, like FL's
     hint bar. The "?" button there turns it off / on.
   - Velocity: every note can be played softer or harder. A velocity lane under the piano roll: drag the bars (picked notes only,
     if you picked some). Softer notes are drawn paler. 1 = exactly as loud as before, so old music sounds the same.
   - Snap + Quantize (Q): where new / moved notes may start (1/16 ... a bar); Quantize puts the picked notes (or the track) on it.
   - Ghost notes (G): the other tracks' notes faintly behind the piano roll, so a bass fits the melody.
   - Mixer (F9): big faders with live level meters, pan, echo, mute / solo for every track, the voice and a master fader.
   - Pattern tools: "Double" makes the pattern twice as long (every track copied into the new half); right-click a track:
     copy / paste its pattern into another track, or clear it.
   - Position display (bar : beat : step) and a "Keys" list of every keyboard shortcut.
   Safe: nothing here changes Spark Studio's data or the "Use in Song maker" path (velocity stays in Spark Studio and its
   "Save as a sound"); the mixer meters only run while the mixer shows; every hook is wrapped so a problem here can't stop the
   studio. Kill switch: localStorage['gwarp-off-sparkpro'] = '1'. API: window.GW_SPARK_PRO. */
(function () {
  'use strict';
  try { if (localStorage.getItem('gwarp-off-sparkpro') === '1') return; } catch (e) {}
  if (window.GW_SPARK_PRO) return;
  var by = function (id) { return document.getElementById(id); };
  var S3 = function () { return window.GW_SPARK3; };
  var PK = 'gw-spark-pro', pref = { snap: 1, ghost: true, hints: true };
  try { var o = JSON.parse(localStorage.getItem(PK) || 'null'); if (o) { pref.snap = [1, 2, 4, 8, 16].indexOf(+o.snap) >= 0 ? +o.snap : 1; pref.ghost = o.ghost !== false; pref.hints = o.hints !== false; } } catch (e) {}
  function savePref() { try { localStorage.setItem(PK, JSON.stringify(pref)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var CSS = '#gwSpark3{--acc:#ef4444}'
    + '#gwSpark3 button[aria-pressed=true]{background:#3b1220;border-color:#ef4444;color:#fff}'
    + '#gwSpark3 button.use{background:#7c3aed;border-color:#8b5cf6}'          /* sends to the Song maker: the Song maker's purple */
    + '#gwSparkHost .gwsh-mode button[aria-pressed="true"]{background:linear-gradient(135deg,#ef4444,#b91c1c);box-shadow:0 0 14px rgba(239,68,68,.45)}'
    + '#gwSpark3 .sp3-top,#gwSpark3 .sp3-bar{background:linear-gradient(180deg,#1b1a31,#141427)}#gwSpark3 .sp3-grp{box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}'
    + '#gwSpark3 .sp3-lcd{font:700 12px ui-monospace,SFMono-Regular,Consolas,monospace;color:#fca5a5;background:#0a0a14;border:1px solid #3b1220;border-radius:6px;padding:2px 7px;min-width:58px;text-align:center;letter-spacing:.04em;box-shadow:inset 0 0 8px rgba(239,68,68,.15)}'
    + '#gwSpark3 .sp3-velrow{display:grid;grid-template-columns:214px minmax(0,1fr);grid-template-rows:minmax(0,1fr);border-top:1px solid var(--line);height:34px;flex:none;overflow:hidden}'
    + '#gwSparkHost.gwsp-hints #gwSpark3 .sp3-whohelp{display:none}'      /* 9 Dec: that help line is in the "What is this?" bar now (point at the keyboard) */
    + '#gwSpark3 :is(#sp3Quant,#sp3Ghost,#sp3Double,#sp3KeysBtn,#sp3MixBtn){padding-left:7px;padding-right:7px}'
    + '#gwSpark3 .sp3-vellab{background:var(--panel);border-right:1px solid var(--line);padding:0 10px;font-size:11px;color:var(--sub);display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap}#gwSpark3 .sp3-vellab b{color:var(--txt);font-size:12px}'
    + '#gwSpark3 canvas.sp3-vel{display:block;width:100%;height:100%;min-height:0;cursor:ns-resize;touch-action:none}'
    + '#gwSndPane-instruments #gwSparkHost #gwSpark3 .sp3-edwrap{min-height:116px}#gwSndPane-instruments.gwfit-c #gwSparkHost #gwSpark3 .sp3-edwrap{min-height:102px}#gwSndPane-instruments.gwfit-t #gwSparkHost #gwSpark3 .sp3-edwrap{min-height:92px}'
    + '#gwSndPane-instruments.gwfit-c #gwSparkHost #gwSpark3 .sp3-velrow{height:28px}#gwSndPane-instruments.gwfit-t #gwSparkHost #gwSpark3 .sp3-velrow{height:18px}#gwSndPane-instruments.gwfit-t #gwSparkHost:has(#sp3Link:not([hidden])) #gwSpark3 .sp3-velrow{display:none}#gwSndPane-instruments.gwfit-t #gwSpark3 :is(.sp3-lcd,#sp3SnapLbl,#sp3Snap,#sp3Quant,#sp3Ghost,#sp3Double,#sp3MixBtn,#sp3KeysBtn){display:none}'
    + '#gwSpark3 #sp3ProBtn{display:none}#gwSndPane-instruments.gwfit-t #gwSpark3 #sp3ProBtn{display:inline-flex}'     /* the smallest window: one "Pro tools" button holds them */
    + '#gwSpark3 .sp3-pop .pro{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#gwSpark3 .sp3-pop .pro button{min-height:26px}'
    + '#gwSndPane-instruments.gwfit-t #gwSpark3 .sp3-vellab{font-size:0}#gwSndPane-instruments.gwfit-t #gwSpark3 .sp3-vellab b{font-size:11px}'

    + '#gwSpark3 .sp3-mixer{display:flex;gap:6px;padding:6px 10px;background:linear-gradient(180deg,#151528,#0e0e1c);border-bottom:1px solid var(--line);overflow-x:auto;overflow-y:hidden;box-sizing:border-box}'
    + '#gwSpark3 .sp3-mixer[hidden],#gwSpark3 .sp3-body[hidden]{display:none!important}#gwSpark3 button.go[aria-pressed=true]{background:#16a34a;border-color:#4ade80}'
    + '#gwSpark3 .sp3-mx{flex:1 0 88px;max-width:124px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 4px 6px;border:1px solid #26264a;border-top:3px solid var(--c);border-radius:10px;background:linear-gradient(180deg,#1a1a30,#141426);min-height:0}'
    + '#gwSpark3 .sp3-mx.master{flex-basis:96px;border-color:#5b2130;border-top-color:#ef4444;background:linear-gradient(180deg,#231425,#161224)}'
    + '#gwSpark3 .sp3-mx b{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:80px;display:flex;gap:5px;align-items:center}#gwSpark3 .sp3-mx b i{color:var(--c)}'
    + '#gwSpark3 .sp3-mx>*{flex:none}#gwSpark3 .sp3-mx .fz{flex:1 1 auto;min-height:30px;display:flex;gap:7px;align-items:stretch;justify-content:center}'
    + '#gwSpark3 .sp3-mx canvas{width:12px;height:100%;border-radius:3px;background:#0a0a14;display:block}'
    + '#gwSpark3 .sp3-mx input.fader{writing-mode:vertical-lr;direction:rtl;width:22px;height:100%;margin:0;accent-color:var(--c);cursor:ns-resize}'
    + '#gwSpark3 .sp3-mx .val{font:700 10.5px ui-monospace,Consolas,monospace;color:var(--sub)}'
    + '#gwSpark3 .sp3-mx .kn{display:flex;align-items:center;gap:3px;font-size:10px;color:var(--sub)}#gwSpark3 .sp3-mx .kn input{width:54px;accent-color:var(--c)}'
    + '#gwSpark3 .sp3-mx .ms{display:flex;gap:3px}#gwSpark3 .sp3-mx .ms button{min-height:20px;padding:0 7px;font-size:11px;font-weight:800}'
    + '#gwSpark3 .sp3-mx .ms button.m[aria-pressed=true]{background:#7f1d1d;border-color:#ef4444}#gwSpark3 .sp3-mx .ms button.s[aria-pressed=true]{background:#713f12;border-color:#facc15}'
    + '#gwSpark3 .sp3-pop{position:absolute;z-index:50;min-width:250px;max-width:340px;background:#17172a;border:1px solid #3b1220;border-radius:10px;box-shadow:0 12px 30px #000a;padding:8px 10px;font-size:12px}'
    + '#gwSpark3 .sp3-pop h4{margin:0 0 6px;font-size:12.5px;color:#fca5a5}#gwSpark3 .sp3-pop table{border-collapse:collapse;width:100%}#gwSpark3 .sp3-pop td{padding:2px 4px;vertical-align:top}#gwSpark3 .sp3-pop td:first-child{white-space:nowrap;color:#fff;font-weight:700}'
    + '#gwSpark3 .sp3-pop kbd{font:600 11px ui-monospace,monospace;background:#0a0a14;border:1px solid #33334f;border-radius:4px;padding:0 4px}'
    + '#gwSpark3 .sp3-menu{position:fixed;z-index:100002;background:#17172a;border:1px solid #33334f;border-radius:10px;box-shadow:0 12px 30px #000a;padding:4px;display:flex;flex-direction:column;min-width:210px}'
    + '#gwSpark3 .sp3-menu button{justify-content:flex-start;border:0;background:none;text-align:left;padding:6px 10px;display:flex;gap:8px;align-items:center}#gwSpark3 .sp3-menu button:hover,#gwSpark3 .sp3-menu button:focus-visible{background:#2a1424}'
    + '#gwSparkHost .gwsh-head{position:relative}'
    + '#gwspHint{position:absolute;display:flex;align-items:center;gap:8px;padding:0 12px;box-sizing:border-box;border-radius:10px;background:linear-gradient(90deg,#1d1226,#16142a);border:1px solid #5b2130;color:#e7e7f5;font:12.5px/1.3 system-ui,sans-serif;pointer-events:none;overflow:hidden;white-space:nowrap;z-index:3}'
    + '#gwspHint[hidden]{display:none}#gwspHint i{color:#f87171}#gwspHint b{color:#fff;flex:none}#gwspHint span{overflow:hidden;color:#cfcfe6;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;font-size:12px}'
    + '#gwSparkHost .gwsh-help{font:800 13px system-ui,sans-serif;width:30px;height:30px;border-radius:50%;border:1px solid #3b3b60;background:#15152a;color:#cfcfe6;cursor:pointer;flex:none}'
    + '#gwSparkHost .gwsh-help[aria-pressed="true"]{border-color:#ef4444;color:#fff;background:#3b1220}#gwSparkHost .gwsh-help:focus-visible{outline:2px solid #4ade80;outline-offset:2px}';

  /* ---------- "What is this?" - one line per control ---------- */
  var HELP = [
    ['#gwspHelp', 'What is this?', 'Point at any button and this bar tells you what it does. Click to turn the explanations off or on.'],
    ['.gwsh-mode [data-m="simple"]', 'Simple', 'Tap squares to make music - quick and easy.'],
    ['.gwsh-mode [data-m="advanced"]', 'Advanced', 'Tracks, a piano roll and a mixer, like a real music studio.'],
    ['.gwsh-parts button', 'Part', 'Pick the part you make: melody, backing, bass, drums, fills or voice. A dot means it has notes.'],
    ['#sp3Play', 'Play (Space)', 'Plays every track from the play line.'],
    ['#sp3Stop', 'Stop', 'Stops the music.'],
    ['#sp3Loop', 'Loop', 'When on, the music starts again at the end, again and again.'],
    ['#sp3Metro', 'Metronome', 'A click on every beat, to help you keep time.'],
    ['#sp3Lcd', 'Position', 'Where the play line is: bar : beat : step.'],
    ['#sp3Bars', 'Length', 'How many bars your pattern has. 2 bars = 1 part in the Song maker.'],
    ['#sp3Bpm', 'Speed (BPM)', 'Beats per minute: higher = faster. Empty = the Song maker\'s speed.'],
    ['#sp3Swing', 'Swing', 'Every second small note comes a little later, for a bouncy groove.'],
    ['[data-tool="select"]', 'Select tool (S)', 'Drag a box around notes to pick them; then drag them, use the arrow keys, Delete, Ctrl+C / Ctrl+V.'],
    ['[data-tool="draw"]', 'Draw tool (D)', 'Click = a note, drag = many notes, drag a note = move it, drag its right edge = longer. The right button removes notes.'],
    ['[data-tool="paint"]', 'Paint tool (P)', 'Drag along a row to paint many notes.'],
    ['[data-tool="erase"]', 'Erase tool (E)', 'Drag over notes to remove them.'],
    ['#sp3Len', 'Note length', 'How long a new note is: 1/16 is very short, 1 bar is very long.'],
    ['#sp3Snap', 'Snap', 'Where new and moved notes may start: every 1/16, every 1/8, every beat... A bigger snap keeps notes on time.'],
    ['#sp3Quant', 'Quantize (Q)', 'Puts the picked notes (or the whole track) right on the Snap grid, so they are exactly on time.'],
    ['#sp3Scale', 'Scale only', 'Shows only the notes of the song\'s key, so every note you draw fits.'],
    ['#sp3Ghost', 'Ghost notes (G)', 'Shows the other tracks\' notes faintly behind the piano roll, so your parts fit together.'],
    ['#sp3OctDn', 'Octave down', 'The picked notes (or the whole track) go 12 steps lower.'],
    ['#sp3SemiDn', 'One step down', 'The picked notes (or the whole track) go one key lower.'],
    ['#sp3SemiUp', 'One step up', 'The picked notes (or the whole track) go one key higher.'],
    ['#sp3OctUp', 'Octave up', 'The picked notes (or the whole track) go 12 steps higher.'],
    ['#sp3Fill', 'Repeat bars 1-2', 'Copies the first 2 bars of this track into all the other bars.'],
    ['#sp3Double', 'Double', 'Makes the pattern twice as long and copies every track into the new half.'],
    ['#sp3Undo', 'Undo (Ctrl+Z)', 'Takes back your last change.'],
    ['#sp3Redo', 'Redo (Ctrl+Y)', 'Puts back what Undo took away.'],
    ['#sp3ZoomOut', 'Zoom out', 'See more bars at once.'],
    ['#sp3ZoomIn', 'Zoom in', 'Bigger squares: easier to click.'],
    ['#sp3From', 'From Song maker', 'Loads the Song maker\'s parts into the tracks so you can change them.'],
    ['#sp3Last', 'Last session', 'Brings back the music you made the last time ZapWarp was open.'],
    ['#sp3Bounce', 'Save as a sound', 'Plays the whole mix once and saves it as a sound of this sprite.'],
    ['#sp3UseAll', 'Use all in Song maker', 'Every track with notes goes into the Song maker. Empty tracks stay the Song maker\'s own.'],
    ['#sp3MixBtn', 'Mixer (F9)', 'Big faders with level meters, pan and echo for every track - like a real mixing desk.'],
    ['#sp3KeysBtn', 'Keys', 'Every keyboard shortcut of Spark Studio.'],
    ['#sp3ProBtn', 'Pro tools', 'Snap, Quantize, Ghost notes, Double, the Mixer and the keyboard shortcuts - in one small box.'],
    ['#sp3ProPop', 'Pro tools', 'Snap, Quantize, Ghost notes, Double, the Mixer and the keyboard shortcuts.'],
    ['.sp3-head [data-m]', 'Mute', 'Silences this track. Click again to hear it.'],
    ['.sp3-head [data-s]', 'Solo', 'Only this track plays (and other solo tracks).'],
    ['.sp3-head [data-v]', 'Volume', 'How loud this track is.'],
    ['.sp3-head [data-use]', 'Use in Song maker', 'Sends this track to the Song maker.'],
    ['.sp3-head select[data-kit]', 'Drum kit', 'Which drum sounds the drums play with.'],
    ['.sp3-head select', 'Instrument', 'The sound this track plays with.'],
    ['.sp3-head', 'Track', 'Click to edit this track in the piano roll. Right-click: copy, paste or clear its pattern.'],
    ['canvas.sp3-lane', 'Track overview', 'Every note of this track at a glance. Click to edit it.'],
    ['#sp3Ruler', 'Ruler', 'Click to put the play line there: Play starts from it.'],
    ['#sp3Kb', 'Keyboard', 'Click a key to hear that note. The song\'s key is shaded.'],
    ['#sp3Ed', 'Piano roll', 'Each row is a note (high at the top), each column a moment. Lighter rows are in the song\'s key.'],
    ['#sp3Vel', 'Velocity', 'How hard each note is played: drag a bar up = louder, down = softer.'],
    ['[data-pan]', 'Pan', 'Left or right speaker.'],
    ['[data-echo]', 'Echo', 'How much echo this track gets.'],
    ['[data-clear]', 'Clear', 'Removes every note of this track. Undo brings it back.'],
    ['#sp3Rec', 'Record', 'Record your voice with the microphone; it plays along with the tracks.'],
    ['#sp3VSave', 'Save the voice', 'Saves the recording as a sound of this sprite.'],
    ['#sp3VVol', 'Voice volume', 'How loud your recorded voice is.'],
    ['#sp3VM', 'Mute the voice', 'Silences the voice track.'],
    ['#sp3VS', 'Solo the voice', 'Only the voice plays.'],
    ['.sp3-mx input.fader', 'Fader', 'Drag up = louder, down = softer.'],
    ['.sp3-mx canvas', 'Level meter', 'How loud this track plays right now. Red at the top = too loud.'],
    ['.sp3-mx input.mpan', 'Pan', 'Left or right speaker.'],
    ['.sp3-mx input.mecho', 'Echo', 'How much echo this track gets.'],
    ['.sp3-mx.master', 'Master', 'The volume of the whole mix.'],
    ['[data-link="back"]', 'Back to Song maker', 'Sends your changes back into the Song maker and goes there.'],
    ['#sp3Link', 'Song maker layer', 'This layer came from the Song maker: change it here, then press Back to Song maker.'],
    ['#gwspAll [data-x="all"]', 'Play them all', 'Plays every part together.'],
    ['#gwspAll [data-x="stop"]', 'Stop', 'Stops the music.'],
    ['#gwspAll [data-x="use"]', 'Use all in Song maker', 'Every part with notes goes into the Song maker.'],
    ['.gwcm-cell', 'Square', 'Tap to turn a note on or off. Higher rows = higher notes, further right = later.'],
    ['.gwsp-inst select', 'Instrument', 'The sound this part plays with.']
  ];
  var hint = null, head = null;
  function hintFor(t, host) {
    for (var a = t; a && a !== host && a.nodeType === 1; a = a.parentElement) {
      for (var i = 0; i < HELP.length; i++) { try { if (a.matches(HELP[i][0])) return { n: HELP[i][1], t: HELP[i][2] }; } catch (e) {} }
      var ti = a.getAttribute('title'); if (ti && /^(BUTTON|SELECT|INPUT|CANVAS|LABEL|A)$/.test(a.tagName)) return { n: a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 30) || 'This', t: ti };
    }
    return null;
  }
  function showHint(h) {
    if (!hint || !head) return;
    if (!h || !pref.hints) { hint.hidden = true; return; }
    /* the widest empty stretch of the header (the help line there is hidden in a small window) - nothing gets covered */
    var hb = head.getBoundingClientRect(), xs = [], gap = [0, 0];
    [].forEach.call(head.children, function (c) { if (c === hint) return; var r = c.getBoundingClientRect(); if (r.width && r.height) xs.push([r.left - hb.left, r.right - hb.left]); });
    xs.sort(function (a, b) { return a[0] - b[0]; }); var x0 = 4;
    xs.concat([[hb.width - 4, hb.width]]).forEach(function (r) { if (r[0] - x0 > gap[1] - gap[0]) gap = [x0, r[0]]; x0 = Math.max(x0, r[1]); });
    var L = gap[0] + 6, Rr = hb.width - gap[1] + 6;
    if (gap[1] - gap[0] < 200) { L = 6; Rr = 6; }
    hint.style.left = L + 'px'; hint.style.right = Rr + 'px'; hint.style.top = '5px'; hint.style.bottom = '5px';
    hint.innerHTML = '<i class="fa-solid fa-circle-info" aria-hidden="true"></i><b>' + esc(h.n) + '</b><span>' + esc(h.t) + '</span>';
    hint.title = h.n + ': ' + h.t; hint.hidden = false;
  }
  function hostSetup() {
    var host = by('gwSparkHost'); head = host && host.querySelector('.gwsh-head'); if (!head || by('gwspHint')) return !!head;
    hint = document.createElement('div'); hint.id = 'gwspHint'; hint.hidden = true; hint.setAttribute('aria-hidden', 'true'); head.appendChild(hint);
    var b = document.createElement('button'); b.type = 'button'; b.id = 'gwspHelp'; b.className = 'gwsh-help'; b.textContent = '?';
    b.setAttribute('aria-pressed', String(pref.hints)); b.setAttribute('aria-label', 'What is this? Explanations on or off'); b.title = 'What is this? Point at any button to see what it does (click to turn it off / on)';
    host.classList.toggle('gwsp-hints', pref.hints);
    b.addEventListener('click', function () { pref.hints = !pref.hints; savePref(); host.classList.toggle('gwsp-hints', pref.hints); b.setAttribute('aria-pressed', String(pref.hints)); showHint(pref.hints ? { n: 'What is this?', t: 'Point at any button and this bar tells you what it does.' } : null); });
    (head.querySelector('.gwsh-mode') || head).after(b);
    host.addEventListener('pointerover', function (e) { showHint(hintFor(e.target, host)); });
    host.addEventListener('focusin', function (e) { showHint(hintFor(e.target, host)); });
    host.addEventListener('pointerleave', function () { showHint(null); });
    return true;
  }

  /* ---------- Advanced: the extra controls ---------- */
  function st() { return S3() && S3().state; }
  function say(m) { try { S3().say ? S3().say(m) : (by('sp3Status').textContent = m); } catch (e) {} }
  function steps() { var s = st(); return s ? s.bars * 16 : 32; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function picked() { var s = st(), N = s.T[s.sel].notes; return s.pick.size ? N.filter(function (x) { return s.pick.has(x); }) : N; }
  function push() { try { S3().push(); } catch (e) {} }
  function redraw() { try { S3().draw(); } catch (e) {} }
  function quantize() {
    var s = st(), t = S3().tracks.filter(function (x) { return x.id === s.sel; })[0], L = picked(), q = s.snap || 1;
    if (!L.length) return say('Draw some notes first.');
    if (q <= 1) return say('The notes are already on the 1/16 grid. Pick a bigger Snap (like 1/8 or Beat), then Quantize lines them up on it.');
    var moved = L.filter(function (x) { var len = t.drum ? 1 : x.l, ns = Math.max(0, Math.min(steps() - len, Math.round(x.s / q) * q)); return ns !== x.s; });
    if (!moved.length) return say('Every note is already on the ' + SNAPS[q] + ' grid.');
    push(); moved.forEach(function (x) { var len = t.drum ? 1 : x.l; x.s = Math.max(0, Math.min(steps() - len, Math.round(x.s / q) * q)); });
    if (t.drum) { var seen = {}; s.T[s.sel].notes = s.T[s.sel].notes.filter(function (x) { var k = x.s + ':' + x.k; if (seen[k]) return false; seen[k] = 1; return true; }); }
    redraw(); say('Quantized ' + moved.length + ' note' + (moved.length > 1 ? 's' : '') + ' to ' + SNAPS[q] + '.');
  }
  function double() {
    var s = st(); if (s.bars >= 16) return say('The pattern is already 16 bars long - the longest it can be.');
    var n = steps(), any = false; push();
    S3().tracks.forEach(function (t) { var N = s.T[t.id].notes, add = N.filter(function (x) { return x.s < n; }).map(function (x) { var c = {}; for (var k in x) c[k] = x[k]; c.s = x.s + n; return c; }); if (add.length) any = true; s.T[t.id].notes = N.concat(add); });
    s.bars *= 2; try { S3().syncUI(); } catch (e) {} redraw(); say('The pattern is ' + s.bars + ' bars long now' + (any ? ', every track copied into the new half.' : '.'));
  }
  var SNAPS = { 1: '1/16', 2: '1/8', 4: 'beat', 8: 'half bar', 16: 'bar' }, SHORT = { 1: '1/16', 2: '1/8', 4: 'Beat', 8: '1/2 bar', 16: 'Bar' };
  function addControls(R) {
    if (R.dataset.gwPro) return; R.dataset.gwPro = '1';
    var s = st(); if (s) { s.snap = pref.snap; s.ghost = pref.ghost; }
    var met = by('sp3Metro'); if (met) met.after(el('<span class="sp3-lcd" id="sp3Lcd" title="Position: bar : beat : step">1:1:1</span>'));
    var len = by('sp3Len');
    if (len) {
      var lb = el('<span class="sp3-lbl" id="sp3SnapLbl">Snap</span>'), sn = el('<select id="sp3Snap" title="Snap: where new and moved notes may start" aria-label="Snap">' + [1, 2, 4, 8, 16].map(function (v) { return '<option value="' + v + '"' + (v === pref.snap ? ' selected' : '') + '>' + SHORT[v] + '</option>'; }).join('') + '</select>');
      var qb = el('<button type="button" id="sp3Quant" title="Quantize (Q): put the notes on the Snap grid" aria-label="Quantize"><i class="fa-solid fa-magnet"></i></button>');
      len.after(lb); lb.after(sn); sn.after(qb);
      sn.addEventListener('change', function () { pref.snap = +sn.value; savePref(); var x = st(); if (x) x.snap = pref.snap; say('Snap: notes start on every ' + SNAPS[pref.snap] + '.'); });
      qb.addEventListener('click', quantize);
    }
    var len2 = by('sp3Quant'); if (len2) { var pb = el('<button type="button" id="sp3ProBtn" aria-expanded="false" aria-label="Pro tools" title="Pro tools: snap, quantize, ghost notes, double, mixer, keys"><i class="fa-solid fa-ellipsis"></i></button>'); len2.after(pb); pb.addEventListener('click', function (e) { e.stopPropagation(); proPop(pb); }); }
    var sc = by('sp3Scale'); if (sc) { var gb = el('<button type="button" id="sp3Ghost" aria-pressed="' + pref.ghost + '" aria-label="Ghost notes" title="Ghost notes (G): the other tracks faintly behind the piano roll"><i class="fa-solid fa-ghost"></i></button>'); sc.after(gb); gb.addEventListener('click', toggleGhost); }
    var fill = by('sp3Fill'); if (fill) { var db = el('<button type="button" id="sp3Double" aria-label="Double the pattern" title="Double: twice as long, every track copied into the new half"><i class="fa-solid fa-angles-right"></i></button>'); fill.after(db); db.addEventListener('click', double); }
    var from = by('sp3From');      /* two small buttons in the top row (the tool bar keeps its rows; the hint bar names them) */
    if (from) {
      var mb = el('<button type="button" id="sp3MixBtn" aria-pressed="false" aria-label="Mixer" title="Mixer (F9): faders, level meters, pan and echo"><i class="fa-solid fa-sliders"></i></button>');
      var kb = el('<button type="button" id="sp3KeysBtn" aria-expanded="false" aria-label="Keyboard shortcuts" title="Every keyboard shortcut (?)"><i class="fa-solid fa-keyboard"></i></button>');
      from.before(mb); from.before(kb); mb.addEventListener('click', toggleMixer); kb.addEventListener('click', function (e) { e.stopPropagation(); keysPop(kb); });
    }
    var ew = by('sp3EdWrap');
    if (ew) {
      var vr = el('<div class="sp3-velrow" id="sp3VelRow"><div class="sp3-vellab"><b>Velocity</b> how hard</div><canvas class="sp3-vel" id="sp3Vel" aria-label="Velocity of the notes: drag up = louder, down = softer"></canvas></div>');
      ew.after(vr); velEvents(by('sp3Vel'));
    }
    R.addEventListener('keydown', function (e) {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (k === 'q' || k === 'Q') { e.preventDefault(); e.stopPropagation(); quantize(); }
      else if (k === 'g' || k === 'G') { e.preventDefault(); e.stopPropagation(); toggleGhost(); }
      else if (k === 'F9') { e.preventDefault(); e.stopPropagation(); toggleMixer(); }
      else if (k === '?') { e.preventDefault(); e.stopPropagation(); keysPop(by('sp3KeysBtn')); }
    });
    /* Alt + up / down: the picked notes (or the whole track) 10% louder / softer - also where the velocity lane has no room */
    R.addEventListener('keydown', function (e) {
      if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      e.preventDefault(); e.stopPropagation(); var L = picked(); if (!L.length) return say('Draw some notes first.');
      push(); var d = e.key === 'ArrowUp' ? 0.1 : -0.1; L.forEach(function (x) { x.v = Math.round(Math.max(0.05, Math.min(1, (x.v == null ? 1 : x.v) + d)) * 100) / 100; });
      redraw(); say('Velocity ' + Math.round((L[0].v) * 100) + '%' + (L.length > 1 ? ' (' + L.length + ' notes)' : '') + '.');
    }, true);
    R.addEventListener('contextmenu', function (e) { var h = e.target.closest && e.target.closest('.sp3-head[data-sel]'); if (!h) return; e.preventDefault(); trackMenu(h.dataset.sel, e.clientX, e.clientY); });
    document.addEventListener('pointerdown', function (e) { var m = by('sp3Menu'); if (m && !m.contains(e.target)) m.remove(); var p = by('sp3KeysPop'); if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('#sp3KeysBtn,#sp3ProBtn'))) { p.remove(); var b = by('sp3KeysBtn'); b && b.setAttribute('aria-expanded', 'false'); } var q = by('sp3ProPop'); if (q && !q.contains(e.target) && !(e.target.closest && e.target.closest('#sp3ProBtn'))) { q.remove(); var b2 = by('sp3ProBtn'); b2 && b2.setAttribute('aria-expanded', 'false'); } }, true);
    redraw();
  }
  function toggleGhost() { pref.ghost = !pref.ghost; savePref(); var s = st(); if (s) s.ghost = pref.ghost; var b = by('sp3Ghost'); b && b.setAttribute('aria-pressed', String(pref.ghost)); redraw(); say(pref.ghost ? 'Ghost notes on: the other tracks show faintly.' : 'Ghost notes off.'); }
  function keysPop(btn) {
    var old = by('sp3KeysPop'); if (old) { old.remove(); btn && btn.setAttribute('aria-expanded', 'false'); return; }
    var R = by('gwSpark3'); if (!R || !btn) return;
    var K = [['Space', 'Play / stop'], ['D P E S', 'Draw, Paint, Erase, Select tool'], ['Q', 'Quantize'], ['G', 'Ghost notes on / off'], ['F9', 'Mixer'], ['Ctrl+Z / Ctrl+Y', 'Undo / Redo'], ['Ctrl+A', 'Pick every note'], ['Ctrl+C / Ctrl+V', 'Copy / paste notes'], ['Ctrl+D', 'Duplicate the picked notes'], ['Delete', 'Remove the picked notes'], ['Arrow keys', 'Move the picked notes (Shift = more)'], ['Alt+Up / Alt+Down', 'Picked notes louder / softer (velocity)'], ['Esc', 'Unpick'], ['Right button', 'Remove notes'], ['?', 'This list']];
    var p = el('<div class="sp3-pop" id="sp3KeysPop" role="dialog" aria-label="Keyboard shortcuts"><h4>Keyboard shortcuts</h4><table>' + K.map(function (k) { return '<tr><td>' + k[0].split(' / ').map(function (x) { return '<kbd>' + esc(x) + '</kbd>'; }).join(' / ') + '</td><td>' + esc(k[1]) + '</td></tr>'; }).join('') + '</table></div>');
    if (getComputedStyle(R).position === 'static') R.style.position = 'relative'; R.appendChild(p);
    var rb = R.getBoundingClientRect(), bb = btn.getBoundingClientRect(); p.style.top = (bb.bottom - rb.top + 6) + 'px'; p.style.left = Math.max(6, Math.min(rb.width - 350, bb.left - rb.left)) + 'px';
    btn.setAttribute('aria-expanded', 'true');
  }
  /* the smallest window: the pro tools in one small box (the same functions as the buttons on a bigger screen) */
  function proPop(btn) {
    var old = by('sp3ProPop'); if (old) { old.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
    var R = by('gwSpark3'); if (!R) return;
    var p = el('<div class="sp3-pop" id="sp3ProPop" role="dialog" aria-label="Pro tools"><h4>Pro tools</h4><div class="pro"><span class="sp3-lbl">Snap</span><select aria-label="Snap">' + [1, 2, 4, 8, 16].map(function (v) { return '<option value="' + v + '"' + (v === pref.snap ? ' selected' : '') + '>' + SHORT[v] + '</option>'; }).join('') + '</select>'
      + '<button type="button" data-p="q"><i class="fa-solid fa-magnet"></i> Quantize</button><button type="button" data-p="g" aria-pressed="' + pref.ghost + '"><i class="fa-solid fa-ghost"></i> Ghosts</button><button type="button" data-p="d"><i class="fa-solid fa-angles-right"></i> Double</button>'
      + '<button type="button" data-p="m" aria-pressed="' + MX.on + '"><i class="fa-solid fa-sliders"></i> Mixer</button><button type="button" data-p="k"><i class="fa-solid fa-keyboard"></i> Keys</button></div></div>');
    if (getComputedStyle(R).position === 'static') R.style.position = 'relative'; R.appendChild(p);
    var rb = R.getBoundingClientRect(), bb = btn.getBoundingClientRect(); p.style.top = (bb.bottom - rb.top + 6) + 'px'; p.style.left = Math.max(6, Math.min(rb.width - 350, bb.left - rb.left - 120)) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    p.querySelector('select').addEventListener('change', function (e) { var v = by('sp3Snap'); if (v) { v.value = e.target.value; v.dispatchEvent(new Event('change', { bubbles: true })); } });
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; var a = b.dataset.p; p.remove(); btn.setAttribute('aria-expanded', 'false');
      if (a === 'q') quantize(); else if (a === 'g') toggleGhost(); else if (a === 'd') double(); else if (a === 'm') toggleMixer(); else if (a === 'k') keysPop(btn); });
  }
  var clip = null;
  function trackMenu(id, x, y) {
    var old = by('sp3Menu'); if (old) old.remove();
    var s = st(), T = S3().tracks, t = T.filter(function (q) { return q.id === id; })[0]; if (!t) return;
    var m = el('<div class="sp3-menu" id="sp3Menu" role="menu" aria-label="' + esc(t.name) + ' pattern"></div>');
    function item(icon, text, fn, off) { var b = el('<button type="button" role="menuitem"' + (off ? ' disabled' : '') + '><i class="fa-solid ' + icon + '"></i> ' + esc(text) + '</button>'); b.addEventListener('click', function () { m.remove(); fn(); }); m.appendChild(b); }
    var N = s.T[id].notes;
    item('fa-copy', 'Copy the ' + t.name + ' pattern', function () { clip = { drum: !!t.drum, name: t.name, notes: JSON.parse(JSON.stringify(N.filter(function (q) { return q.s < steps(); }))) }; say('Copied the ' + t.name + ' pattern (' + clip.notes.length + ' notes). Right-click another track to paste it.'); }, !N.length);
    var ok = clip && clip.drum === !!t.drum;
    item('fa-paste', clip ? 'Paste ' + clip.name + ' here (replace)' : 'Paste (copy a pattern first)', function () { paste(id, t, true); }, !ok);
    item('fa-layer-group', clip ? 'Paste ' + clip.name + ' here (add)' : 'Paste and add', function () { paste(id, t, false); }, !ok);
    item('fa-broom', 'Clear ' + t.name, function () { if (!N.length) return; push(); s.T[id].notes = []; redraw(); say(t.name + ' cleared (Undo brings it back).'); }, !N.length);
    if (clip && !ok) m.appendChild(el('<div style="padding:4px 10px;color:#a3a3c2;font-size:11.5px;max-width:220px">' + (clip.drum ? 'Drum patterns paste into Drums or Fills.' : 'Note patterns paste into Melody, Backing or Bass.') + '</div>'));
    var R = by('gwSpark3'); R.appendChild(m);
    m.style.left = Math.min(innerWidth - 230, x) + 'px'; m.style.top = Math.min(innerHeight - m.offsetHeight - 8, y) + 'px';
    var f = m.querySelector('button:not([disabled])'); f && f.focus();
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); m.remove(); } });
  }
  function paste(id, t, replace) {
    var s = st(); if (!clip || clip.drum !== !!t.drum) return;
    push(); var add = JSON.parse(JSON.stringify(clip.notes)).filter(function (q) { return q.s < steps(); });
    if (!t.drum) add.forEach(function (q) { while (q.n > t.hi) q.n -= 12; while (q.n < t.lo) q.n += 12; });
    s.T[id].notes = replace ? add : s.T[id].notes.concat(add); try { S3().select(id); } catch (e) {} redraw();
    say('Pasted the ' + clip.name + ' pattern into ' + t.name + (replace ? '.' : ' (added to its notes).') + ' Undo takes it back.');
  }

  /* ---------- the velocity lane ---------- */
  function velEvents(cv) {
    var drag = null;
    function at(e) { var b = cv.getBoundingClientRect(), s = st(), c = cw(); return { s: Math.floor((e.clientX - b.left + s.x) / c), v: Math.max(0.05, Math.min(1, 1 - (e.clientY - b.top - 3) / Math.max(10, b.height - 6))) }; }
    function setAt(p) {
      var s = st(), N = s.T[s.sel].notes, L = N.filter(function (x) { return x.s === p.s && (!s.pick.size || s.pick.has(x)); });
      L.forEach(function (x) { x.v = Math.round(p.v * 100) / 100; }); if (L.length) { drag.n += L.length; drag.last = p.v; }
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !st()) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      push(); drag = { n: 0, prev: at(e), last: 0 }; setAt(drag.prev); redraw();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return; var p = at(e), a = drag.prev, k = Math.max(1, Math.abs(p.s - a.s));
      for (var i = 1; i <= k; i++) setAt({ s: Math.round(a.s + (p.s - a.s) * i / k), v: a.v + (p.v - a.v) * i / k });
      drag.prev = p; redraw();
    });
    function up() { if (!drag) return; var d = drag; drag = null; if (!d.n) { try { S3().undo(); } catch (e) {} say('Velocity: drag over the bars of the notes (each note has one).'); } else say('Velocity ' + Math.round(d.last * 100) + '% - softer notes look paler.'); }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function cw() { try { return S3().cw ? S3().cw() : 18; } catch (e) { return 18; } }
  function fit(cv) { var w = cv.clientWidth || 300, h = cv.clientHeight || 40, d = window.devicePixelRatio || 1; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; }
  function drawVel() {
    var cv = by('sp3Vel'), s = st(); if (!cv || !s || !cv.offsetParent) return;
    var r = fit(cv), g = r[0], w = r[1], h = r[2], c = cw(), t = S3().tracks.filter(function (x) { return x.id === s.sel; })[0], n = steps();
    g.fillStyle = '#121224'; g.fillRect(0, 0, w, h);
    for (var b = 0; b <= n; b += 4) { var X = b * c - s.x; if (X < -2 || X > w) continue; g.fillStyle = b % 16 === 0 ? '#2d2d52' : '#1d1d38'; g.fillRect(X, 0, 1, h); }
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 3, w, 1);
    var e = n * c - s.x; if (e < w) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(e, 0, w - e, h); }
    s.T[s.sel].notes.forEach(function (x) {
      if (x.s >= n) return; var X = x.s * c - s.x + 2; if (X > w || X < -8) return;
      var v = x.v == null ? 1 : x.v, bh = Math.max(2, (h - 6) * v), pk = s.pick.has(x), dim = s.pick.size && !pk;
      g.globalAlpha = dim ? 0.35 : 0.95; g.fillStyle = t.c; g.fillRect(X, h - 3 - bh, Math.max(3, Math.min(6, c - 4)), bh);
      g.beginPath(); g.arc(X + Math.max(3, Math.min(6, c - 4)) / 2, h - 3 - bh, 3, 0, 7); g.fillStyle = pk ? '#fff' : t.c; g.fill(); g.globalAlpha = 1;
    });
  }
  function lcd() {
    var e = by('sp3Lcd'), s = st(); if (!e || !s) return;
    var P = s.play, i = s.from || 0;
    try { if (P) { var a = window.Engine && Engine.audioCtx, sd = 60 / ((s.bpm || (S3().key ? S3().key().bpm : 120) || 120)) / 4; if (a) i = Math.max(0, Math.floor(((a.currentTime - P.t0) / sd) % steps())); } } catch (x) {}
    var txt = (Math.floor(i / 16) + 1) + ':' + (Math.floor(i % 16 / 4) + 1) + ':' + (i % 4 + 1); if (e.textContent !== txt) e.textContent = txt;
  }
  /* called by Spark Studio at the end of every drawing (also every frame while it plays) */
  function after() { try { drawVel(); lcd(); } catch (e) {} }
  /* called by Spark Studio after the grid of the piano roll, before its notes: the other tracks, faintly */
  function ghost(g, t, R, rh, c) {
    var s = st(); if (!s || !pref.ghost || t.drum) return;
    S3().tracks.forEach(function (o) {
      if (o.id === t.id || o.drum) return; g.strokeStyle = o.c; g.lineWidth = 1; g.globalAlpha = 0.45;
      s.T[o.id].notes.forEach(function (x) { if (x.s >= steps()) return; var i = R.indexOf(x.n); if (i < 0) return; var X = x.s * c - s.x; g.strokeRect(X + 1.5, i * rh + 2.5, Math.max(3, x.l * c - 3), rh - 5); });
      g.globalAlpha = 1;
    });
  }

  /* ---------- the mixer ---------- */
  var MX = { on: false, raf: 0, an: {}, peak: {}, ctx: null };
  function toggleMixer() {
    var R = by('gwSpark3'), body = R && R.querySelector('.sp3-body'); if (!body) return;
    var m = by('sp3Mixer');
    if (!m) { m = el('<div class="sp3-mixer" id="sp3Mixer" role="region" aria-label="Mixer" hidden></div>'); body.after(m); }
    MX.on = !MX.on; var b = by('sp3MixBtn'); b && b.setAttribute('aria-pressed', String(MX.on));
    if (MX.on) { m.style.height = Math.max(150, body.offsetHeight) + 'px'; body.hidden = true; m.hidden = false; buildMixer(m); taps(true); loop(); say('Mixer: drag the faders. The meters show how loud each track plays (press Play).'); }
    else { m.hidden = true; body.hidden = false; taps(false); cancelAnimationFrame(MX.raf); try { S3().syncUI(); } catch (e) {} redraw(); say('Back to the tracks.'); }
  }
  function strip(id, name, icon, c, master) {
    return '<div class="sp3-mx' + (master ? ' master' : '') + '" style="--c:' + c + '" data-mx="' + id + '"><b><i class="fa-solid ' + icon + '" aria-hidden="true"></i>' + esc(name) + '</b>'
      + '<div class="fz"><canvas aria-hidden="true"></canvas><input type="range" class="fader" min="0" max="' + (master ? 1.5 : 1) + '" step="0.01" aria-label="' + esc(name) + ' volume"></div><span class="val"></span>'
      + (master || id === 'voice' ? '' : '<label class="kn">L<input type="range" class="mpan" min="-1" max="1" step="0.05" aria-label="' + esc(name) + ' pan">R</label><label class="kn">Echo<input type="range" class="mecho" min="0" max="1" step="0.05" aria-label="' + esc(name) + ' echo"></label>')
      + (master ? '' : '<span class="ms"><button type="button" class="m" aria-pressed="false" title="Mute">M</button><button type="button" class="s" aria-pressed="false" title="Solo">S</button></span>') + '</div>';
  }
  function buildMixer(m) {
    var A = S3(), s = A.state, V = A.voice || {};
    m.innerHTML = A.tracks.map(function (t) { return strip(t.id, t.name, t.icon, t.c); }).join('') + strip('voice', 'Voice', 'fa-microphone', '#f43f5e') + strip('master', 'Master', 'fa-bolt', '#ef4444', true);
    [].forEach.call(m.querySelectorAll('.sp3-mx'), function (x) {
      var id = x.dataset.mx, T = s.T[id], f = x.querySelector('.fader'), val = x.querySelector('.val'), p = x.querySelector('.mpan'), ec = x.querySelector('.mecho'), mu = x.querySelector('.m'), so = x.querySelector('.s');
      function show() { var v = id === 'master' ? (MX.master == null ? 1 : MX.master) : id === 'voice' ? V.vol : T.vol; f.value = v; val.textContent = Math.round(v * 100) + '%'; if (p) p.value = T.pan || 0; if (ec) ec.value = T.echo || 0; if (mu) mu.setAttribute('aria-pressed', String(id === 'voice' ? !!V.mute : !!T.mute)); if (so) so.setAttribute('aria-pressed', String(id === 'voice' ? !!V.solo : !!T.solo)); }
      f.addEventListener('input', function () { var v = +f.value; if (id === 'master') { MX.master = v; master(); } else if (id === 'voice') { V.vol = v; A.mix(); } else { T.vol = v; A.mix(); } val.textContent = Math.round(v * 100) + '%'; });
      if (p) p.addEventListener('input', function () { T.pan = +p.value; A.mix(); });
      if (ec) ec.addEventListener('input', function () { T.echo = +ec.value; A.mix(); });
      if (mu) mu.addEventListener('click', function () { if (id === 'voice') V.mute = !V.mute; else T.mute = !T.mute; A.mix(); refresh(); });
      if (so) so.addEventListener('click', function () { if (id === 'voice') V.solo = !V.solo; else T.solo = !T.solo; A.mix(); refresh(); });
      x.__show = show; show();
    });
    function refresh() { [].forEach.call(m.querySelectorAll('.sp3-mx'), function (x) { x.__show && x.__show(); }); }
  }
  function gainsOf() { try { return S3().gains(); } catch (e) { return null; } }
  function master() { var G = gainsOf(); if (G && G.master) try { G.master.gain.value = MX.master == null ? 1 : MX.master; } catch (e) {} }
  function taps(on) {
    var G = gainsOf(); if (!G) return;
    Object.keys(MX.an).forEach(function (id) { try { (id === 'master' ? G.master : G[id]).disconnect(MX.an[id]); } catch (e) {} }); MX.an = {};
    if (!on) return; MX.ctx = G.ctx;
    S3().tracks.map(function (t) { return t.id; }).concat(['master']).forEach(function (id) { var src = id === 'master' ? G.master : G[id]; if (!src) return; try { var a = G.ctx.createAnalyser(); a.fftSize = 512; src.connect(a); MX.an[id] = a; } catch (e) {} });
    master();
  }
  var buf = null;
  function loop() {
    if (!MX.on) return; MX.raf = requestAnimationFrame(loop);
    var G = gainsOf(); if (G && G.ctx !== MX.ctx) taps(true);
    var m = by('sp3Mixer'); if (!m || m.hidden || !m.offsetParent) return;
    [].forEach.call(m.querySelectorAll('.sp3-mx'), function (x) {
      var id = x.dataset.mx, cv = x.querySelector('canvas'), an = MX.an[id], lvl = 0;
      if (an) { buf = buf && buf.length === an.fftSize ? buf : new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf); for (var i = 0; i < buf.length; i++) lvl = Math.max(lvl, Math.abs(buf[i])); }
      var pk = MX.peak[id] = Math.max(lvl, (MX.peak[id] || 0) * 0.92), r = fit(cv), g = r[0], w = r[1], h = r[2];
      g.fillStyle = '#0a0a14'; g.fillRect(0, 0, w, h);
      var db = pk > 0.0001 ? 20 * Math.log10(pk) : -60, f = Math.max(0, Math.min(1, (db + 48) / 51)), bh = f * h;
      var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#22c55e'); gr.addColorStop(0.7, '#facc15'); gr.addColorStop(0.92, '#ef4444'); g.fillStyle = gr; g.fillRect(1, h - bh, w - 2, bh);
      for (var y = 4; y < h; y += 4) { g.fillStyle = 'rgba(10,10,20,.55)'; g.fillRect(0, y, w, 1); }
    });
  }

  /* ---------- start: wait for Spark Studio (it builds itself when the Sounds tab first shows) ---------- */
  function boot() {
    if (!by('gwspProCss') && document.body) { var s = document.createElement('style'); s.id = 'gwspProCss'; s.textContent = CSS; document.body.appendChild(s); }
    hostSetup();
    var R = by('gwSpark3'); if (R && S3() && S3().push) addControls(R);
  }
  setInterval(function () { try { boot(); } catch (e) {} }, 800);
  window.GW_SPARK_PRO = { version: '1.0.0', after: after, ghost: ghost, quantize: quantize, double: double, toggleMixer: toggleMixer, toggleGhost: toggleGhost, help: HELP, hintFor: hintFor, pref: pref, mixer: MX };
})();
