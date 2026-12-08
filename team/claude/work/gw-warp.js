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

  // ---------- Scratch's rules (helpers the made code uses) ----------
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
      const isI = v => (typeof v === 'number' ? Number.isInteger(v) : typeof v === 'boolean' ? true : !String(v).includes('.'));
      return isI(f) && isI(t) ? lo + Math.floor(Math.random() * (hi + 1 - lo)) : Math.random() * (hi - lo) + lo; },
    mod: (a, b) => { let r = a % b; if (r / b < 0) r += b; return r; },
    tan(a) { a = a % 360; if (a === -270 || a === 90) return Infinity; if (a === -90 || a === 270) return -Infinity; return Math.round(Math.tan(Math.PI * a / 180) * 1e10) / 1e10; },
    letter(i, s) { s = H.str(s); const k = H.num(i) - 1; return k < 0 || k >= s.length ? '' : s.charAt(Math.floor(k)); },
    stuck() { H.c = 0; if (performance.now() - H.t0 > (window.GW_WARP_STUCK_MS || 15000)) throw STUCK; },
    c: 0, t0: 0, lc: 0, li: 0,
    // delete / insert at a position (0-based, already checked): short moves are done in place, the way a short list is quickest
    del(a, i) { const n = a.length - 1; if (i === 0) { a.shift(); return; } if (n - i > 32) { a.splice(i, 1); return; } for (let j = i; j < n; j++) a[j] = a[j + 1]; a.pop(); },
    ins(a, i, v) { const n = a.length; if (i === 0) { a.unshift(v); return; } if (i >= n) { a.push(v); return; } if (n - i > 32) { a.splice(i, 0, v); return; }
      a.push(a[n - 1]); for (let j = n - 1; j > i; j--) a[j] = a[j - 1]; a[i] = v; },
  };
  H.ns = numSlow;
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
    // what the calls inside the unit pass: a parameter every call fills with a number is a number inside the plain function
    let PT = new Map(), PA = null;                          // proc idx -> [type per parameter] seen at the calls / assumed
    const ptMeet = (a, b) => (a === undefined ? b : a === b ? a : a === 'a' || b === 'a' ? 'a' : 'N');
    const writeAll = () => { const o = []; for (const d of defs.values()) { if (why.has(d.code)) continue; o.push(writeProc(d, false), writeProc(d, true)); } return o; };
    let out = writeAll();
    if ([...PT.values()].some(a => a.some(t => t === 'n' || t === 'N'))) {
      const seen = PT; PA = seen; PT = new Map(); const out2 = writeAll();
      // keep the second writing only if every call still passes what was assumed
      const ok = [...PA].every(([k, a]) => a.every((t, i) => t === 'a' || t === undefined || (PT.get(k) && (PT.get(k)[i] === t || (t === 'N' && PT.get(k)[i] === 'n')))));
      if (ok) out = out2; else { PA = null; PT = seen; out = writeAll(); } }
    function writeProc(d, gen) {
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
      const V = (c, t, k) => ({ c, t, k });
      const frames = [];                                    // loops being written: the lists they change, reads moved before them
      const N = e => { if (e.k !== undefined) return NL(canon(e.k) ?? numSlow(e.k)); if (e.t === 'n') return e.c; if (e.t === 'N') return NZ(e.c); if (e.t === 'b') return `(${e.c}?1:0)`;
        const fr = frames[frames.length - 1];
        if (e.hk !== undefined && fr && !fr.lw.has(e.L) && (e.kv === undefined || !fr.vw.has(e.kv))) { const key = e.L + ':' + e.hk; let u = fr.h.get(key); if (!u) { u = T(); fr.h.set(key, u); fr.pre += `${u}=${NUMI(e)};`; } return u; }
        return NUMI(e); };
      const NUMI = e => (e.L && e.nk !== undefined && !LWALL.has(e.L) ? `${e.L}r(${e.nk})` : NUM(e.c));
      const Sx = e => (e.k !== undefined ? J(e.k) : e.t === 's' ? e.c : `str(${e.c})`);
      const Bx = e => (e.t === 'b' ? e.c : e.k !== undefined ? String(H.bool(e.k)) : `bool(${e.c})`);
      const RAW = e => (e.k !== undefined ? (canon(e.k) !== null ? NL(canon(e.k)) : J(e.k)) : e.c);
      const FIN = (e, nz) => { if (e.k === undefined) return false; const k = canon(e.k) ?? numSlow(e.k); return k - k === 0 && (!nz || k !== 0); };
      function input(b, name) {
        const inp = b.inputs && b.inputs[name]; if (!inp) return V('""', 's', '');
        const v = inp[1];
        if (Array.isArray(v)) { if (v[0] === 12) { const cf = vf(v[1]), f = V2(cf), r = V(f, ty.get(f) || 'a'); r.f = cf; return r; } return V(J(String(v[1] ?? '')), 's', String(v[1] ?? '')); }
        if (typeof v === 'string' && B[v]) { const r = B[v]; if (r.shadow && !REP.has(r.opcode)) { const fv = Object.values(r.fields || {})[0]; return V(J(String(fv ? fv[0] : '')), 's', String(fv ? fv[0] : '')); } return rep(r); }
        return V('""', 's', '');
      }
      function cmpOp(x, y, op) {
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
        if (op === '=') { const w = x.k !== undefined && canon(x.k) === null && Number(x.k) !== Number(x.k) ? x : y.k !== undefined && canon(y.k) === null && Number(y.k) !== Number(y.k) ? y : null;
          if (w && !isWS(w.k)) { const o = w === x ? y : x; return V(`eqW(${o.k !== undefined ? J(o.k) : o.c},${J(String(w.k).toLowerCase())})`, 'b'); } }
        const f = op === '<' ? 'lt' : op === '>' ? 'gt' : 'eq';
        return V(`${f}(${RAW(x)},${RAW(y)})`, 'b');
      }
      function list(b) { const f = b.fields && b.fields.LIST; return lf(f ? f[0] : ''); }
      function itemOf(L, ie) {   // item (index) of list, as the raw value
        const k = ie.k !== undefined ? canon(ie.k) : null;
        if (k !== null && Number.isInteger(k)) return k >= 1 ? `(${k}<=${L}.length?${L}[${k - 1}]:"")` : '""';
        if (ie.t === 'n') { const t = T(); return `((${t}=Math.floor(${ie.c}))>=1&&${t}<=${L}.length?${L}[${t}-1]:"")`; }
        return `item(${L},${RAW(ie)})`;
      }
      function rep(b) {
        const o = b.opcode, A = n => input(b, n);
        switch (o) {
          case 'operator_add': case 'operator_subtract': case 'operator_multiply': {
            const x = A('NUM1'), y = A('NUM2'), op = o === 'operator_add' ? '+' : o === 'operator_subtract' ? '-' : '*', nz = op === '*';
            return V(`(${N(x)}${op}${N(y)})`, FIN(x, nz) || FIN(y, nz) ? 'n' : 'N'); }
          case 'operator_divide': return V(`(${N(A('NUM1'))}/${N(A('NUM2'))})`, 'N');
          case 'operator_mod': return V(`mod(${N(A('NUM1'))},${N(A('NUM2'))})`, 'N');
          case 'operator_round': return V(`Math.round(${N(A('NUM'))})`, 'n');
          case 'operator_mathop': { const op = b.fields.OPERATOR[0], x = N(A('NUM'));
            if (MATH_NUM[op]) return V(MATH_NUM[op].replace('X', x), 'n');
            if (op === 'sqrt') return V(`Math.sqrt(${x})`, 'N');
            if (op === 'sin' || op === 'cos') return V(`(Math.round(Math.${op}(Math.PI*${x}/180)*1e10)/1e10)`, 'N');
            if (op === 'tan') return V(`tan(${x})`, 'N');
            if (op === 'asin' || op === 'acos' || op === 'atan') return V(`(Math.${op}(${x})*180/Math.PI)`, 'N');
            if (op === 'ln') return V(`Math.log(${x})`, 'N'); if (op === 'log') return V(`(Math.log(${x})/Math.LN10)`, 'N');
            if (op === 'e ^') return V(`Math.exp(${x})`, 'N'); if (op === '10 ^') return V(`Math.pow(10,${x})`, 'N');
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
          case 'data_itemoflist': { const L = list(b), ie = A('INDEX'), v = V(itemOf(L, ie), 'a'), k = ie.k !== undefined ? canon(ie.k) : null;
            v.L = L;                                          // hk: what makes the read the same on every loop pass (a fixed position or a variable)
            if (k !== null && Number.isInteger(k)) { v.hk = String(k); v.nk = String(k); } else if (ie.f) { v.hk = ie.f; v.kv = ie.f; }
            if (v.nk === undefined && ie.t === 'n') v.nk = `Math.floor(${ie.c})`;
            return v; }
          case 'data_lengthoflist': return V(`${list(b)}.length`, 'n');
          case 'data_itemnumoflist': return V(`itemNum(${list(b)},${RAW(A('ITEM'))})`, 'n');
          case 'data_listcontainsitem': return V(`(itemNum(${list(b)},${RAW(A('ITEM'))})>0)`, 'b');
          case 'argument_reporter_string_number': { const n = b.fields.VALUE[0], p = params.get(n); if (!p) return V('0', 'n'); if (numOnly.has(n)) return V(p, 'n');
            const pa = !gen && PA && PA.get(d.idx), pt = pa && pa[d.names.indexOf(n)]; return V(p, pt === 'n' || pt === 'N' ? pt : 'a'); }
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
      const LOOPEND = gen ? `if(++H.c-H.lc>1023||H.c<H.lc){H.lc=H.c;const n_=performance.now(),d_=n_-H.li;H.li=n_;if(rt.hot(d_)){\u0003OUT();yield;if(TH.finished)return;IN(TH);\u0004H.t0=H.li=performance.now();H.lc=H.c;}else if(H.c>4194303)H.stuck();}` : 'if(++H.c>4194303)H.stuck();';
      function stmt(b) {
        const o = b.opcode, A = n => input(b, n);
        switch (o) {
          case 'data_setvariableto': { const f = V2(vf(b.fields.VARIABLE[0])), e = A('VALUE'); if (LOC) dirty.add(f); const c = `${f}=${RAW(e)};`;
            const kn = e.k !== undefined ? canon(e.k) : null; if (kn !== null) ty.set(f, 'n'); else if (e.t === 'n' || e.t === 'N') ty.set(f, e.t); else ty.delete(f); return c; }
          case 'data_changevariableby': { const f = V2(vf(b.fields.VARIABLE[0])), e = A('VALUE'), was = ty.get(f); if (LOC) dirty.add(f);
            const c = `${f}=${was ? (was === 'n' ? f : NZ(f)) : NUM(f)}+${N(e)};`; ty.set(f, FIN(e) ? 'n' : 'N'); return c; }
          case 'data_addtolist': { const L = list(b); return `if(${L}.length<LMAX)${L}.push(${RAW(A('ITEM'))});`; }
          case 'data_insertatlist': { const L = list(b), ie = A('INDEX'), v = RAW(A('ITEM')), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k === 1) return `${L}.unshift(${v});`;
            const t = T(); if (ie.t === 'n') return `{const ${t}=Math.floor(${ie.c});if(${t}>=1&&${t}<=${L}.length+1&&${t}<=LMAX)ins(${L},${t}-1,${v});}`;
            return `{const ${t}=idx(${RAW(ie)},${L}.length+1);if(${t}&&${t}<=LMAX)ins(${L},${t}-1,${v});}`; }
          case 'data_replaceitemoflist': { const L = list(b), ie = A('INDEX'), v = RAW(A('ITEM')), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k !== null && Number.isInteger(k)) return k >= 1 ? `if(${L}.length>=${k})${L}[${k - 1}]=${v};` : '';
            const t = T(); return `{const ${t}=idx(${RAW(ie)},${L}.length);if(${t})${L}[${t}-1]=${v};}`; }
          case 'data_deleteoflist': { const L = list(b), ie = A('INDEX'), k = ie.k !== undefined ? canon(ie.k) : null;
            if (k === 1) return `if(${L}.length)${L}.shift();`;
            if (k !== null && Number.isInteger(k)) return k >= 1 ? `if(${L}.length>=${k})del(${L},${k - 1});` : '';
            if (ie.k === 'all') return `${L}.length=0;`;
            const t = T(); if (ie.t === 'n') return `{const ${t}=Math.floor(${ie.c});if(${t}>=1&&${t}<=${L}.length)del(${L},${t}-1);}`;
            return `{const ${t}=${RAW(ie)};if(${t}==="all")${L}.length=0;else{const k=idx(${t},${L}.length);if(k)del(${L},k-1);}}`; }
          case 'data_deletealloflist': return `${list(b)}.length=0;`;
          case 'control_if': { const c = Bx(A('CONDITION')); const t0 = new Map(ty); const body = seq(b.inputs.SUBSTACK && b.inputs.SUBSTACK[1]); join(t0, ty); return `if(${c}){${body}}`; }
          case 'control_if_else': { const c = Bx(A('CONDITION')); const t0 = new Map(ty); const b1 = seq(b.inputs.SUBSTACK && b.inputs.SUBSTACK[1]); const t1 = ty; ty = new Map(t0);
            const b2 = seq(b.inputs.SUBSTACK2 && b.inputs.SUBSTACK2[1]); join(t1, ty); return `if(${c}){${b1}}else{${b2}}`; }
          case 'control_repeat': { const n = N(A('TIMES')), t = T(); const [, body, pre] = loop(b, null);
            return pre + `for(let ${t}=Math.round(${n});${t}>0;${t}--){${body}${LOOPEND}}`; }
          case 'control_repeat_until': case 'control_while': { const [c, body, pre] = loop(b, () => Bx(A('CONDITION')));
            return pre + `while(${o === 'control_while' ? '' : '!'}${c}){${body}${LOOPEND}}`; }
          case 'control_forever': { const [, body, pre] = loop(b, null); return pre + `for(;;){${body}${LOOPEND}}`; }
          case 'control_stop': return LOC ? '\u0003return;' : 'return;';
          case 'procedures_call': { const c = b.mutation.proccode, d2 = defs.get(c), ids = JSON.parse(b.mutation.argumentids || '[]');
            const at = [], args = d2.ids.map(id => { const k = ids.indexOf(id); if (k < 0) { at.push('a'); return '""'; } const e = input(b, id);
              at.push(e.k !== undefined ? (canon(e.k) !== null ? 'n' : 'a') : e.t === 'n' || e.t === 'N' ? e.t : 'a'); return RAW(e); });
            { const prev = PT.get(d2.idx) || []; PT.set(d2.idx, at.map((t, i) => ptMeet(prev[i], t))); }
            for (const f of WS.get(c) || []) if (f[0] !== '#') ty.delete(tf(f));
            if (gen && YP.has(c)) { kill(); return `\u0003yield* G${d2.idx}(${args.join(',')});if(TH.finished)return;\u0004`; }   // it may pause: anything may change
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
      function meet(a, b) { const r = new Map(); for (const [f, t] of a) { const u = b.get(f); if (u) r.set(f, t === u ? t : 'N'); } return r; }
      function join(a, b) { ty = meet(a, b); }
      function seq(id) { let s = ''; for (let k = id; k; k = B[k] && B[k].next) s += stmt(B[k]) + '\n'; return s; }
      const body = seq(d.body);
      const head = [...numOnly].map(n => `${params.get(n)}=num(${params.get(n)});`).join('');
      const tmps = `let ${['t'].concat(Array.from({ length: tmp }, (_, i) => '_' + i)).join(',')};`;
      let loads = '', flush = '', code = body;
      if (LOC) { if (used.size) loads = `let ${[...used].map(f => f.slice(2) + '=' + f).join(',')};`; flush = [...dirty].map(v => `S.${v}=${v};`).join('');
        code = body.replace(/\u0003/g, flush).replace(/\u0004/g, [...used].map(f => `${f.slice(2)}=${f};`).join('')).replace(/\u0001(\d+)\u0001/g, (_, k) => { const fl = FLI.get(Number(k)); return [...dirty].filter(v => fl.has('S.' + v)).map(v => `S.${v}=${v};`).join(''); })
          .replace(/\u0002(\d+)\u0002/g, (_, k) => [...WSI.get(Number(k))].filter(f => f[0] !== '#' && used.has(f)).map(f => `${f.slice(2)}=${f};`).join('')); }
      return `${gen ? 'function*G' : 'function P'}${d.idx}(${d.names.map((_, i) => 'a' + i).join(',')}){${tmps}${loads}${head}${code}${flush}}`;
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
    const src = '"use strict";const {num,nz,str,bool,lt,gt,eq,eqW,idx,item,rnd,mod,tan,letter,ns,del,ins}=H,itemNum=G9.itemNum;let TH=null,LMAX=200000;' +
      `const S={${vn.map((n, i) => 'v' + i + ':0').join(',')}};let VH=[],${ln.length ? ln.map((_, i) => 'L' + i + '=EMPTY').join(',') : '_unused=0'};` +
      `const VN=${J(vn)},LN=${J(ln)};` +
      ln.map((n, i) => LWALL.has('L' + i) ? '' : `let L${i}s=null;function L${i}m(){const n=L${i}.length;if(n>65536)return L${i}s=false;const a=new Float64Array(n);for(let i=0;i<n;i++){const v=L${i}[i];a[i]=typeof v==="number"?(v===v?v:0):ns(v);}return L${i}s=a;}` +
        `function L${i}r(k){const a=L${i}s!==null?L${i}s:L${i}m();if(a===false){const v=k>=1&&k<=L${i}.length?L${i}[k-1]:"";return typeof v==="number"?(v===v?v:0):ns(v);}return k>=1&&k<=a.length?a[k-1]:0;}`).join('') +
      // IN: this thread's variables and lists into the unit; OUT: back to their homes
      'function IN(th){TH=th;LMAX=rt.lmax();for(let i=0;i<VN.length;i++){const h=rt.vh(th,VN[i]);if(!h)return false;VH[i]=h;}' +
      ln.map((n, i) => `{const h=rt.lh(th,LN[${i}]);L${i}=h!==null?(h[LN[${i}]]||(h[LN[${i}]]=[])):G.list(LN[${i}]);H.norm(L${i});${LWALL.has('L' + i) ? '' : `L${i}s=null;`}}`).join('') +
      vn.map((n, i) => `S.v${i}=H.cv(VH[${i}][VN[${i}]]);`).join('') + 'return true;}' +
      'function OUT(){' + vn.map((n, i) => `VH[${i}][VN[${i}]]=S.v${i};`).join('') + 'rt.mv=1;rt.ml=1;}' +
      out.join('\n') + `\nreturn {IN,OUT,P:[${[...defs.values()].map(d => why.has(d.code) ? 'null' : 'P' + d.idx).join(',')}],G:[${[...defs.values()].map(d => why.has(d.code) ? 'null' : 'G' + d.idx).join(',')}]};`;
    let made = null;
    try { made = new Function('H', 'rt', 'G', 'G9', 'EMPTY', src)(H, window.GW_FAST_RT, GW, window.GW9, []); } catch (e) { stats.lastError = 'make: ' + (e && e.message); console.warn('[G-Warp warp] could not make the code', e); }
    for (const [c, r] of why) stats.refused[c] = r;
    return { defs, why, made, src };
  }

  // ---------- the way in: the made function of a My Block's inside (gw-fast.js asks here first) ----------
  const units = new WeakMap();                              // original sprite -> { ep, te, u }
  function unitFor(sprite) {
    const ep = GW.__wsEpoch, te = GW.__typeEp; let c = units.get(sprite);
    if (c && c.ep === ep && c.te === te) return c.u;
    const t0 = performance.now(); let u = null;
    try { u = makeUnit(sprite); stats.units++; } catch (e) { stats.lastError = String(e && e.message || e); console.warn('[G-Warp warp] unit', e); }
    stats.makeMs += performance.now() - t0; units.set(sprite, { ep, te, u }); return u;
  }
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
      stats.entries++; H.t0 = H.li = performance.now();
      try { yield* G.apply(null, args); }
      catch (e) {
        u.made.OUT();
        if (e === STUCK || e instanceof RangeError) { u.bad = true; stats.stuck++; th.finished = true;
          const msg = (e === STUCK ? 'A "run without screen refresh" block ran 15 s without a pause' : 'A "run without screen refresh" block went too deep') + ` ("${d.code}"); G-Warp stopped that script. It will run the slower way from now on.`;
          console.warn('[G-Warp warp] ' + msg); try { window.GW_HEALTH?.event?.('warp', msg); } catch (x) {} return; }
        throw e;
      }
      u.made.OUT();
      { const t = performance.now(); if (t - H.t0 > 50) GW.__warpMark?.(t); }   // a long last piece: on purpose, not a freeze (see rt.hot)
    };
  }
  window.GW_WARP = { fnFor, stats, on, unitFor, H };
})();
