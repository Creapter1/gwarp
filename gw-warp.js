/* gw-warp.js - RUN WITHOUT SCREEN REFRESH, COMPILED (Claude, 8 Dec 2026, speed mission "beat TurboWarp": the owner's challenge
   project, a path-traced raytracer, needs 34.6 million samples for 300 samples a pixel; G-Warp did 9,000 samples a second).

   A My Block set to "run without screen refresh" (and every My Block it calls) becomes ONE plain JavaScript function each, in one
   unit per sprite: calls between them are plain JavaScript calls (recursion too), variables live in one small object with fixed
   fields while the block runs (no lookup by name), lists are the real lists, and numbers are kept as numbers where the code
   proves it. Written from Scratch's own block format (the same converter the .sb3 save uses, GW_SCRATCH_JSON), with Scratch's
   rules for every block (casts, compares, list positions, pick random, maths). G-Warp's own design; no code from TurboWarp.

   - Only blocks this file knows are compiled; a My Block that uses anything else (or calls one that does) runs the old way.
   - It waits like Scratch: inside the outer block, after 500 ms of work it pauses for a frame (variables written back first,
     read again after). Inner blocks never pause (Scratch's run without screen refresh); a block that runs 15 s without
     ever reaching a pause is stopped (the page would freeze) and reported, and that block runs the old way after that.
   - Variables are written back to the sprite when the block finishes or pauses, so monitors, other scripts and saving see
     them. Changing the code area makes the unit again.
   - Pen blocks ask for a redraw like every pen block does in G-Warp's runner (Scratch's rule): the frame ends after a script
     pass that drew, so the timer moves between passes. Without it a drawing project measured 0 s per pass and asked for an
     endless batch.
   Off: window.GW_WARP_ON = false (before the green flag). Numbers: window.GW_WARP.stats */
(() => {
  'use strict';
  const GW = window.GW; if (!GW) return;
  const on = () => window.GW_WARP_ON !== false;
  const stats = { units: 0, entries: 0, refused: {}, stuck: 0, lastError: null, makeMs: 0 };
  const STUCK = { gwWarpStuck: true };
  let unitSeq = 0;

  // ---------- Scratch's rules (helpers the made code uses) ----------
  /* Claude (9 Dec): the helpers are made by one self-contained function, so the very same code also runs in the worker threads that work
     out calls ahead (see PAR below). stuckMs() = how long a block may run without a pause. */
  function mkH(STUCK, stuckMs) {
  const isWS = s => typeof s === 'string' && s.trim() === '';
  // words read as numbers: the last 4 words are remembered (an item like ".8" in a list is read millions of times while it renders)
  let w0 = null, n0 = 0, w1 = null, n1 = 0, w2 = null, n2 = 0, w3 = null, n3 = 0, wi = 0;
  const numSlow = v => {
    if (typeof v === 'string') { if (v === w0) return n0; if (v === w1) return n1; if (v === w2) return n2; if (v === w3) return n3;
      let n = Number(v); if (n !== n) n = 0;
      switch (wi = (wi + 1) & 3) { case 0: w0 = v; n0 = n; break; case 1: w1 = v; n1 = n; break; case 2: w2 = v; n2 = n; break; default: w3 = v; n3 = n; }
      return n; }
    if (typeof v === 'boolean') return v ? 1 : 0; const n = Number(v); return n === n ? n : 0; };
  const H = {
    num: v => (typeof v === 'number' ? (v === v ? v : 0) : numSlow(v)),
    nz: v => (v === v ? v : 0),
    str: v => (typeof v === 'string' ? v : String(v)),
    bool: v => (typeof v === 'boolean' ? v : typeof v === 'string' ? !(v === '' || v === '0' || v.toLowerCase() === 'false') : !!v),
    cmp(a, b) { if (a === '') return b === '' ? 0 : -1; if (b === '') return 1; let n1 = Number(a), n2 = Number(b); if (n1 === 0 && isWS(a)) n1 = NaN; else if (n2 === 0 && isWS(b)) n2 = NaN;
      if (n1 !== n1 || n2 !== n2) { const s1 = String(a).toLowerCase(), s2 = String(b).toLowerCase(); return s1 < s2 ? -1 : s1 > s2 ? 1 : 0; }
      if ((n1 === Infinity && n2 === Infinity) || (n1 === -Infinity && n2 === -Infinity)) return 0; return n1 - n2; },
    lt: (a, b) => (typeof a === 'number' && typeof b === 'number' && a === a && b === b ? a < b : H.cmp(a, b) < 0),
    gt: (a, b) => (typeof a === 'number' && typeof b === 'number' && a === a && b === b ? a > b : H.cmp(a, b) > 0),
    eq: (a, b) => (typeof a === 'number' && typeof b === 'number' && a === a && b === b ? a === b : H.cmp(a, b) === 0),
    // = against a typed word that is not a number (lower case given): Scratch compares text without case
    eqW: (a, w) => (a === w ? true : typeof a === 'string' ? (a.length === w.length || /[^\x00-\x7f]/.test(a)) && a.toLowerCase() === w : String(a).toLowerCase() === w),
    // a list position (Scratch's toListIndex): whole number 1..n, "last", "random" / "any"; 0 = no such item
    idx(v, n) { if (typeof v === 'number') { const k = Math.floor(v); return k >= 1 && k <= n ? k : 0; }
      if (v === 'last') return n; if (v === 'random' || v === 'any') return n ? 1 + Math.floor(Math.random() * n) : 0;
      const k = Math.floor(numSlow(typeof v === 'string' && v.trim() === '' ? 0 : v)); return k >= 1 && k <= n ? k : 0; },
    item(a, v) { const k = H.idx(v, a.length); return k ? (a[k - 1] ?? '') : ''; },
    rnd(f, t) { const a = H.num(f), b = H.num(t), lo = Math.min(a, b), hi = Math.max(a, b); if (lo === hi) return lo;
      const isI = v => (typeof v === 'number' ? (v !== v || (Number.isInteger(v) && Math.abs(v) < 1e21)) : typeof v === 'boolean' ? true : !String(v).includes('.'));
      return isI(f) && isI(t) ? lo + Math.floor(Math.random() * (hi + 1 - lo)) : Math.random() * (hi - lo) + lo; },
    mod: (a, b) => { let r = a % b; if (r / b < 0) r += b; return r; },
    tan(a) { a = a % 360; if (a === -270 || a === 90) return Infinity; if (a === -90 || a === 270) return -Infinity; return Math.round(Math.tan(Math.PI * a / 180) * 1e10) / 1e10; },
    letter(i, s) { s = H.str(s); const k = H.num(i) - 1; return k < 0 || k >= s.length ? '' : s.charAt(Math.floor(k)); },
    stuck() { H.c = 0; if (performance.now() - H.t0 > stuckMs()) throw STUCK; },
    c: 0, t0: 0, lc: 0, li: 0, retyped: 0,   // retyped: times a paused block went on the untyped way (another script changed a variable's type)
    ad: (x, y) => x + y,   // "change by" of a sum variable (see RED; a worker checks the steps)
    pc: null,              // PAR: the page's hook for calls that may have been worked out ahead
    // delete / insert at a position (0-based, already checked): short moves are done in place, the way a short list is quickest
    del(a, i) { const n = a.length - 1; if (i === 0) { a.shift(); return; } if (n - i > 32) { a.splice(i, 1); return; } for (let j = i; j < n; j++) a[j] = a[j + 1]; a.pop(); },
    ins(a, i, v) { const n = a.length; if (i === 0) { a.unshift(v); return; } if (i >= n) { a.push(v); return; } if (n - i > 32) { a.splice(i, 0, v); return; }
      a.push(a[n - 1]); for (let j = n - 1; j > i; j--) a[j] = a[j - 1]; a[i] = v; },
  };
  H.ns = numSlow;
  return H;
  }
  const H = mkH(STUCK, () => window.GW_WARP_STUCK_MS || 15000), numSlow = H.ns, isWS = s => typeof s === 'string' && s.trim() === '';
  // a typed word in a block that is a number written the way JavaScript writes it ("5", "0.001", "-2") is the same as that number
  // for every Scratch block, so it can be used as a number ("-1.0", "1e3", ".5" stay words)
  const canon = s => { if (typeof s !== 'string' || s === '') return null; const n = Number(s); return n === n && String(n) === s ? n : null; };
  /* a list or variable holding numbers as words ("0.2", the way some G-Warp paths store them) is read as numbers by every Scratch
     block, so the words that are numbers written the JavaScript way become those numbers when a compiled block starts (nothing a
     project can see changes; it only saves the word-to-number step on every read). Lists are checked again only when they grew. */
  const NORM = new WeakMap();
  const cv = v => { if (typeof v !== 'string' || v.length === 0 || v.length > 24) return v; const c = v.charCodeAt(0); if (!(c === 45 || (c >= 48 && c <= 57) || c === 73)) return v; const n = Number(v); return n === n && String(n) === v ? n : v; };
  H.cv = cv;
  H.norm = a => { const n = a.length, done = NORM.get(a); if (done === n) return; let i = done !== undefined && done < n ? done : 0; if (n - i <= 50000) for (; i < n; i++) { const v = a[i]; if (typeof v === 'string') a[i] = cv(v); } NORM.set(a, n); };
  const NL = n => (Object.is(n, -0) ? '(-0)' : n === Infinity ? 'Infinity' : n === -Infinity ? '(-Infinity)' : n !== n ? 'NaN' : n < 0 ? '(' + n + ')' : String(n));
  const J = JSON.stringify;

  // ---------- the blocks this file can write ----------
  const STMT = new Set(['data_setvariableto', 'data_changevariableby', 'data_addtolist', 'data_insertatlist', 'data_replaceitemoflist', 'data_deleteoflist', 'data_deletealloflist',
    'control_if', 'control_if_else', 'control_repeat', 'control_repeat_until', 'control_while', 'control_forever', 'control_stop', 'procedures_call',
    'motion_setx', 'motion_sety', 'motion_changexby', 'motion_changeyby', 'motion_gotoxy', 'pen_penDown', 'pen_penUp', 'pen_setPenColorToColor', 'pen_setPenSizeTo', 'pen_changePenSizeBy']);
  const REP = new Set(['operator_add', 'operator_subtract', 'operator_multiply', 'operator_divide', 'operator_mod', 'operator_round', 'operator_mathop', 'operator_random',
    'operator_lt', 'operator_gt', 'operator_equals', 'operator_and', 'operator_or', 'operator_not', 'operator_join', 'operator_letter_of', 'operator_length', 'operator_contains',
    'data_itemoflist', 'data_lengthoflist', 'data_itemnumoflist', 'data_listcontainsitem', 'argument_reporter_string_number', 'argument_reporter_boolean', 'motion_xposition', 'motion_yposition']);
  const MATH_NUM = { abs: 'Math.abs(X)', floor: 'Math.floor(X)', ceiling: 'Math.ceil(X)' };

  // ---------- one unit = the compiled My Blocks of one sprite ----------
  function makeUnit(sprite) {
    const { blocks: B, tops } = window.GW_SCRATCH_JSON.spriteBlocks(sprite);
    const defs = new Map();                                  // proccode -> { id, proto, names, ids, warp, body, stack }
    for (const [st, top] of tops) { const b = B[top]; if (!b || b.opcode !== 'procedures_definition') continue;
      const pr = B[b.inputs && b.inputs.custom_block && b.inputs.custom_block[1]]; if (!pr || !pr.mutation) continue;
      const m = pr.mutation, code = m.proccode; if (defs.has(code)) { defs.get(code).dup = true; continue; }
      defs.set(code, { code, names: JSON.parse(m.argumentnames || '[]'), ids: JSON.parse(m.argumentids || '[]'), warp: m.warp === true || m.warp === 'true', body: b.next, stack: st, idx: defs.size }); }
    // which My Blocks can be written (every block they hold is known, every My Block they call can be written)
    const why = new Map();
    const scan = (id, d, seen) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) return 'missing block';
        if (!STMT.has(b.opcode)) return b.opcode;
        if (b.opcode === 'control_stop') { const o = b.fields && b.fields.STOP_OPTION && b.fields.STOP_OPTION[0]; if (o !== 'this script') return 'stop ' + o; }
        if (b.opcode === 'procedures_call') { const c = b.mutation && b.mutation.proccode; if (!defs.has(c) || defs.get(c).dup) return 'call of ' + c; d.calls.add(c); }
        for (const nm in b.inputs || {}) { const v = b.inputs[nm]; if (nm === 'SUBSTACK' || nm === 'SUBSTACK2') { const r = scan(v[1], d, seen); if (r) return r; continue; } const r = scanR(v); if (r) return r; } }
      return null; };
    const scanR = inp => { if (!inp) return null; const v = inp[1]; if (Array.isArray(v)) return v[0] === 13 ? 'list as a value' : null; if (typeof v !== 'string') return null;
      const b = B[v]; if (!b) return null; if (b.shadow && !REP.has(b.opcode)) return null;   // menus
      if (!REP.has(b.opcode)) return b.opcode; for (const nm in b.inputs || {}) { const r = scanR(b.inputs[nm]); if (r) return r; } return null; };
    for (const d of defs.values()) { d.calls = new Set(); const r = d.dup ? 'two definitions' : scan(d.body, d, null); if (r) why.set(d.code, r); }
    let changed = true; while (changed) { changed = false; for (const d of defs.values()) if (!why.has(d.code)) for (const c of d.calls) if (why.has(c)) { why.set(d.code, 'calls ' + c); changed = true; break; } }
    // ---------- the writer ----------
    const VARS = new Map(), LISTS = new Map();               // name -> field / local
    const vf = n => { if (!VARS.has(n)) VARS.set(n, 'v' + VARS.size); return 'S.' + VARS.get(n); };
    const lf = n => { if (!LISTS.has(n)) LISTS.set(n, 'L' + LISTS.size); return LISTS.get(n); };
    const WS = new Map();                                   // proccode -> variable fields it (or a My Block it calls) may change
    const LWO = { data_addtolist: 1, data_insertatlist: 1, data_replaceitemoflist: 1, data_deleteoflist: 1, data_deletealloflist: 1 };
    const direct = (id, w, calls) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break;
        if (b.opcode === 'data_setvariableto' || b.opcode === 'data_changevariableby') w.add(vf(b.fields.VARIABLE[0]));
        if (LWO[b.opcode]) w.add('#' + lf(b.fields.LIST ? b.fields.LIST[0] : ''));
        if (b.opcode === 'procedures_call') calls.add(b.mutation.proccode);
        for (const nm of ['SUBSTACK', 'SUBSTACK2']) if (b.inputs && b.inputs[nm]) direct(b.inputs[nm][1], w, calls); } };
    for (const d of defs.values()) { if (why.has(d.code)) continue; const w = new Set(); d.callsW = new Set(); direct(d.body, w, d.callsW); WS.set(d.code, w); }
    for (let more = true; more;) { more = false; for (const d of defs.values()) { const w = WS.get(d.code); if (!w) continue;
      for (const c of d.callsW) { const w2 = WS.get(c); if (w2) for (const f of w2) if (!w.has(f)) { w.add(f); more = true; } } } }
    const WSI = new Map([...defs.values()].map(d => [d.idx, WS.get(d.code) || new Set()]));
    // Claude (8 Dec): My Blocks whose loops hold calls or other loops (long work, like one raytracer row) are run as generators when a
    // compiled block that may pause calls them, so the screen can still draw in the middle of them every 500 ms (the Cycles Raytracer
    // with 800 samples drew only every 3 s and the Bug Hunter called it a freeze). Quick My Blocks stay plain functions.
    const LOOPS = { control_repeat: 1, control_repeat_until: 1, control_while: 1, control_forever: 1 };
    const heavyLoop = (id, inLoop) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; const lp = !!LOOPS[b.opcode];
        if (inLoop && (lp || b.opcode === 'procedures_call')) return true;
        for (const nm of ['SUBSTACK', 'SUBSTACK2']) if (b.inputs && b.inputs[nm] && heavyLoop(b.inputs[nm][1], inLoop || lp)) return true; } return false; };
    const YP = new Set(); for (const d of defs.values()) if (!why.has(d.code) && heavyLoop(d.body, false)) YP.add(d.code);
    for (let more = true; more;) { more = false; for (const d of defs.values()) if (!why.has(d.code) && !YP.has(d.code) && [...d.callsW].some(c => YP.has(c))) { YP.add(d.code); more = true; } }
    // PAR (9 Dec): a "leaf" My Block calls no My Block that may pause, so all of it can be worked out ahead in one piece (see PAR)
    for (const d of defs.values()) if (!why.has(d.code)) d.leaf = ![...d.callsW].some(c => YP.has(c));
    /* PAR: a variable that the compiled blocks only ever change with "change by" (never read or set otherwise: a counter like the
       raytracer's cycleCount) is a SUM: a worker can count it from nothing and the page adds the worker's total to the real value. Its
       adds go through ad(), which in a worker also checks that every step is a whole number, so the total is exact in any order. */
    const RED = new Set(), notRed = new Set();
    const redR = inp => { if (!inp) return; const v = inp[1]; if (Array.isArray(v)) { if (v[0] === 12) notRed.add(v[1]); return; }
      const b = typeof v === 'string' && B[v]; if (!b) return; if (b.opcode === 'data_variable' && b.fields && b.fields.VARIABLE) notRed.add(b.fields.VARIABLE[0]); for (const nm in b.inputs || {}) redR(b.inputs[nm]); };
    const redS = id => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break;
        if (b.opcode === 'data_changevariableby') RED.add(b.fields.VARIABLE[0]); else if (b.fields && b.fields.VARIABLE) notRed.add(b.fields.VARIABLE[0]);
        for (const nm in b.inputs || {}) { if (nm === 'SUBSTACK' || nm === 'SUBSTACK2') redS(b.inputs[nm][1]); else redR(b.inputs[nm]); } } };
    for (const d of defs.values()) if (!why.has(d.code)) redS(d.body);
    for (const n of notRed) RED.delete(n);
    // Claude (8 Dec): a list no compiled block changes is read as numbers from a number copy (made the first time it is read that
    // way after the unit starts or continues after a pause, so changes made by other scripts in between are always seen)
    const LWALL = new Set(); for (const w of WS.values()) for (const f of w) if (f[0] === '#') LWALL.add(f.slice(1));
    // the variables each My Block (or one it calls) may read: a call needs only those (and the ones it may change) written back first
    const RS = new Map();
    const readsIn = (inp, r) => { if (!inp) return; const v = inp[1]; if (Array.isArray(v)) { if (v[0] === 12) r.add(vf(v[1])); return; }
      const b = typeof v === 'string' && B[v]; if (!b) return; if (b.opcode === 'data_variable' && b.fields && b.fields.VARIABLE) r.add(vf(b.fields.VARIABLE[0]));
      for (const nm in b.inputs || {}) readsIn(b.inputs[nm], r); };
    const readsS = (id, r) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break;
        if (b.opcode === 'data_changevariableby') r.add(vf(b.fields.VARIABLE[0]));
        for (const nm in b.inputs || {}) { if (nm === 'SUBSTACK' || nm === 'SUBSTACK2') readsS(b.inputs[nm][1], r); else readsIn(b.inputs[nm], r); } } };
    for (const d of defs.values()) { if (why.has(d.code)) continue; const r = new Set(); readsS(d.body, r); RS.set(d.code, r); }
    for (let more = true; more;) { more = false; for (const d of defs.values()) { const r = RS.get(d.code); if (!r) continue;
      for (const c of d.callsW) { const r2 = RS.get(c); if (r2) for (const f of r2) if (!r.has(f)) { r.add(f); more = true; } } } }
    const FLI = new Map([...defs.values()].map(d => [d.idx, new Set([...(RS.get(d.code) || []), ...(WS.get(d.code) || [])].filter(f => f[0] !== '#'))]));
    /* PAR (9 Dec): for each My Block, the variables it may READ BEFORE SETTING them (UE: their value at the call matters) and the ones it
       sets on every way out (MW). Calls use the summaries of the blocks they call (worked out again until nothing changes, for
       recursion). A loop may run 0 times; "forever" only ends with a stop. Only UE variables need the right value in a worker. */
    const UE = new Map(), MW = new Map(), UNR = {};   // MW null = every variable (nothing is known yet / never returns)
    for (const d of defs.values()) if (!why.has(d.code)) { UE.set(d.code, new Set()); MW.set(d.code, null); }
    const hasW = (mw, f) => mw === null || mw.has(f), addW = (mw, f) => (mw === null ? null : new Set(mw).add(f));
    const uniW = (mw, s2) => (mw === null || s2 === null ? null : new Set([...mw, ...s2]));
    const intW = (a2, b2) => (a2 === UNR ? b2 : b2 === UNR ? a2 : a2 === null ? b2 : b2 === null ? a2 : new Set([...a2].filter(x => b2.has(x))));
    const rdU = (inp, mw, ue) => { if (!inp) return; const v = inp[1]; if (Array.isArray(v)) { if (v[0] === 12) { const f = vf(v[1]); if (!hasW(mw, f)) ue.add(f); } return; }
      const b = typeof v === 'string' && B[v]; if (!b) return; if (b.opcode === 'data_variable' && b.fields && b.fields.VARIABLE) { const f = vf(b.fields.VARIABLE[0]); if (!hasW(mw, f)) ue.add(f); }
      for (const nm in b.inputs || {}) rdU(b.inputs[nm], mw, ue); };
    const wkU = (id, mw, ue, ex) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; const o = b.opcode, I = b.inputs || {};
        for (const nm in I) if (nm !== 'SUBSTACK' && nm !== 'SUBSTACK2') rdU(I[nm], mw, ue);
        const sub = nm => I[nm] && I[nm][1];
        if (o === 'data_setvariableto' || o === 'data_changevariableby') { const f = vf(b.fields.VARIABLE[0]); if (o === 'data_changevariableby' && !hasW(mw, f)) ue.add(f); mw = addW(mw, f); }
        else if (o === 'control_if') wkU(sub('SUBSTACK'), mw, ue, ex);
        else if (o === 'control_if_else') { const r1 = wkU(sub('SUBSTACK'), mw, ue, ex), r2 = wkU(sub('SUBSTACK2'), mw, ue, ex); mw = intW(r1, r2); if (mw === UNR) return UNR; }
        else if (o === 'control_repeat') { const r = wkU(sub('SUBSTACK'), mw, ue, ex), n = I.TIMES && Array.isArray(I.TIMES[1]) ? canon(String(I.TIMES[1][1])) : null; if (n !== null && n >= 0.5) { if (r === UNR) return UNR; mw = r; } }
        else if (o === 'control_repeat_until' || o === 'control_while') wkU(sub('SUBSTACK'), mw, ue, ex);
        else if (o === 'control_forever') { wkU(sub('SUBSTACK'), mw, ue, ex); return UNR; }
        else if (o === 'control_stop') { ex.push(mw); return UNR; }
        else if (o === 'procedures_call') { const c = b.mutation.proccode; for (const f of UE.get(c) || []) if (!hasW(mw, f)) ue.add(f); mw = uniW(mw, MW.get(c)); } }
      return mw; };
    for (let more = true, it = 0; more && it < 50; it++) { more = false;
      for (const d of defs.values()) { if (why.has(d.code)) continue; const ue = new Set(), ex = [], r = wkU(d.body, new Set(), ue, ex);
        let mw = r; for (const e of ex) mw = intW(mw, e); if (mw === UNR) mw = null;
        const u0 = UE.get(d.code), m0 = MW.get(d.code);
        if (ue.size !== u0.size || (m0 === null) !== (mw === null) || (mw !== null && mw.size !== m0.size)) more = true;
        UE.set(d.code, ue); MW.set(d.code, mw); } }
    // the worker's copy checks every read of these (variables some block may read before setting) against the 'never set' mark
    const UEALL = new Set(); for (const u of UE.values()) for (const f of u) UEALL.add(f);
    // Claude (9 Dec, PAR): the lists each My Block (or one it calls) uses at all, and the variables it may read (as numbers), for the
    // calls worked out ahead on other CPU cores (see PAR below)
    const LU = new Map();
    const listsR = (inp, r) => { if (!inp) return; const v = inp[1], b = typeof v === 'string' && B[v]; if (!b) return; if (b.fields && b.fields.LIST) r.add(lf(b.fields.LIST[0])); for (const nm in b.inputs || {}) listsR(b.inputs[nm], r); };
    const listsS = (id, r) => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; if (b.fields && b.fields.LIST) r.add(lf(b.fields.LIST[0]));
        for (const nm in b.inputs || {}) { if (nm === 'SUBSTACK' || nm === 'SUBSTACK2') listsS(b.inputs[nm][1], r); else listsR(b.inputs[nm], r); } } };
    for (const d of defs.values()) { if (why.has(d.code)) continue; const r = new Set(); listsS(d.body, r); LU.set(d.code, r); }
    for (let more = true; more;) { more = false; for (const d of defs.values()) { const r = LU.get(d.code); if (!r) continue;
      for (const c of d.callsW) { const r2 = LU.get(c); if (r2) for (const f of r2) if (!r.has(f)) { r.add(f); more = true; } } } }
    // what the calls inside the unit pass: a parameter every call fills with a number is a number inside the plain function
    let PT = new Map(), PA = null;                          // proc idx -> [type per parameter] seen at the calls / assumed
    /* Claude (10 Dec, speed): the yielding versions that can run at all: My Blocks called from code this file does not write (scripts,
       My Blocks it refused, My Blocks without "run without screen refresh") and the yielding My Blocks those call. Only their calls (and
       every plain function's calls) count for the parameter types: a yielding version nobody can start passes nothing. */
    const GR = new Set(), callsIn = id => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; if (b.opcode === 'procedures_call' && b.mutation) GR.add(b.mutation.proccode);
        for (const nm of ['SUBSTACK', 'SUBSTACK2']) if (b.inputs && b.inputs[nm]) callsIn(b.inputs[nm][1]); } };
    for (const [, top] of tops) { const b = B[top]; if (!b) continue; if (b.opcode !== 'procedures_definition') { callsIn(top); continue; }
      const pr = B[b.inputs && b.inputs.custom_block && b.inputs.custom_block[1]], d = pr && pr.mutation && defs.get(pr.mutation.proccode);
      if (!d || why.has(d.code) || !d.warp) callsIn(b.next); }
    for (let more = true; more;) { more = false; for (const c of [...GR]) { const d = defs.get(c); if (d && d.calls) for (const c2 of d.calls) if (YP.has(c2) && !GR.has(c2)) { GR.add(c2); more = true; } } }
    const ptMeet = (a, b) => (a === undefined ? b : a === b ? a : a === 'a' || b === 'a' ? 'a' : 'N');
    const writeAll = () => { const o = []; for (const d of defs.values()) { if (why.has(d.code)) continue; o.push(writeProc(d, false)); const q = d.leaf && writeProc(d, false, 'Q'); if (q) o.push(q, writeProc(d, true, 'V'), drive(d)); else o.push(writeProc(d, true)); } return o; };
    /* Claude (10 Dec, speed): the yielding version of such a My Block. Q<k> runs from the start until it is done (undefined) or the frame's
       time is used up (then it hands back the number of the loop it stopped in, its counts in RC_). After the pause the next pass of that
       loop may assume only what held at its head on every pass, so exactly that is checked, and its continuation QC<k>[j] goes on (the
       rest of that loop, then of every loop and statement around it). If it no longer holds (another script changed a variable's type),
       V<k>, written the untyped way, goes on from there instead, now and after every later pause. */
    const drive = d => { const a = d.names.map((_, i) => ',a' + i).join(''), ck = [...d.qck].map(([j, m]) => `j===${j}?(${[...m].map(([f, t]) => `typeof S.${f}==='number'` + (t === 'n' ? `&&S.${f}===S.${f}` : '')).join('&&') || 'true'}):`).join('');
      return `const QC${d.idx}={${[...d.qck.keys()].map(j => `${j}:Q${d.idx}_${j}`).join(',')}};function*G${d.idx}(${d.names.map((_, i) => 'a' + i).join(',')}){const RC_={};let j=Q${d.idx}(RC_${a}),q=true;` +
        `while(j){OUT();yield;if(TH.finished)return;IN(TH);H.t0=H.li=performance.now();H.lc=H.c;if(q&&!(${ck}true)){q=false;H.retyped++;}j=q?QC${d.idx}[j](RC_${a}):V${d.idx}(j,RC_${a});}}`; };
    let WK = false;                                        // writing the worker's copy (PAR): every set / change also checks the 'never set' mark
    let out = writeAll();
    /* Claude (10 Dec, speed): rounds. Every parameter that calls fill is first taken to be a number, then lowered to what the calls really
       pass when written that way, until every call passes what is assumed (then it holds for every call, the calls from yielding code
       too). A My Block that calls itself, or two that call each other (a quicksort), now keep number parameters: one round could only see
       the first writing's 'anything'. A plain function is only called by written code, so its calls are all known. */
    if (PT.size) { const seen = PT, ok = () => [...PA].every(([k, a]) => a.every((t, i) => t === 'a' || t === undefined || (PT.get(k) && (PT.get(k)[i] === t || (t === 'N' && PT.get(k)[i] === 'n')))));
      let pa = new Map([...seen].map(([k, a]) => [k, a.map(t => (t === undefined ? t : 'n'))])), done = false;
      for (let r = 0; r < 8 && !done; r++) { PA = pa; PT = new Map(); const o2 = writeAll(); if (ok()) { out = o2; done = true; break; }
        pa = new Map([...PA].map(([k, a]) => [k, a.map((t, i) => { const p = PT.get(k), u = p ? p[i] : 'a'; return t === undefined ? t : ptMeet(t, u === undefined ? 'a' : u); })])); }
      if (!done) { PA = null; PT = seen; out = writeAll(); } }
    function writeProc(d, gen, M) {
      let tmp = 0; const T = () => '_' + (tmp++);
      // a plain (not yielding) function keeps the sprite's variables in its own locals: loaded at the start, written back before a
      // call, a stop and the end, and read again after a call for the ones that call may change
      const LOC = true, used = new Set(), dirty = new Set();   // the yielding versions too: written back before a pause, read again after
      const V2 = f => { if (!LOC) return f; used.add(f); return f.slice(2); }, tf = f => (LOC ? f.slice(2) : f);
      const ID = /^[A-Za-z_$][\w$.]*$/;
      const NZ = c => (ID.test(c) ? `(${c}===${c}?${c}:0)` : `((t=${c})===t?t:0)`);
      const NUM = c => (ID.test(c) ? `(typeof ${c}==='number'?(${c}===${c}?${c}:0):ns(${c}))` : `(typeof(t=${c})==='number'?(t===t?t:0):ns(t))`);
      const params = new Map(d.names.map((n, i) => [n, 'a' + i]));
      // numeric-only parameters (every use is inside a sum, a product, a maths block...) are made numbers once at the start
      const numOnly = new Set(d.names.filter(n => usesOnlyNumeric(d.body, n)));
      let ty = new Map();                                   // variable field -> 'n' | 'N' (known number) while proven
      const kill = () => { ty = new Map(); };
      // a value: { c: code, t: 'n' number (never NaN) | 'N' number (maybe NaN) | 's' text | 'b' true/false | 'a' anything, k: typed word }
      const V = (c, t, k) => ({ c, t, k }), VU = (c, t, u) => ({ c, t, k: undefined, u });
      const frames = [];                                    // loops being written: the lists they change, reads moved before them
      const NC = e => { if (e.sh) return e.sh; if (e.k !== undefined) return NL(canon(e.k) ?? numSlow(e.k)); if (e.t === 'n') return e.c; if (e.t === 'N') return NZ(e.c); if (e.t === 'b') return `(${e.c}?1:0)`;
        const fr = frames[frames.length - 1];
        if (e.hk !== undefined && fr && !fr.lw.has(e.L) && (e.kv === undefined || !fr.vw.has(e.kv))) { const key = e.L + ':' + e.hk; let u = fr.h.get(key); if (!u) { u = T(); fr.h.set(key, u); fr.pre += `${u}=${NUMI(e)};`; } return u; }
        // Claude (9 Dec, speed): a variable no block in the loop (or a My Block it calls) changes is made a number once, before the loop
        if (e.f !== undefined && e.t === 'a' && fr && !fr.vw.has(e.f)) { const key = 'v:' + e.f; let u = fr.h.get(key); if (!u) { u = T(); fr.h.set(key, u); fr.pre += `${u}=${NUMI(e)};`; } return u; }
        return NUMI(e); };
      /* Claude (9 Dec, speed): a sum / product / maths tree is also kept WITHOUT the "not a number counts as 0" step between its blocks
         (u). Those operators keep NaN (NaN in = NaN out), so when the whole tree's value is not NaN no block in it gave NaN, and every one
         of those steps would have changed nothing: the value is exactly Scratch's. Only when it is NaN is the careful tree used. */
      const U = e => (e.u !== undefined ? e.u : e.t === 'N' && ID.test(e.c) ? e.c : NC(e));
      const N = e => (e.u !== undefined && e.t === 'N' ? `((t=${e.u})===t?t:${NC(e)})` : NC(e));
      const CV = e => (e.u !== undefined && e.t === 'N' ? `((t=${e.u})===t?t:${e.c})` : e.c);   // the block's own value (NaN stays NaN)
      /* Claude (9 Dec, speed): a plain function reads a list's number copy straight from a local (made once at its start); nothing can
         change that list while it runs (no compiled block changes it and no other script runs). A huge list has no copy (false). */
      const AL = new Set();
      const NUMI = e => { if (!(e.L && e.nk !== undefined && !LWALL.has(e.L))) return e.cn || NUM(e.c); if (gen) return `${e.L}r(${e.nk})`;
        const a = 'A' + e.L.slice(1), k = T(); AL.add(e.L); return `(${a}!==false?((${k}=${e.nk})>=1&&${k}<=${a}.length?${a}[${k}-1]:0):${e.L}r(${e.nk}))`; };
      const Sx = e => (e.k !== undefined ? J(e.k) : e.t === 's' ? e.c : `str(${e.c})`);
      const Bx = e => (e.t === 'b' ? e.c : e.k !== undefined ? String(H.bool(e.k)) : `bool(${e.c})`);
      const RAW = e => (e.k !== undefined ? (canon(e.k) !== null ? NL(canon(e.k)) : J(e.k)) : CV(e));
      const FIN = (e, nz) => { if (e.k === undefined) return false; const k = canon(e.k) ?? numSlow(e.k); return k - k === 0 && (!nz || k !== 0); };
      function input(b, name) {
        const inp = b.inputs && b.inputs[name]; if (!inp) return V('""', 's', '');
        const v = inp[1];
        if (Array.isArray(v)) { if (v[0] === 12) { const cf = vf(v[1]), f = V2(cf), t0 = ty.get(f) || 'a', r = V(WK && UEALL.has(cf) && !ty.has(f) ? `(${f}===ZZ?zf(${cf.slice(3)}):${f})` : f, t0[0] === 'S' ? 'a' : t0); if (t0[0] === 'S') r.sh = t0.slice(2); r.f = cf; return r; } return V(J(String(v[1] ?? '')), 's', String(v[1] ?? '')); }
        if (typeof v === 'string' && B[v]) { const r = B[v]; if (r.shadow && !REP.has(r.opcode)) { const fv = Object.values(r.fields || {})[0]; return V(J(String(fv ? fv[0] : '')), 's', String(fv ? fv[0] : '')); } return rep(r); }
        return V('""', 's', '');
      }
      function cmpOp(x, y, op) {
        if (x.u !== undefined && x.t === 'N') x = V(CV(x), 'N'); if (y.u !== undefined && y.t === 'N') y = V(CV(y), 'N');
        const js = op === '<' ? '<' : op === '>' ? '>' : '===';
        if (x.t === 'n' && y.t === 'n') return V(`(${x.c}${js}${y.c})`, 'b');
        const kx = x.k !== undefined ? canon(x.k) : null, ky = y.k !== undefined ? canon(y.k) : null;
        if (ky !== null && x.t === 'n') return V(`(${x.c}${js}${NL(ky)})`, 'b');
        if (kx !== null && y.t === 'n') return V(`(${NL(kx)}${js}${y.c})`, 'b');
        const f0 = op === '<' ? 'lt' : op === '>' ? 'gt' : 'eq';
        const fast = (e, other, left) => { const u = T(), test = e.t === 'N' ? `(${u}=${e.c})===${u}` : `typeof(${u}=${e.c})==='number'&&${u}===${u}`;
          return V(`(${test}?${left ? u + js + other : other + js + u}:${f0}(${left ? u + ',' + other : other + ',' + u}))`, 'b'); };
        if (ky !== null && (x.t === 'N' || x.t === 'a') && x.k === undefined) return fast(x, NL(ky), true);
        if (kx !== null && (y.t === 'N' || y.t === 'a') && y.k === undefined) return fast(y, NL(kx), false);
        if (x.t === 'n' && (y.t === 'N' || y.t === 'a') && y.k === undefined) return fast(y, x.c, false);
        if (y.t === 'n' && (x.t === 'N' || x.t === 'a') && x.k === undefined) return fast(x, y.c, true);
        // Claude (9 Dec, speed): two values that are numbers (maybe NaN) or anything: compared in place when both are real numbers
        if ((x.t === 'N' || x.t === 'a') && (y.t === 'N' || y.t === 'a') && x.k === undefined && y.k === undefined) { const u = T(), w = T();
          const tx = x.t === 'N' ? `(${u}=${x.c})===${u}` : `typeof(${u}=${x.c})==='number'&&${u}===${u}`, tw = y.t === 'N' ? `(${w}=${y.c})===${w}` : `typeof(${w}=${y.c})==='number'&&${w}===${w}`;
          return V(`(${tx}&&${tw}?${u}${js}${w}:${f0}(${u},${w}))`, 'b'); }
        if (op === '=') { const w = x.k !== undefined && canon(x.k) === null && Number(x.k) !== Number(x.k) ? x : y.k !== undefined && canon(y.k) === null && Number(y.k) !== Number(y.k) ? y : null;
          if (w && !isWS(w.k)) { const o = w === x ? y : x; return V(`eqW(${o.k !== undefined ? J(o.k) : o.c},${J(String(w.k).toLowerCase())})`, 'b'); } }
        const f = op === '<' ? 'lt' : op === '>' ? 'gt' : 'eq';
        return V(`${f}(${RAW(x)},${RAW(y)})`, 'b');
      }
      function list(b) { const f = b.fields && b.fields.LIST; return lf(f ? f[0] : ''); }
      /* Claude (9 Dec, speed): an item read as a number is made a number INSIDE the "is there such an item" test, so both ways give a
         number (no item = "" = 0, Scratch's rule). Before, a number read from a list of numbers met the "" of the other way first
         and V8 had to box it (a new heap object per read: about a kilobyte of garbage per raytracer sample). null = no such form. */
      function itemOfN(L, ie) { const k = ie.k !== undefined ? canon(ie.k) : null, NX = c => `(typeof(t=${c})==='number'?(t===t?t:0):ns(t))`;
        if (k !== null && Number.isInteger(k)) return k >= 1 ? `(${k}<=${L}.length?${NX(`${L}[${k - 1}]`)}:0)` : '0';
        if (ie.t === 'n') { const u = T(); return `((${u}=Math.floor(${ie.c}))>=1&&${u}<=${L}.length?${NX(`${L}[${u}-1]`)}:0)`; }
        if (ie.k === undefined) { const u = T(), w = T(); return `(typeof(${u}=${RAW(ie)})==='number'?((${w}=Math.floor(${u}))>=1&&${w}<=${L}.length?${NX(`${L}[${w}-1]`)}:0):${NX(`item(${L},${u})`)})`; }
        return null; }
      function itemOf(L, ie) {   // item (index) of list, as the raw value
        const k = ie.k !== undefined ? canon(ie.k) : null;
        if (k !== null && Number.isInteger(k)) return k >= 1 ? `(${k}<=${L}.length?${L}[${k - 1}]:"")` : '""';
        if (ie.t === 'n') { const t = T(); return `((${t}=Math.floor(${ie.c}))>=1&&${t}<=${L}.length?${L}[${t}-1]:"")`; }
        // Claude (10 Dec, speed): a position not proven a number is tested in place; a number is read the same way as above
        if (ie.k === undefined) { const u = T(), t = T(); return `(typeof(${u}=${RAW(ie)})==='number'?((${t}=Math.floor(${u}))>=1&&${t}<=${L}.length?${L}[${t}-1]:""):item(${L},${u}))`; }
        return `item(${L},${RAW(ie)})`;
      }
      function rep(b) {
        const o = b.opcode, A = n => input(b, n);
        switch (o) {
          case 'operator_add': case 'operator_subtract': case 'operator_multiply': {
            const x = A('NUM1'), y = A('NUM2'), op = o === 'operator_add' ? '+' : o === 'operator_subtract' ? '-' : '*', nz = op === '*';
            return VU(`(${NC(x)}${op}${NC(y)})`, FIN(x, nz) || FIN(y, nz) ? 'n' : 'N', `(${U(x)}${op}${U(y)})`); }
          case 'operator_divide': { const x = A('NUM1'), y = A('NUM2'); return VU(`(${NC(x)}/${NC(y)})`, 'N', `(${U(x)}/${U(y)})`); }
          case 'operator_mod': { const x = A('NUM1'), y = A('NUM2'); return VU(`mod(${NC(x)},${NC(y)})`, 'N', `mod(${U(x)},${U(y)})`); }
          case 'operator_round': { const x = A('NUM'); return VU(`Math.round(${NC(x)})`, 'n', `Math.round(${U(x)})`); }
          case 'operator_mathop': { const op = b.fields.OPERATOR[0], a = A('NUM'), x = NC(a), xu = U(a), M = (tp, f) => VU(f(x), tp, f(xu));
            if (MATH_NUM[op]) return M('n', z => MATH_NUM[op].replace('X', z));
            if (op === 'sqrt') return M('N', z => `Math.sqrt(${z})`);
            if (op === 'sin' || op === 'cos') return M('N', z => `(Math.round(Math.${op}(Math.PI*${z}/180)*1e10)/1e10)`);
            if (op === 'tan') return M('N', z => `tan(${z})`);
            if (op === 'asin' || op === 'acos' || op === 'atan') return M('N', z => `(Math.${op}(${z})*180/Math.PI)`);
            if (op === 'ln') return M('N', z => `Math.log(${z})`); if (op === 'log') return M('N', z => `(Math.log(${z})/Math.LN10)`);
            if (op === 'e ^') return M('N', z => `Math.exp(${z})`); if (op === '10 ^') return M('N', z => `Math.pow(10,${z})`);
            return V('0', 'n'); }
          case 'operator_random': { const f = A('FROM'), t = A('TO');
            if (f.k !== undefined && t.k !== undefined) { const a = numSlow(f.k), c = numSlow(t.k), lo = Math.min(a, c), hi = Math.max(a, c), isI = s => !String(s).includes('.');
              if (lo === hi) return V(NL(lo), 'n'); return isI(f.k) && isI(t.k) ? V(`(${NL(lo)}+Math.floor(Math.random()*${NL(hi + 1 - lo)}))`, 'n') : V(`(Math.random()*${NL(hi - lo)}+${NL(lo)})`, 'n'); }
            return V(`rnd(${RAW(f)},${RAW(t)})`, 'N'); }
          case 'operator_lt': return cmpOp(A('OPERAND1'), A('OPERAND2'), '<');
          case 'operator_gt': return cmpOp(A('OPERAND1'), A('OPERAND2'), '>');
          case 'operator_equals': return cmpOp(A('OPERAND1'), A('OPERAND2'), '=');
          case 'operator_and': return V(`(${Bx(A('OPERAND1'))}&&${Bx(A('OPERAND2'))})`, 'b');
          case 'operator_or': return V(`(${Bx(A('OPERAND1'))}||${Bx(A('OPERAND2'))})`, 'b');
          case 'operator_not': return V(`(!${Bx(A('OPERAND'))})`, 'b');
          case 'operator_join': return V(`(${Sx(A('STRING1'))}+${Sx(A('STRING2'))})`, 's');
          case 'operator_letter_of': return V(`letter(${RAW(A('LETTER'))},${RAW(A('STRING'))})`, 's');
          case 'operator_length': return V(`${Sx(A('STRING'))}.length`, 'n');
          case 'operator_contains': return V(`${Sx(A('STRING1'))}.toLowerCase().includes(${Sx(A('STRING2'))}.toLowerCase())`, 'b');
          case 'data_itemoflist': { const L = list(b), ie = A('INDEX'), v = V(itemOf(L, ie), 'a'), k = ie.k !== undefined ? canon(ie.k) : null; v.cn = itemOfN(L, ie);
            v.L = L;                                          // hk: what makes the read the same on every loop pass (a fixed position or a variable)
            if (k !== null && Number.isInteger(k)) { v.hk = String(k); v.nk = String(k); } else if (ie.f) { v.hk = ie.f; v.kv = ie.f; }
            if (v.nk === undefined && ie.t === 'n') v.nk = `Math.floor(${ie.c})`;
            return v; }
          case 'data_lengthoflist': return V(`${list(b)}.length`, 'n');
          case 'data_itemnumoflist': return V(`itemNum(${list(b)},${RAW(A('ITEM'))})`, 'n');
          case 'data_listcontainsitem': return V(`(itemNum(${list(b)},${RAW(A('ITEM'))})>0)`, 'b');
          case 'argument_reporter_string_number': { const n = b.fields.VALUE[0], p = params.get(n); if (!p) return V('0', 'n'); if (numOnly.has(n)) return V(p, 'n');
            const pa = !gen && !M && PA && PA.get(d.idx), pt = pa && pa[d.names.indexOf(n)]; return V(p, pt === 'n' || pt === 'N' ? pt : 'a'); }
          case 'argument_reporter_boolean': { const n = b.fields.VALUE[0], p = params.get(n); return p ? V(`bool(${p})`, 'b') : V('false', 'b'); }
          case 'motion_xposition': return V('rt.xy(TH,0)', 'N');
          case 'motion_yposition': return V('rt.xy(TH,1)', 'N');
        }
        throw new Error('no writer for ' + o);
      }
      // the warp timer (outer block only) and the 15 s guard, at the end of every loop pass
      // Claude (8 Dec): the yielding loop looks at the clock after every 1024 loop passes done anywhere (H.c also counts the passes of the
      // plain functions it calls). It used to wait for H.c to land exactly on a multiple of 1024, which a loop whose inside runs other
      // loops almost never does: the Cycles Raytracer ran several rows (2 s) without letting the screen draw.
      // It also stops before a pass that would not fit in the frame's time any more (a pass that takes as long as the last one did),
      // so a loop whose passes are long (a raytracer row) lets the screen draw after about one pass instead of two or three.
      // Claude (9 Dec, speed): a plain function counts its loop passes in a local and adds them to H.c every 1024 passes (H.c was
      // changed on every pass of every loop); the 15 s guard looks at the clock as before, after about 4 million passes
      const LOOPEND = gen ? `if(++H.c-H.lc>1023||H.c<H.lc){H.lc=H.c;const n_=performance.now(),d_=n_-H.li;H.li=n_;if(rt.hot(d_)){\u0003OUT();yield;if(TH.finished)return;IN(TH);\u0004H.t0=H.li=performance.now();H.lc=H.c;}else if(H.c>4194303)H.stuck();}` : 'if(++_kc>1023){_kc=0;if((H.c+=1024)>4194303)H.stuck();}';
      /* Claude (10 Dec, speed): M = 'Q' (typed like the plain function, can stop at the end of a loop pass: it hands back that loop's
         number, the counts of the repeat loops around it in RC_) or 'V' (untyped like the yielding one, and can also start again at such a
         point, R_: every statement before it is skipped, the loops around it take their counts from RC_). Q's starts again are separate
         functions (continuations, below): a resume test inside Q's own loops made them a third slower. */
      const LID = new Map(), LIN = new Map(), OWN = new Map(), CS = [];   // loop -> number; block -> loop numbers in it; block -> its C block
      const walk = (id, o) => { const all = []; for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; const s = []; OWN.set(k, o);
          if (LOOPS[b.opcode]) { LID.set(k, LID.size + 1); s.push(LID.get(k)); }
          for (const nm of ['SUBSTACK', 'SUBSTACK2']) if (b.inputs && b.inputs[nm]) s.push(...walk(b.inputs[nm][1], k));
          LIN.set(k, s); all.push(...s); } return all; };
      let CONT = 0, CG = false;                                // the loop a continuation goes on with; writing continuations
      if (M) { walk(d.body, null); if (!LID.size || LID.size > 24) return ''; if (M === 'Q') d.qck = new Map(); }
      const RIN = a => (a.length ? a.map(j => 'R_===' + j).join('||') : 'false');
      const inChain = id => { const a = []; for (let k = id; k; k = B[k] && B[k].next) a.push(...(LIN.get(k) || [])); return a; };
      const hasCall = id => { for (let k = id; k; k = B[k] && B[k].next) { const b = B[k]; if (!b) break; if (b.opcode === 'procedures_call') return true;
          for (const nm of ['SUBSTACK', 'SUBSTACK2']) if (b.inputs && b.inputs[nm] && hasCall(b.inputs[nm][1])) return true; } return false; };
      // V starting again at a loop's own end: a repeat goes on with one pass less, a while / forever just goes on (no test inside the loop)
      const AT = k => (M === 'V' ? `if(R_===${LID.get(k)})R_=0;` : ''), IN2 = k => (M === 'V' && LIN.get(k).length > 1 ? 'R_||' : '');
      const HC = k => (hasCall(B[k].inputs.SUBSTACK && B[k].inputs.SUBSTACK[1]) ? '||H.c!==_hc' : '');
      const CK = (k, own) => { const j = LID.get(k); if (M === 'Q' && !CG) d.qck.set(j, new Map([...ty].filter(([, t]) => t === 'n' || t === 'N')));
        return `H.c+=_kn-_kc;const n_=performance.now(),d_=n_-H.li;H.li=n_;if(d_<1){if(_kn<1048575)_kn=_kn*2+1;}else if(d_>4&&_kn>1023)_kn>>=1;_kc=_kn;_hc=H.c;` +
          `if(rt.hot(d_)){\u0003${CS.map(([l, t]) => `RC_[${l}]=${l === j && own ? own : t};`).join('')}return ${j};}else if(H.c>4194303){H.stuck();_hc=H.c;}`; };
      /* Q's loops: the passes run in an inner loop that holds no clock code (it breaks out when the pass count is used up); the clock is
         read in the outer one. With the clock code inside the loop of passes, V8 made the passes about a third slower. */
      const QL = (k, test, body) => `LP${LID.get(k)}:for(;;){for(;;){${test}${body}if(--_kc<0${HC(k)})break;}${CK(k)}}`;
      const LE = k => { if (!M) return LOOPEND; const j = LID.get(k);
        if (M === 'Q' && !CG) d.qck.set(j, new Map([...ty].filter(([, t]) => t === 'n' || t === 'N')));
        // passes are counted down in a local (_kc) and added to H.c when the clock is read. The clock is read after _kn passes: 1024 at first,
        // doubled while reads come less than 1 ms apart (up to about a million): reading it every 1024 passes cost as much as the passes.
        // Read sooner when a called plain function's own passes moved H.c (so a loop of long calls still stops after about 500 ms).
        return `if(--_kc<0${hasCall(B[k].inputs.SUBSTACK && B[k].inputs.SUBSTACK[1]) ? '||H.c!==_hc' : ''}){H.c+=_kn-_kc;const n_=performance.now(),d_=n_-H.li;H.li=n_;` +
          `if(d_<1){if(_kn<1048575)_kn=_kn*2+1;}else if(d_>4&&_kn>1023)_kn>>=1;_kc=_kn;_hc=H.c;if(rt.hot(d_)){\u0003${CS.map(([l, t]) => `RC_[${l}]=${t};`).join('')}return ${j};}else if(H.c>4194303){H.stuck();_hc=H.c;}}`; };
      // Q's continuation at loop k: that loop goes on (a repeat with the count it stopped at, less the pass just done), then the rest of
      // each chain it is in, and every loop around it goes on the same way. Written from the types that loop's head was checked for.
      const cont = k0 => { let s = '', k = k0; const go = o => { CONT = LID.get(o); try { s += stmt(B[o], o) + '\n'; } finally { CONT = 0; } }; go(k0);
        for (;;) { s += seq(B[k] && B[k].next); const o = OWN.get(k); if (!o) break; if (LOOPS[B[o].opcode]) go(o); k = o; } return s; };
      function stmt(b, k) {
        const o = b.opcode, A = n => input(b, n);
        switch (o) {
          case 'data_setvariableto': { const f = V2(vf(b.fields.VARIABLE[0])), e = A('VALUE'); if (LOC) dirty.add(f); let c = `${f}=${RAW(e)};` + (WK ? `if(${f}===ZZ)zf(-1);` : '');
            const kn = e.k !== undefined ? canon(e.k) : null; if (kn !== null) ty.set(f, 'n'); else if (e.t === 'n' || e.t === 'N') ty.set(f, e.t);
            /* Claude (9 Dec, speed): a variable set to an item of a list that has a number copy keeps that item's number in a temp
               ("set r to item ... of objects" then r * r): the number is the same as reading the item as a number, so no type test */
            else if (!gen && !M && LOC && e.L && e.nk !== undefined && !LWALL.has(e.L)) { const sh = T(); c += `${sh}=${NUMI(e)};`; ty.set(f, 'S_' + sh); }
            else ty.delete(f); return c; }
          case 'data_changevariableby': { const f = V2(vf(b.fields.VARIABLE[0])), e = A('VALUE'), w0 = ty.get(f), was = w0 && w0[0] === 'S' ? 'n' : w0, fv = w0 && w0[0] === 'S' ? w0.slice(2) : f; if (LOC) dirty.add(f);
            const c = (WK && !w0 && UEALL.has(vf(b.fields.VARIABLE[0])) ? `if(${f}===ZZ)zf(${vf(b.fields.VARIABLE[0]).slice(3)});` : '') + (RED.has(b.fields.VARIABLE[0]) ? `${f}=ad(${was ? (was === 'n' ? fv : NZ(f)) : NUM(f)},${N(e)});` : `${f}=${was ? (was === 'n' ? fv : NZ(f)) : NUM(f)}+${N(e)};`) + (WK ? `if(${f}===ZZ)zf(-1);` : ''); ty.set(f, FIN(e) ? 'n' : 'N'); return c; }
          case 'data_addtolist': { const L = list(b); return `if(${L}.length<LMAX)${L}.push(${RAW(A('ITEM'))});`; }
          case 'data_insertatlist': { const L = list(b), ie = A('INDEX'), v = RAW(A('ITEM')), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k === 1) return `${L}.unshift(${v});`;
            if (k !== null && Number.isInteger(k)) return k > 1 ? `if(${k}<=${L}.length+1&&${k}<=LMAX)ins(${L},${k - 1},${v});` : '';   // Claude (9 Dec): a fixed position
            const t = T(); if (ie.t === 'n') return `{const ${t}=Math.floor(${ie.c});if(${t}>=1&&${t}<=${L}.length+1&&${t}<=LMAX)ins(${L},${t}-1,${v});}`;
            const u = T(); return `{const ${u}=${RAW(ie)},${t}=typeof ${u}==='number'?Math.floor(${u}):idx(${u},${L}.length+1);if(${t}>=1&&${t}<=${L}.length+1&&${t}<=LMAX)ins(${L},${t}-1,${v});}`; }
          case 'data_replaceitemoflist': { const L = list(b), ie = A('INDEX'), v = RAW(A('ITEM')), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k !== null && Number.isInteger(k)) return k >= 1 ? `if(${L}.length>=${k})${L}[${k - 1}]=${v};` : '';
            const t = T(); if (ie.t === 'n') return `{const ${t}=Math.floor(${ie.c});if(${t}>=1&&${t}<=${L}.length)${L}[${t}-1]=${v};}`;
            const u = T(); return `{const ${u}=${RAW(ie)},${t}=typeof ${u}==='number'?Math.floor(${u}):idx(${u},${L}.length);if(${t}>=1&&${t}<=${L}.length)${L}[${t}-1]=${v};}`; }
          case 'data_deleteoflist': { const L = list(b), ie = A('INDEX'), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k === 1) return `if(${L}.length)${L}.shift();`;
            if (k !== null && Number.isInteger(k)) return k >= 1 ? `if(${L}.length>=${k})del(${L},${k - 1});` : '';
            if (ie.k === 'all') return `${L}.length=0;`;
            const t = T(); if (ie.t === 'n') return `{const ${t}=Math.floor(${ie.c});if(${t}>=1&&${t}<=${L}.length)del(${L},${t}-1);}`;
            return `{const ${t}=${RAW(ie)};if(typeof ${t}==='number'){const k=Math.floor(${t});if(k>=1&&k<=${L}.length)del(${L},k-1);}else if(${t}==="all")${L}.length=0;else{const k=idx(${t},${L}.length);if(k)del(${L},k-1);}}`; }
          case 'data_deletealloflist': return `${list(b)}.length=0;`;
          case 'control_if': { const c = Bx(A('CONDITION')); const t0 = new Map(ty); const body = seq(b.inputs.SUBSTACK && b.inputs.SUBSTACK[1]); join(t0, ty); return `if(${M === 'V' && LIN.get(k).length ? `R_||(${c})` : c}){${body}}`; }
          case 'control_if_else': { const c = Bx(A('CONDITION')); const t0 = new Map(ty); const b1 = seq(b.inputs.SUBSTACK && b.inputs.SUBSTACK[1]); const t1 = ty; ty = new Map(t0);
            const b2 = seq(b.inputs.SUBSTACK2 && b.inputs.SUBSTACK2[1]); join(t1, ty); return `if(${M === 'V' && LIN.get(k).length ? `R_?(${RIN(inChain(b.inputs.SUBSTACK && b.inputs.SUBSTACK[1]))}):(${c})` : c}){${b1}}else{${b2}}`; }
          case 'control_repeat': { const n = N(A('TIMES')), t = T(), j = LID.get(k), go = CONT === j; CS.push([j, t]);
            try { const [, body, pre] = loop(b, null);
              const ini = go ? `RC_[${j}]-1` : (M === 'V' ? `R_===${j}?(R_=0,RC_[${j}]-1):R_?RC_[${j}]:` : '') + `Math.round(${n})`;
              if (M === 'Q') return pre + `LP${j}:for(let ${t}=${ini};;){for(;;){if(!(${t}>0))break LP${j};${body}${t}--;if(--_kc<0${HC(k)})break;}${CK(k, t + '+1')}}`;
              return pre + `for(let ${t}=${ini};${t}>0;${t}--){${body}${LE(k)}}`; } finally { CS.pop(); } }
          case 'control_repeat_until': case 'control_while': { const [c, body, pre] = loop(b, () => Bx(A('CONDITION')));
            if (M === 'Q') return pre + QL(k, `if(${o === 'control_while' ? '!' : ''}(${c}))break LP${LID.get(k)};`, body);
            return pre + AT(k) + `while(${IN2(k)}${o === 'control_while' ? `(${c})` : '!' + c}){${body}${LE(k)}}`; }
          case 'control_forever': { const [, body, pre] = loop(b, null); return M === 'Q' ? pre + QL(k, '', body) : pre + AT(k) + `for(;;){${body}${LE(k)}}`; }
          case 'control_stop': return LOC ? '\u0003return;' : 'return;';
          case 'procedures_call': { const c = b.mutation.proccode, d2 = defs.get(c), ids = JSON.parse(b.mutation.argumentids || '[]');
            const at = [], args = d2.ids.map(id => { const k = ids.indexOf(id); if (k < 0) { at.push('a'); return '""'; } const e = input(b, id);
              at.push(e.k !== undefined ? (canon(e.k) !== null ? 'n' : 'a') : e.t === 'n' || e.t === 'N' ? e.t : 'a'); return RAW(e); });
            if (!gen || GR.has(d.code)) { const prev = PT.get(d2.idx) || []; PT.set(d2.idx, at.map((t, i) => ptMeet(prev[i], t))); }
            for (const f of WS.get(c) || []) if (f[0] !== '#') ty.delete(tf(f));
            if (gen && YP.has(c)) { kill(); return d2.leaf ? `\u0003yield* PC(${d2.idx},[${args.join(',')}]);if(TH.finished)return;\u0004`   // PAR: maybe worked out ahead
              : `\u0003yield* G${d2.idx}(${args.join(',')});if(TH.finished)return;\u0004`; }   // it may pause: anything may change
            return `\u0001${d2.idx}\u0001P${d2.idx}(${args.join(',')});\u0002${d2.idx}\u0002`; }
          case 'motion_setx': return `rt.gx(TH,1,${N(A('X'))});`;
          case 'motion_sety': return `rt.gx(TH,2,${N(A('Y'))});`;
          case 'motion_changexby': return `rt.gx(TH,3,${N(A('DX'))});`;
          case 'motion_changeyby': return `rt.gx(TH,4,${N(A('DY'))});`;
          case 'motion_gotoxy': return `rt.gx(TH,0,${N(A('X'))},${N(A('Y'))});`;
          case 'pen_penDown': return 'rt.pen(TH,"penDown",{});G.__redraw=true;';
          case 'pen_penUp': return 'rt.pen(TH,"penUp",{});G.__redraw=true;';
          case 'pen_setPenColorToColor': return `rt.pen(TH,"setPenColorToColor",{COLOR:${RAW(A('COLOR'))}});G.__redraw=true;`;
          case 'pen_setPenSizeTo': return `rt.pen(TH,"setPenSizeTo",{SIZE:${RAW(A('SIZE'))}});G.__redraw=true;`;
          case 'pen_changePenSizeBy': return `rt.pen(TH,"changePenSizeBy",{SIZE:${RAW(A('SIZE'))}});G.__redraw=true;`;
        }
        throw new Error('no writer for ' + o);
      }
      // a loop's head knows only what holds on every pass: start with what was known before it, write the inside, keep what still
      // holds at its end, and write it again until nothing changes. A loop that can pause (the yielding function) knows nothing:
      // other scripts may change any variable while it waits.
      function loop(b, cond) {
        const sub = b.inputs.SUBSTACK && b.inputs.SUBSTACK[1];
        if (gen) { kill(); const c = cond ? cond() : ''; const body = seq(sub); kill(); return [c, body, '']; }
        const lw = new Set(), vw = new Set(); { const w = new Set(), calls = new Set(); direct(sub, w, calls); for (const cc of calls) for (const f of WS.get(cc) || []) w.add(f);
          for (const f of w) if (f[0] === '#') lw.add(f.slice(1)); else vw.add(f); }
        let head = new Map(ty), c = '', body = '', fr;
        for (let it = 0; ; it++) { ty = new Map(head); fr = { lw, vw, h: new Map(), pre: '' }; frames.push(fr);
          try { c = cond ? cond() : ''; body = seq(sub); } finally { frames.pop(); }
          const nx = meet(head, ty); if (nx.size === head.size && [...nx].every(([f, t]) => head.get(f) === t)) break; head = it < 6 ? nx : new Map(); }
        ty = head; return [c, body, fr.pre];
      }
      function meet(a, b) { const r = new Map(); for (const [f, t] of a) { const u = b.get(f); if (u) { if (t === u) r.set(f, t); else if (t[0] !== 'S' && u[0] !== 'S') r.set(f, 'N'); } } return r; }
      function join(a, b) { ty = meet(a, b); }
      function seq(id) { const ks = []; for (let k = id; k; k = B[k] && B[k].next) ks.push(k); let s = '', last = -1;
        if (M === 'V') ks.forEach((k, i) => { if (LIN.get(k).length) last = i; });   // only statements up to the last one holding a loop can be skipped
        ks.forEach((k, i) => { const c = stmt(B[k], k); s += (i <= last ? `if(!R_${LIN.get(k).length ? '||' + RIN(LIN.get(k)) : ''}){${c}}` : c) + '\n'; }); return s; }
      const body = seq(d.body), conts = [];
      if (M === 'Q') { CG = true; for (const [k, j] of LID) { ty = new Map(d.qck.get(j)); conts.push([j, cont(k)]); } CG = false; }
      const head = [...numOnly].map(n => `${params.get(n)}=num(${params.get(n)});`).join('');
      const tmps = `let ${['t'].concat(gen && !M ? [] : [M ? '_kc=1023' : '_kc=0'], M ? ['_hc=H.c', '_kn=1023'] : [], Array.from({ length: tmp }, (_, i) => '_' + i)).join(',')};` + [...AL].map(L => `const A${L.slice(1)}=${L}s!==null?${L}s:${L}m();`).join('');
      let loads = '', flush = '', code = body, post = x => x;
      if (LOC) { if (used.size) loads = `let ${[...used].map(f => f.slice(2) + '=' + f).join(',')};`; flush = [...dirty].map(v => `S.${v}=${v};`).join('');
        post = body => body.replace(/\u0003/g, flush).replace(/\u0004/g, [...used].map(f => `${f.slice(2)}=${f};`).join('')).replace(/\u0001(\d+)\u0001/g, (_, k) => { const fl = FLI.get(Number(k)); return [...dirty].filter(v => fl.has('S.' + v)).map(v => `S.${v}=${v};`).join(''); })
          .replace(/\u0002(\d+)\u0002/g, (_, k) => [...WSI.get(Number(k))].filter(f => f[0] !== '#' && used.has(f)).map(f => `${f.slice(2)}=${f};`).join('')); }
      code = post(body); const ps = d.names.map((_, i) => 'a' + i);
      if (M) return `function ${M}${d.idx}(${(M === 'V' ? ['R_', 'RC_'] : ['RC_']).concat(ps).join(',')}){${tmps}${loads}${head}${code}${flush}}` +
        conts.map(([j, c]) => `\nfunction Q${d.idx}_${j}(${['RC_'].concat(ps).join(',')}){${tmps}${loads}${head}${post(c)}${flush}}`).join('');
      return `${gen ? 'function*G' : 'function P'}${d.idx}(${ps.join(',')}){${tmps}${loads}${head}${code}${flush}}`;
    }
    function usesOnlyNumeric(id, name) {
      let ok = true; const NUMCTX = { operator_add: 1, operator_subtract: 1, operator_multiply: 1, operator_divide: 1, operator_mod: 1, operator_round: 1, operator_mathop: 1 };
      const walkR = (inp, parentNum) => { if (!ok || !inp) return; const v = inp[1]; if (typeof v !== 'string' || !B[v]) return; const b = B[v];
        if (b.opcode === 'argument_reporter_string_number' && b.fields.VALUE[0] === name) { if (!parentNum) ok = false; return; }
        for (const nm in b.inputs || {}) walkR(b.inputs[nm], !!NUMCTX[b.opcode]); };
      const MOT = { motion_setx: 1, motion_sety: 1, motion_changexby: 1, motion_changeyby: 1, motion_gotoxy: 1, control_repeat: 1, data_changevariableby: 1 };
      const walk = sid => { for (let k = sid; k && ok; k = B[k] && B[k].next) { const b = B[k]; if (!b) return;
          for (const nm in b.inputs || {}) { if (nm === 'SUBSTACK' || nm === 'SUBSTACK2') { walk(b.inputs[nm][1]); continue; } walkR(b.inputs[nm], !!MOT[b.opcode] && nm !== 'VARIABLE'); } } };
      walk(id); return ok;
    }
    // ---------- put it together ----------
    const vn = [...VARS.keys()], ln = [...LISTS.keys()];
    for (const d of defs.values()) { if (why.has(d.code)) continue;
      d.pi = { rv: [...RS.get(d.code)].map(f => Number(f.slice(3))), ul: [...LU.get(d.code)].map(f => Number(f.slice(1))),
        wl: [...WS.get(d.code)].filter(f => f[0] === '#').map(f => Number(f.slice(2))), red: new Set([...RED].filter(n => VARS.has(n)).map(n => Number(VARS.get(n).slice(1)))),
        ue: [...UE.get(d.code)].map(f => Number(f.slice(3))) }; }
    const asm = (out, wk) => '"use strict";const {num,nz,str,bool,lt,gt,eq,eqW,idx,item,rnd,mod,tan,letter,ns,del,ins,ad}=H,itemNum=GW9_.itemNum;let TH=null,LMAX=200000,UNIT=null;' + /* 9 Dec 2026 (Claude): GW9_, a My Block named G9 hid the old name */ (wk ? 'const ZZ=H.ZZ,zf=H.zf;' : '') +
      `const S={${vn.map((n, i) => 'v' + i + ':0').join(',')}};let VH=[],${ln.length ? ln.map((_, i) => 'L' + i + '=EMPTY').join(',') : '_unused=0'};` +
      `const VN=${J(vn)},LN=${J(ln)};` +
      ln.map((n, i) => LWALL.has('L' + i) ? '' : `let L${i}s=null;function L${i}m(){const n=L${i}.length;if(n>65536)return L${i}s=false;const a=new Float64Array(n);for(let i=0;i<n;i++){const v=L${i}[i];a[i]=typeof v==="number"?(v===v?v:0):ns(v);}return L${i}s=a;}` +
        `function L${i}r(k){const a=L${i}s!==null?L${i}s:L${i}m();if(a===false){const v=k>=1&&k<=L${i}.length?L${i}[k-1]:"";return typeof v==="number"?(v===v?v:0):ns(v);}return k>=1&&k<=a.length?a[k-1]:0;}`).join('') +
      // IN: this thread's variables and lists into the unit; OUT: back to their homes
      'function IN(th){TH=th;LMAX=rt.lmax();for(let i=0;i<VN.length;i++){const h=rt.vh(th,VN[i]);if(!h)return false;VH[i]=h;}' +
      ln.map((n, i) => `{const h=rt.lh(th,LN[${i}]);L${i}=h!==null?(h[LN[${i}]]||(h[LN[${i}]]=[])):G.list(LN[${i}]);H.norm(L${i});${LWALL.has('L' + i) ? '' : `L${i}s=null;`}}`).join('') +
      vn.map((n, i) => `S.v${i}=H.cv(VH[${i}][VN[${i}]]);`).join('') + 'return true;}' +
      'function OUT(){' + vn.map((n, i) => `VH[${i}][VN[${i}]]=S.v${i};`).join('') + 'rt.mv=1;rt.ml=1;}' +
      // PAR: the whole state as plain arrays (SNAP / SPUT / LGET) and, in a worker, set straight from them (SSET)
      `function SNAP(){return [${vn.map((n, i) => 'S.v' + i).join(',')}];}function SPUT(a){${vn.map((n, i) => 'S.v' + i + '=a[' + i + '];').join('')}}` +
      `function LGET(){return [${ln.map((n, i) => 'L' + i).join(',')}];}function SSET(a,ls,lm){SPUT(a);${ln.map((n, i) => 'L' + i + '=ls[' + i + '];' + (LWALL.has('L' + i) ? '' : 'L' + i + 's=null;')).join('')}LMAX=lm;TH=null;}` +
      // PAR: a call of a long My Block from inside compiled code: maybe already worked out by a worker (H.pc), else run here
      'function SETU(u){UNIT=u;}function* PC(k,a){if(H.pc!==null)yield* H.pc(UNIT,k,a,TH,GA[k]);else yield* GA[k].apply(null,a);}' +
      `const GA=[${[...defs.values()].map(d => why.has(d.code) ? 'null' : 'G' + d.idx).join(',')}];` +
      out.join('\n') + `\nreturn {IN,OUT,SNAP,SPUT,LGET,SSET,SETU,P:[${[...defs.values()].map(d => why.has(d.code) ? 'null' : 'P' + d.idx).join(',')}],G:[${[...defs.values()].map(d => why.has(d.code) ? 'null' : 'G' + d.idx).join(',')}]};`;
    const src = asm(out, false);
    let wsrc = null; try { WK = true; wsrc = asm(writeAll(), true); } catch (e) { wsrc = null; } finally { WK = false; }
    let made = null;
    try { made = new Function('H', 'rt', 'G', 'GW9_', 'EMPTY', src)(H, window.GW_FAST_RT, GW, window.GW9, []); } catch (e) { stats.lastError = 'make: ' + (e && e.message); console.warn('[G-Warp warp] could not make the code', e); }
    for (const [c, r] of why) stats.refused[c] = r;
    const unit = { defs, why, made, src, wsrc, id: ++unitSeq, byIdx: [...defs.values()], pa: PA };
    if (made) made.SETU(unit);
    return unit;
  }

  // ---------- PAR (Claude, 9 Dec 2026): the next calls of a long "run without screen refresh" block, worked out ahead on other CPU cores ----------
  /* A long My Block set to "run without screen refresh" that a script calls again and again (the Cycles Raytracer: one row of pixels per
     call) is worked out AHEAD in worker threads, on the computer's other CPU cores; the page then only checks the answer and applies it.
     Scratch's rules stay exact:
     - A call is worked out ahead from a GUESS of the state it will start with: a variable (or input) that stayed the same, or went up or
       down by the same whole number, over the last three calls is guessed to go on like that. Every other variable gets a "poison" value
       that stops the worker the moment the call reads it (so no guess is needed for a variable the call sets before reading it).
     - When the call really comes, the guess is checked against the real state: every guessed variable and input, and every item of
       every list the call uses. Only if all of it is right is the worker's answer applied: the variables and lists the call changed,
       then its moves and pen blocks in their order, on the real sprite. Anything else (a wrong guess, a poisoned variable read, an
       error) and the call simply runs here as before.
     - While the script waits for a worker, no other script runs (the call is still running without screen refresh), so no script can
       see or change anything in between, and pen lines keep their order.
     - Pick random gives other numbers in another thread, which is fine: they are random. Blocks that read where the sprite is (x / y
       position) stop the worker (the call then runs here).
     Only for calls that took 15 ms (window.GW_WARP_PAR_MS) to 10 s. Off: window.GW_WARP_PAR = false (before the green flag). Numbers: GW_WARP.stats.par */
  const PS = stats.par = { workers: 0, jobs: 0, used: 0, wrong: 0, miss: 0, err: 0, waitMs: 0, last: '' };
  const parOn = () => window.GW_WARP_PAR !== false && typeof Worker === 'function' && (navigator.hardwareConcurrency || 1) >= 2;
  // the worker: the same helpers (mkH), a recorder for moves and pen blocks, poison values for the variables nobody could guess
  const WSRC = () => `'use strict';
const STUCK = { gwWarpStuck: true };
let stuckMs = 15000, LOG = [], LMAX = 200000;
const H = (${mkH.toString()})(STUCK, () => stuckMs);
function MISS(i) { this.i = i; }
const PV = [], PA = [];
const pz = (arr, tag, i) => arr[i] || (arr[i] = (() => { const o = Object.create(null), t = () => { throw new MISS(tag + i); }; o.valueOf = t; o.toString = t; o[Symbol.toPrimitive] = t; o.__pz = tag + i; return o; })());
const isPZ = v => typeof v === 'object' && v !== null && v.__pz !== undefined;
const bool0 = H.bool; H.bool = v => { if (typeof v === 'object' && v !== null) throw new MISS(v.__pz); return bool0(v); };
const ZZ = H.ZZ = -2.0844097230618e-310; H.zf = i => { throw new MISS(i < 0 ? 'set to the mark' : 'v' + i); };
H.ad = (x, y) => { const r = x + y; if (!Number.isInteger(y) || !Number.isInteger(r) || r > 9007199254740991 || r < -9007199254740991) throw new MISS('sum'); return r; };
const PZ0 = [], pz0 = i => PZ0[i] || (PZ0[i] = (() => { const o = Object.create(null), t = () => 0; o.valueOf = t; o.toString = () => '0'; o[Symbol.toPrimitive] = t; o.__p0 = i; return o; })());
const ws = v => typeof v === 'string' && v.trim() === '';
const itemNum = (a, v) => { let nv = Number(v); if (nv === 0 && ws(v)) nv = NaN; const n = a.length;
  if (Number.isNaN(nv)) { const sv = String(v), lv = sv.toLowerCase(); for (let i = 0; i < n; i++) { const x = a[i]; if (x === sv) return i + 1; const xs = typeof x === 'string' ? x : String(x); if (xs.toLowerCase() === lv) return i + 1; } return 0; }
  let lv = null; for (let i = 0; i < n; i++) { const x = a[i]; let nx; if (typeof x === 'number') nx = x; else { nx = Number(x); if (nx === 0 && ws(x)) nx = NaN; }
    if (nx === nv) return i + 1; if (Number.isNaN(nx)) { if (lv === null) lv = String(v).toLowerCase(); if (String(x).toLowerCase() === lv) return i + 1; } } return 0; };
const rt = { gx(th, k, a, b) { LOG.push([0, k, a, b]); }, pen(th, op, o) { LOG.push([1, op, o]); }, xy() { throw new MISS('xy'); }, hot: () => false, lmax: () => LMAX, vh: () => null, lh: () => null, mv: 0, ml: 0 };
const G = { __redraw: false, list: () => [] }, units = new Map();
onmessage = e => { const m = e.data;
  if (m.t === 'unit') { let u = null; try { u = new Function('H', 'rt', 'G', 'GW9_', 'EMPTY', m.src)(H, rt, G, { itemNum }, []); } catch (x) {} units.set(m.id, u); if (units.size > 6) units.delete(units.keys().next().value); return; }
  if (m.t !== 'run') return;
  const u = units.get(m.u), t0 = performance.now(); if (!u) { postMessage({ id: m.id, ok: false, why: 'no unit', u: m.u }); return; }
  const v = m.v.map((x, i) => (m.vp[i] === 3 || m.vp[i] === 1 ? ZZ : m.vp[i] === 2 ? pz0(i) : x)), a = m.a.map((x, i) => (m.ap[i] ? pz(PA, 'a', i) : x)), ls = m.l.map(x => x || []);
  LOG = []; LMAX = m.lmax; G.__redraw = false; stuckMs = m.stuckMs; H.c = 0; H.t0 = t0;
  let ok = true, why = '', out = null, keep = null, lo = null;
  try { u.SSET(v, ls, m.lmax); u.P[m.k].apply(null, a); } catch (x) { ok = false; why = x instanceof MISS ? 'miss ' + x.i : x === STUCK ? 'stuck' : x instanceof RangeError ? 'too deep' : 'error ' + (x && x.message); }
  if (ok) { const f = u.SNAP(); out = new Array(f.length); keep = new Array(f.length);
    for (let i = 0; i < f.length; i++) { const x = f[i]; if (m.vp[i] && Object.is(x, v[i])) { keep[i] = 1; out[i] = 0; } else if (isPZ(x) || (typeof x === 'object' && x !== null)) { ok = false; why = 'poison kept'; break; } else { keep[i] = 0; out[i] = x; } } }
  if (ok) { lo = {}; const L = u.LGET(); for (const k of m.wl) { const arr = L[k]; for (let i = 0; i < arr.length; i++) if (isPZ(arr[i])) { ok = false; why = 'poison in a list'; break; } lo[k] = arr; } }
  if (ok) for (const op of LOG) if (op[0] === 1) for (const k in op[2]) if (isPZ(op[2][k])) { ok = false; why = 'poison in a pen block'; }
  postMessage(ok ? { id: m.id, ok, v: out, keep, l: lo, log: LOG, redraw: G.__redraw, ms: performance.now() - t0 } : { id: m.id, ok, why, ms: performance.now() - t0 });
};`;
  let POOL = null, HOLD = null, jobSeq = 0;
  const ACTIVE = new Set();                                   // call sites that may hand out work when a worker is free
  function pool() {
    if (POOL) return POOL; POOL = [];
    try { const hc = navigator.hardwareConcurrency || 2, n = Math.max(1, Math.min(16, window.GW_WARP_PAR_N || Math.min(8, hc <= 2 ? hc : hc - 1))), url = URL.createObjectURL(new Blob([WSRC()], { type: 'text/javascript' }));
      for (let i = 0; i < n; i++) { const o = { w: new Worker(url), job: null, units: new Set() };
        o.w.onmessage = e => done(o, e.data); o.w.onerror = e => { try { e.preventDefault(); } catch (x) {} done(o, { id: o.job && o.job.id, ok: false, why: 'worker error ' + (e && e.message) }); };
        POOL.push(o); }
      PS.workers = n; } catch (e) { stats.lastError = 'par: ' + (e && e.message); POOL = []; }
    return POOL; }
  function done(o, r) { const J = o.job; o.job = null; if (r && r.why === 'no unit') o.units.delete(r.u);
    if (J && r && r.id === J.id) { J.res = r; if (r.ms) { PS.workMs = (PS.workMs || 0) + r.ms; PS.gapMs = (PS.gapMs || 0) + (performance.now() - J.t0 - r.ms); } }
    for (const st of ACTIVE) { if (st.u.dead) ACTIVE.delete(st); else launch(st); } }
  // one call site: one My Block in one sprite (each clone has its own)
  function stFor(u, d, th) { const sp = th.sprite || th, m = u.par || (u.par = new Map()); let w = m.get(d.idx); if (!w) m.set(d.idx, w = new WeakMap());
    let st = w.get(sp); if (!st) w.set(sp, st = { u, d, hist: [], next: 0, jobs: new Map(), ms: 0, back: 0, fails: 0, pz: new Set() }); return st; }
  // the state at a call: its inputs, every variable, a copy of every list it uses (no copies of huge lists: then nothing is done ahead)
  function snap(st, args) { const M = st.u.made, L = M.LGET(), l = new Array(L.length).fill(null); let n = 0;
    for (const k of st.d.pi.ul) { n += L[k].length; if (n > 200000) return null; l[k] = L[k].slice(); }
    return { a: args.slice(), v: M.SNAP(), l }; }
  const same = (x, y) => { if (x === y) return true; if (!x || !y || x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (!Object.is(x[i], y[i])) return false; return true; };
  const NOPE = {};
  // a value n calls after the last one: the same, or the same whole-number step again; else NOPE (poison)
  const guess = (a, b, c, n) => { if (Object.is(a, b) && Object.is(b, c)) return c;
    if (typeof a === 'number' && typeof b === 'number' && typeof c === 'number') { const s = c - b; if (b - a === s && Number.isInteger(s) && Number.isInteger(c)) { const r = c + n * s; if (Math.abs(r) <= 9007199254740991) return r; } }
    return NOPE; };
  function predict(st, n) { const [A, B, C] = st.hist, pi = st.d.pi;
    for (const k of pi.ul) if (!same(A.l[k], B.l[k]) || !same(B.l[k], C.l[k])) return null;   // a list that changes between calls: no guess
    // vp: 0 guessed (checked later), 1 poison (read = stop), 2 a sum (counted from nothing), 3 not read before set (the 'never set' mark)
    const v = new Array(C.v.length).fill(0), vp = new Array(C.v.length).fill(3), a = new Array(C.a.length).fill(0), ap = new Array(C.a.length).fill(1);
    for (const i of pi.ue) { if (pi.red.has(i)) { vp[i] = 2; continue; } vp[i] = 1; if (st.pz.has('v' + i)) continue; const g = guess(A.v[i], B.v[i], C.v[i], n); if (g !== NOPE) { v[i] = g; vp[i] = 0; } }
    for (let i = 0; i < C.a.length; i++) { if (st.pz.has('a' + i)) continue; const g = guess(A.a[i], B.a[i], C.a[i], n); if (g !== NOPE) { a[i] = g; ap[i] = 0; } }
    return { v, vp, a, ap, l: C.l }; }
  // null = the guess was right for everything the worker may have used; else what was wrong ('v3' variable, 'a0' input, 'l2' list)
  function check(J, E, pi) { const p = J.p;
    for (const i of pi.ue) { if (p.vp[i] === 2) { const n = H.num(E.v[i]); if (!Number.isInteger(n) || Math.abs(n) > 4503599627370496) return 's' + i; continue; }
      if (!p.vp[i] && !Object.is(p.v[i], E.v[i])) return 'v' + i; }
    for (let i = 0; i < p.a.length; i++) if (!p.ap[i] && !Object.is(p.a[i], E.a[i])) return 'a' + i;
    for (const k of pi.ul) if (!same(p.l[k], E.l[k])) return 'l' + k;
    return null; }
  // hand the next calls (not started yet) to free workers
  function launch(st) {
    if (st.hist.length < 3 || st.back > 0 || st.ms < (window.GW_WARP_PAR_MS ?? 15) || st.ms > 10000 || st.u.dead || !st.u.wsrc) return;   // only calls long enough to be worth it, short enough to wait for
    const P = pool(); if (!P.length) return; ACTIVE.add(st);
    for (let n = 1; n <= P.length; n++) { const t = st.next - 1 + n; if (st.jobs.has(t)) continue;
      const o = P.find(x => !x.job); if (!o) return;
      const p = predict(st, n); if (!p) return;
      const J = { id: ++jobSeq, u: st.u, t, p, res: null, t0: performance.now() }; st.jobs.set(t, J); o.job = J; PS.jobs++;
      if (!o.units.has(st.u.id)) { o.w.postMessage({ t: 'unit', id: st.u.id, src: st.u.wsrc }); o.units.add(st.u.id); }
      o.w.postMessage({ t: 'run', id: J.id, u: st.u.id, k: st.d.idx, a: p.a, ap: p.ap, v: p.v, vp: p.vp, l: p.l, wl: st.d.pi.wl, lmax: window.GW_FAST_RT.lmax(), stuckMs: window.GW_WARP_STUCK_MS || 15000 }); } }
  const fail = st => { st.fails++; st.back = Math.min(64, 1 << Math.min(6, st.fails)); };
  // the worker's answer, on the real state: changed variables and lists, then the moves and pen blocks in their order
  function apply(u, J, th) { const r = J.res, M = u.made, cur = M.SNAP(), R = window.GW_FAST_RT;
    const red = J.p.vp; for (let i = 0; i < cur.length; i++) if (!r.keep[i]) cur[i] = red[i] === 2 ? H.num(cur[i]) + r.v[i] : r.v[i]; M.SPUT(cur);
    const L = M.LGET(); for (const k in r.l) { const a = L[k], b = r.l[k]; a.length = 0; for (let i = 0; i < b.length; i++) a.push(b[i]); }
    for (const op of r.log) { if (op[0] === 0) R.gx(th, op[1], op[2], op[3]); else R.pen(th, op[1], op[2]); }
    if (r.redraw) GW.__redraw = true; }
  /* at the start of a call (after IN): 1 = done with a worker's answer (OUT next), 0 = run it here (the state is loaded), 2 = the script
     was stopped, 3 = the state could not be loaded again (the old way runs it) */
  function* parEnter(st, th, args) {
    const u = st.u, pi = st.d.pi, E = snap(st, args), e = st.next++;
    if (E) { st.hist.push(E); if (st.hist.length > 3) st.hist.shift(); } else st.hist.length = 0;
    if (st.back > 0) st.back--;
    let J = st.jobs.get(e); for (const k of [...st.jobs.keys()]) if (k <= e) st.jobs.delete(k);
    /* a variable guessed wrong once is poisoned from now on (it changed by chance the same way three times; usually one the call sets
       before reading it); a poisoned one the call did read is guessed again (see 'miss' below) */
    if (J) { const w = !E || J.u !== u ? 'x' : check(J, E, pi); if (w) { PS.wrong++; PS.last = 'wrong ' + w; if (w[0] !== 'l') st.pz.add(w); fail(st); J = null; } }
    if (!J) { launch(st); return 0; }
    launch(st);
    if (!J.res) { const t0 = performance.now(), h = { th, until: t0 + 20000, tick: -1, wc: null, ready: () => J.res !== null };   // a worker always answers: at the latest its 15 s stuck limit
      th.waitCondition = h.wc = () => J.res !== null || HOLD !== h || performance.now() > h.until; HOLD = h;
      // the variables go home while it waits (like every pause of compiled code), and come back after (IN below)
      u.made.OUT(); yield; th.waitCondition = null; if (HOLD === h) HOLD = null; PS.waitMs += performance.now() - t0;
      if (th.finished) return 2;
      if (!u.made.IN(th)) return 3;
      const E2 = snap(st, args); if (!E2 || check(J, E2, pi)) { PS.wrong++; PS.last = 'changed while waiting'; fail(st); return 0; } }
    const r = J.res;
    if (r && r.ok) { apply(u, J, th); PS.used++; st.fails = 0; st.ms = r.ms; launch(st); return 1; }
    if (r) { if (/^miss/.test(r.why)) { PS.miss++; st.pz.delete(r.why.slice(5)); } else PS.err++; PS.last = r.why; } else { PS.err++; PS.last = 'no answer in time'; }
    fail(st); return 0;
  }
  // a call of a long "leaf" My Block from inside compiled code (the raytracer's "scan line", called by "multi scanlines")
  H.pc = function* (u, k, args, th, g) { const d = u && !u.dead && th && parOn() ? u.byIdx[k] : null;
    if (!d || !d.pi || !d.leaf) { yield* g.apply(null, args); return; }
    const st = stFor(u, d, th), r = yield* parEnter(st, th, args); if (r === 1 || r === 2) return;
    const t0 = performance.now(); yield* g.apply(null, args); st.ms = performance.now() - t0; };
  // while a script waits for a worker's answer, the other scripts wait too (see above); never longer than the wait's time limit, and
  // never after that script was stopped
  const holdOn = () => { const h = HOLD; if (h === null) return false; const E = window.Engine;   // (only while that script really is waiting)
    if (h.th.finished || h.th.waitCondition !== h.wc || !E || !E.isRunning || performance.now() > h.until || (h.tick !== E.__tickN && (h.tick = E.__tickN, !E.threads.includes(h.th)))) { HOLD = null; return false; }
    return true; };
  try { if (typeof ScriptThread === 'function' && !ScriptThread.prototype.__gwParHold) { const step0 = ScriptThread.prototype.step;
    ScriptThread.prototype.step = function () { const h = HOLD; if (h !== null && h.th !== this && holdOn()) return; return step0.apply(this, arguments); };
    ScriptThread.prototype.__gwParHold = 1; } } catch (e) {}
  // ...and no frame is drawn (nothing on the stage can change, and the call runs without screen refresh): on a two-core computer the
  // page's frames would take CPU time from the workers. The frame after the answer comes runs as usual.
  try { const fg0 = GW.frameGate; if (typeof fg0 === 'function' && !fg0.__gwPar) { const fg = function (now) { const h = HOLD; if (h !== null && !h.ready() && holdOn()) return false; return fg0.apply(this, arguments); };
    fg.__gwPar = 1; GW.frameGate = fg; } } catch (e) {}

  // ---------- the way in: the made function of a My Block's inside (gw-fast.js asks here first) ----------
  const units = new WeakMap();                              // original sprite -> { ep, te, u }
  function unitFor(sprite) {
    const ep = GW.__wsEpoch, te = GW.__typeEp; let c = units.get(sprite);
    if (c && c.ep === ep && c.te === te) return c.u;
    const t0 = performance.now(); let u = null;
    try { u = makeUnit(sprite); stats.units++; } catch (e) { stats.lastError = String(e && e.message || e); console.warn('[G-Warp warp] unit', e); }
    stats.makeMs += performance.now() - t0; if (c && c.u) c.u.dead = true; units.set(sprite, { ep, te, u }); return u;
  }
  // Claude (10 Dec): a worker runs the plain version, whose number parameters were proven only for the calls in compiled code: a script's
  // call is worked out ahead only when what it passes fits (a word where a number is assumed runs here, the normal way)
  const fits = (pa, k, a) => { const t = pa && pa.get(k); if (!t) return true; for (let i = 0; i < t.length; i++) { const x = t[i];
      if ((x === 'n' || x === 'N') && !(typeof a[i] === 'number' && (x === 'N' || a[i] === a[i]))) return false; } return true; };
  const owner = st => { const E = window.Engine; return E && E.sprites ? E.sprites[Number(st.dataset.owner)] : null; };
  function fnFor(key, fallback) {
    if (!on() || !window.GW_SCRATCH_JSON || !key) return null;
    const def = key.parentElement; if (!def || def.dataset.type !== 'define_custom' || def.dataset.warp !== 'true') return null;
    const st = def.closest('.block-stack'), sprite = st && owner(st); if (!sprite) return null;
    const u = unitFor(sprite); if (!u || !u.made) return null;
    let d = null; for (const x of u.defs.values()) if (x.stack === st) { d = x; break; }
    if (!d || u.why.has(d.code)) return null;
    const G = u.made.G[d.idx], names = d.names;
    return function* (th, rt) {
      const f = th.callStack[th.callStack.length - 1], loc = (f && f.locals) || {};
      const args = names.map(n => { const v = loc[n]; const c = canon(v); return c !== null ? c : (v ?? ''); });
      if (u.bad || !u.made.IN(th)) { if (fallback) yield* fallback(th, rt); return; }
      let st = null;
      if (d.pi && d.leaf && parOn() && fits(u.pa, d.idx, args)) { st = stFor(u, d, th); const r = yield* parEnter(st, th, args);
        if (r === 1) { u.made.OUT(); return; } if (r === 2) return; if (r === 3) { if (fallback) yield* fallback(th, rt); return; } }
      stats.entries++; const tS = H.t0 = H.li = performance.now();
      try { yield* G.apply(null, args); }
      catch (e) {
        u.made.OUT();
        if (e === STUCK || e instanceof RangeError) { u.bad = true; stats.stuck++; th.finished = true;
          const msg = (e === STUCK ? 'A "run without screen refresh" block ran 15 s without a pause' : 'A "run without screen refresh" block went too deep') + ` ("${d.code}"); ZapWarp stopped that script. It will run the slower way from now on.`;
          console.warn('[G-Warp warp] ' + msg); try { window.GW_HEALTH?.event?.('warp', msg); } catch (x) {} return; }
        throw e;
      }
      u.made.OUT();
      if (st) st.ms = performance.now() - tS;
      { const t = performance.now(); if (t - H.t0 > 50) GW.__warpMark?.(t); }   // a long last piece: on purpose, not a freeze (see rt.hot)
    };
  }
  window.GW_WARP = { fnFor, stats, on, unitFor, H, wsrc: WSRC, hold: () => HOLD };
})();
